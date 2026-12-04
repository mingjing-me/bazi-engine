// 排盘反查：给四柱（任意子集）反推匹配的阳历日期
// 算法：日柱 60 甲子循环——确定日柱后按 60 天步长跳，再过滤年/月柱；时柱用五鼠遁即时推算。
// 精度声明：年/月柱按「交节日 0 点」口径比对（未细分交节时刻），交节日当天的临界盘请用 buildChart 复核。
import { Solar } from 'lunar-javascript';
import { GANS, ZHIS } from './core.js';
import type { Gan, Zhi } from './core.js';

export interface ReverseQuery {
  year?: string;   // 年柱干支，如 '甲子'
  month?: string;  // 月柱干支
  day?: string;    // 日柱干支
  time?: string;   // 时柱干支
}

export interface ReverseMatch {
  year: number; month: number; day: number;
  solarText: string;       // 'YYYY-MM-DD'
  yearGanZhi: string;
  monthGanZhi: string;
  dayGanZhi: string;
  /** 匹配 opts.time 的时辰列表（0-23 小时整点）；未指定时柱时为空数组 */
  hours: number[];
}

export interface ReverseOptions {
  startYear?: number;  // 默认 1900
  endYear?: number;    // 默认 2100
}

const JIAZI: string[] = Array.from({ length: 60 }, (_, i) => GANS[i % 10] + ZHIS[i % 12]);

// 五鼠遁：日干起子时干 = (dayGanIndex%5)*2
function timeGanOf(dayGan: Gan, timeZhi: Zhi): Gan {
  const start = (GANS.indexOf(dayGan) % 5) * 2;
  return GANS[(start + ZHIS.indexOf(timeZhi)) % 10];
}

// 时辰地支对应的小时（子=23 与 0 两头）
const TIME_ZHI_HOURS: Record<Zhi, number[]> = {
  子: [0, 23], 丑: [1, 2], 寅: [3, 4], 卯: [5, 6], 辰: [7, 8], 巳: [9, 10],
  午: [11, 12], 未: [13, 14], 申: [15, 16], 酉: [17, 18], 戌: [19, 20], 亥: [21, 22],
};

/**
 * 反查：给定任意柱组合，列出范围内全部匹配日。
 * 默认范围 1900–2100。指定了 time 柱时，hours 给出该日匹配的时辰（含晚子时的 23 点）。
 */
export function reverseLookup(query: ReverseQuery, opts: ReverseOptions = {}): ReverseMatch[] {
  const startYear = opts.startYear ?? 1900;
  const endYear = opts.endYear ?? 2100;
  if (startYear > endYear) throw new Error('startYear 不得大于 endYear');
  for (const k of ['year', 'month', 'day', 'time'] as const) {
    const v = query[k];
    if (v !== undefined && (
      !v || v.length !== 2 || !GANS.includes(v[0] as Gan) || !ZHIS.includes(v[1] as Zhi)
      // 阴阳不配者（如 甲丑）不在六十甲子内
      || GANS.indexOf(v[0] as Gan) % 2 !== ZHIS.indexOf(v[1] as Zhi) % 2
    )) {
      throw new Error(`${k} 柱「${v}」不是合法干支`);
    }
  }

  const matches: ReverseMatch[] = [];
  const probe = (y: number, m: number, d: number) => {
    const ec = Solar.fromYmd(y, m, d).getLunar().getEightChar();
    if (query.year && ec.getYear() !== query.year) return;
    if (query.month && ec.getMonth() !== query.month) return;
    if (query.day && ec.getDay() !== query.day) return;
    const dayGan = ec.getDayGan() as Gan;
    let hours: number[] = [];
    if (query.time) {
      const tz = query.time[1] as Zhi;
      if (timeGanOf(dayGan, tz) + tz === query.time) hours = TIME_ZHI_HOURS[tz];
      else return;
    }
    matches.push({
      year: y, month: m, day: d,
      solarText: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      yearGanZhi: ec.getYear(), monthGanZhi: ec.getMonth(), dayGanZhi: ec.getDay(),
      hours,
    });
  };

  if (query.day) {
    // 日柱 60 天循环：先找到范围内第一个匹配日，之后按 60 天步长跳
    const start = Solar.fromYmd(startYear, 1, 1);
    const targetIdx = JIAZI.indexOf(query.day);
    for (let i = 0; i < 60; i++) {
      const s = start.next(i);
      const idx = JIAZI.indexOf(s.getLunar().getEightChar().getDay());
      if (idx === targetIdx) {
        // 从该日起按 60 天步进
        for (let cur = s; cur.getYear() <= endYear; cur = cur.next(60)) {
          probe(cur.getYear(), cur.getMonth(), cur.getDay());
        }
        break;
      }
    }
  } else {
    // 无日柱约束：逐日遍历（约 7.3 万天/200 年）
    for (let cur = Solar.fromYmd(startYear, 1, 1); cur.getYear() <= endYear; cur = cur.next(1)) {
      probe(cur.getYear(), cur.getMonth(), cur.getDay());
    }
  }
  return matches;
}
