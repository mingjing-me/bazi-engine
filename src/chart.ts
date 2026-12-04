// 八字排盘核心：四柱、大运起运细算、象法回填
// 口径说明（与原明镜解ME引擎同源）：
//  - 晚子时换日（东森 2026-10-14 定口径）：晚子时（23:00-23:59）日柱按次日排，时柱随次日日干起子。
//    本库同时提供 ziHourStyle 开关兼容不换日流派（详见 README）。
//  - 交节日修正：lunar-javascript 的月柱/起运按「交节日 0 点」切，生在节气当天、交节时刻之前的，
//    月柱与大运整体退回上一节（1976 年立冬 11-07 14:58 案）。
//  - 起运细算：顺行数到下一个节、逆行数到上一个节，三天折一年、一天折四个月（72小时↔360天）。
import { Solar, Lunar } from 'lunar-javascript';
import {
  GANS, ZHIS, GAN_WUXING, ZHI_WUXING, GAN_YINYANG, ZHI_CANGGAN, SHENG, KE,
  shiShenOf,
} from './core.js';
import type { Gan, Zhi, WuXing, ShiShen } from './core.js';
import { NAYIN, xunOf, xunKongOfGanZhi, changShengOf, shenShaOn, chartGongsOf } from './xiangfa.js';
import { resolveLongitude, solarCorrectionMinutes, applyCorrection } from './solar.js';
import type { ChartGongs } from './xiangfa.js';

export interface Pillar {
  gan: Gan; zhi: Zhi;
  ganShiShen: ShiShen | '日主';
  cangGan: { gan: Gan; shiShen: ShiShen; layer: '本气'|'中气'|'余气' }[];
  zhiShiShen: ShiShen; // 本气十神
  isVoid: boolean;     // 空亡（日旬）
  // 象法数据层：展示层信息，不参与旺衰格局判定
  nayin: string;       // 纳音（如 城头土）
  xun: string;         // 所在旬（如 甲戌）
  xunKong: string;     // 本柱旬空（如 申酉）
  xingYun: string;     // 星运：日主十二长生于本支
  ziZuo: string;       // 自坐：本柱天干十二长生于本支
  shenSha: string[];   // 神煞（贵人/文昌/桃花/驿马/华盖/羊刃/禄神/国印/金舆/天德/月德）
}

export interface DaYunInfo {
  ganZhi: string; gan: Gan; zhi: Zhi;
  ganShiShen: ShiShen; zhiShiShen: ShiShen;
  startYear: number; endYear: number;
  wuxing: { gan: WuXing; zhi: WuXing };
}

export interface Chart extends ChartGongs {
  gender: '男'|'女';
  solarText: string;       // 钟表时间（输入原值）
  trueSolarText?: string;  // 真太阳时修正后的时间（仅启用修正时输出）
  lunarText?: string;      // 农历输入的原文回显（仅农历入口输出）
  ziHourStyle: 'next-day'|'same-day';
  pillars: { year: Pillar; month: Pillar; day: Pillar; time: Pillar };
  dayMaster: Gan;
  dayMasterWuxing: WuXing;
  dayMasterYinyang: '阳'|'阴';
  monthZhi: Zhi;
  voidZhi: [Zhi, Zhi];       // 日旬空
  yearVoidZhi: [Zhi, Zhi];   // 年旬空
  daYunList: DaYunInfo[];
  qiYunAge: number;
  startSolarText: string;
}

export interface ChartOptions {
  /** 出生地：城市名（内置经度表）或经度数字。不给则不修正 */
  place?: string | number;
  /** 出生地经度（与 place 二选一，place 优先） */
  longitude?: number;
  /** 时区（小时），默认 8 */
  tzOffset?: number;
  /** 是否叠加均时差，默认 true（仅在给定经度时生效） */
  useEot?: boolean;
  /**
   * 晚子时（23:00-23:59）口径：
   * 'next-day' 日柱按次日排（东森定口径，默认）；'same-day' 不换日（兼容流派）。
   */
  ziHourStyle?: 'next-day'|'same-day';
}

export function buildPillar(ganzhi: string, dayGan: Gan, voidZhi: Zhi[]): Pillar {
  const gan = ganzhi[0] as Gan, zhi = ganzhi[1] as Zhi;
  const cang = ZHI_CANGGAN[zhi];
  return {
    gan, zhi,
    ganShiShen: gan === dayGan ? '日主' : shiShenOf(dayGan, gan),
    cangGan: cang.map((g, i) => ({
      gan: g, shiShen: shiShenOf(dayGan, g),
      // 藏干分层：两支藏干者（午、亥）第二气为中气而非余气——午中己、亥中甲按中气计权
      layer: (cang.length === 1 || i === 0) ? '本气' : (i === 1 ? '中气' : '余气')
    })),
    zhiShiShen: shiShenOf(dayGan, cang[0]),
    isVoid: voidZhi.includes(zhi),
    nayin: NAYIN[ganzhi] || '',
    xun: xunOf(ganzhi),
    xunKong: xunKongOfGanZhi(ganzhi).join(''),
    xingYun: changShengOf(dayGan, zhi),
    ziZuo: changShengOf(gan, zhi),
    shenSha: [],
  };
}

const fmt = (y: number, m: number, d: number, h: number, mi: number) =>
  `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')} ${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;

export function buildChart(
  year: number, month: number, day: number, hour: number, minute: number,
  gender: '男'|'女', opts: ChartOptions = {},
): Chart {
  // ① 真太阳时修正（可选）：钟表时间 → 当地真太阳时。交节判断与晚子时判定都以修正后时间为准。
  let t = { year, month, day, hour, minute };
  let trueSolarText: string | undefined;
  const lon = opts.place !== undefined ? resolveLongitude(opts.place)
    : (opts.longitude !== undefined ? resolveLongitude(opts.longitude) : undefined);
  if (lon !== undefined) {
    const corr = solarCorrectionMinutes(t.year, t.month, t.day, { longitude: lon, tzOffset: opts.tzOffset, useEot: opts.useEot });
    t = applyCorrection(t, corr);
    trueSolarText = fmt(t.year, t.month, t.day, t.hour, t.minute);
  }

  // ② 晚子时换日（东森 2026-10-14 定口径，默认）：晚子时（23:00-23:59）日柱按次日排，时柱随次日日干起子。
  //   早子时（00:00-00:59）日柱就是当日，不做平移——同一夜的子时跨午夜必须同柱。
  //   ziHourStyle='same-day' 时跳过平移（兼容不换日流派）。
  // ③ 真实出生时刻（不做晚子时平移）：交节日修正必须以此为准——
  //   晚子时（23点）先平移到次日再对节气表，平移后的日期不是交节日，修正不触发
  //   （2026-06-05 23:45 芒种前3分钟案：月柱应为癸巳，误排甲午）。
  const ziHourStyle = opts.ziHourStyle ?? 'next-day';
  const birthSolar = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, 0);
  let calcSolar = birthSolar;
  if (ziHourStyle === 'next-day' && t.hour === 23) {
    const nextDay = birthSolar.next(1); // 次日
    calcSolar = Solar.fromYmdHms(nextDay.getYear(), nextDay.getMonth(), nextDay.getDay(), 0, t.minute, 0);
  }
  const lunar = calcSolar.getLunar();
  const ec = lunar.getEightChar();
  const dayGan = ec.getDayGan() as Gan;
  const voidZhi = ec.getDayXunKong().split('') as [Zhi, Zhi];
  const yearVoidZhi = ec.getYearXunKong().split('') as [Zhi, Zhi];

  // 交节日口径修正：lunar-javascript 的月柱/起运按「交节日 0 点」切，
  // 生在节气当天、交节时刻之前的，月柱与大运整体退回上一节。
  const JIE_ORDER = ['小寒','立春','惊蛰','清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪'];
  const fixTerm = (() => {
    const ymd = `${birthSolar.getYear()}-${String(birthSolar.getMonth()).padStart(2, '0')}-${String(birthSolar.getDay()).padStart(2, '0')}`;
    for (const name of JIE_ORDER) {
      const term = birthSolar.getLunar().getJieQiTable()[name];
      if (term && term.toYmd() === ymd) {
        const bt = birthSolar.getHour() * 3600 + birthSolar.getMinute() * 60;
        const tt = term.getHour() * 3600 + term.getMinute() * 60 + term.getSecond();
        return { name, termSolar: term, beforeTerm: bt < tt };
      }
    }
    return null;
  })();

  let monthGanZhi = ec.getMonth();
  let yun = ec.getYun(gender === '男' ? 1 : 0);
  if (fixTerm?.beforeTerm) {
    // 用前一天的月柱（必在上一节区间内），大运与起运手工重排
    monthGanZhi = birthSolar.next(-1).getLunar().getEightChar().getMonth();
    const mg = monthGanZhi[0] as Gan, mz = monthGanZhi[1] as Zhi;
    const forward = (GAN_YINYANG[ec.getYearGan() as Gan] === '阳') === (gender === '男'); // 阳男阴女顺行
    const step = forward ? 1 : -1;
    // 起运：节气表扩到前后各40天三张表——年初年末出生的「上一个节」查不到会落入72小时兜底
    const birthMs = Date.UTC(birthSolar.getYear(), birthSolar.getMonth() - 1, birthSolar.getDay(), birthSolar.getHour(), birthSolar.getMinute());
    const jieSolars = Array.from(new Map(
      [birthSolar, birthSolar.next(-40), birthSolar.next(40)]
        .flatMap(s => JIE_ORDER.map(n => s.getLunar().getJieQiTable()[n]))
        .filter(Boolean)
        .map((s: any) => [Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute()), s] as [number, any])
    ).entries()).map(([ms, s]) => ({ ms, s })).sort((a, b) => a.ms - b.ms);
    const target = forward
      ? jieSolars.find(j => j.ms > birthMs)
      : [...jieSolars].reverse().find(j => j.ms <= birthMs);
    const hoursToTerm = target ? Math.abs(target.ms - birthMs) / 3600000 : 72;
    const qiYunMs = birthMs + (hoursToTerm / 72) * 360 * 86400000;
    const qiYunDate = new Date(qiYunMs);
    const qiYunYear = qiYunDate.getUTCFullYear();
    const gI = GANS.indexOf(mg), zI = ZHIS.indexOf(mz);
    const manual: DaYunInfo[] = [];
    for (let i = 1; i <= 8; i++) {
      const g = GANS[(gI + step * i + 120) % 10], z = ZHIS[(zI + step * i + 120) % 12];
      manual.push({
        ganZhi: g + z, gan: g, zhi: z,
        ganShiShen: shiShenOf(dayGan, g),
        zhiShiShen: shiShenOf(dayGan, ZHI_CANGGAN[z][0]),
        startYear: qiYunYear + (i - 1) * 10,
        endYear: qiYunYear + (i - 1) * 10 + 9,
        wuxing: { gan: GAN_WUXING[g], zhi: ZHI_WUXING[z] },
      });
    }
    yun = { getStartSolar: () => Solar.fromYmd(qiYunYear, qiYunDate.getUTCMonth() + 1, qiYunDate.getUTCDate()), getDaYun: () => [] as any, _manual: manual } as any;
  }
  const pillars = {
    year: buildPillar(ec.getYear(), dayGan, voidZhi),
    month: buildPillar(monthGanZhi, dayGan, voidZhi),
    day: buildPillar(ec.getDay(), dayGan, voidZhi),
    time: buildPillar(ec.getTime(), dayGan, voidZhi),
  };
  const startSolar = yun.getStartSolar();
  const qiYunAge = startSolar.getYear() - t.year;
  // 神煞按柱回填（年支、日支双查锚；月支作天德月德锚）
  const anchors: Zhi[] = [pillars.year.zhi, pillars.day.zhi];
  [pillars.year, pillars.month, pillars.day, pillars.time]
    .forEach(p => { p.shenSha = shenShaOn(p.gan, p.zhi, dayGan, anchors, pillars.month.zhi); });
  const daYunList: DaYunInfo[] = ((yun as any)._manual || yun.getDaYun().slice(1, 9)).map((dy: any) => {
    if ((yun as any)._manual) return dy;
    const gz = dy.getGanZhi();
    const g = gz[0] as Gan, z = gz[1] as Zhi;
    return {
      ganZhi: gz, gan: g, zhi: z,
      ganShiShen: shiShenOf(dayGan, g),
      zhiShiShen: shiShenOf(dayGan, ZHI_CANGGAN[z][0]),
      startYear: dy.getStartYear(), endYear: dy.getEndYear(),
      wuxing: { gan: GAN_WUXING[g], zhi: ZHI_WUXING[z] }
    };
  });
  return {
    gender,
    solarText: fmt(year, month, day, hour, minute),
    ...(trueSolarText ? { trueSolarText } : {}),
    ziHourStyle,
    pillars, dayMaster: dayGan,
    dayMasterWuxing: GAN_WUXING[dayGan],
    dayMasterYinyang: GAN_YINYANG[dayGan],
    monthZhi: pillars.month.zhi,
    voidZhi, yearVoidZhi,
    daYunList, qiYunAge,
    startSolarText: startSolar.toYmd(),
    ...chartGongsOf(pillars.year.gan, monthGanZhi, ec.getDay(), pillars.time.zhi),
  };
}

/**
 * 农历入口：农历年月日（+时辰）排盘。
 * @param lunarMonth 农历月份 1-12；闰月传 opts.leapMonth=true（历法库口径：闰月内部记为负月）
 * 其余选项（真太阳时、晚子时口径）与 buildChart 一致——农历输入同样支持出生地修正。
 */
export function buildChartFromLunar(
  lunarYear: number, lunarMonth: number, lunarDay: number,
  hour: number, minute: number, gender: '男'|'女',
  opts: ChartOptions & { leapMonth?: boolean } = {},
): Chart {
  const lunar = Lunar.fromYmdHms(lunarYear, opts.leapMonth ? -lunarMonth : lunarMonth, lunarDay, hour, minute, 0);
  const solar = lunar.getSolar();
  const chart = buildChart(solar.getYear(), solar.getMonth(), solar.getDay(), hour, minute, gender, opts);
  const leapMark = opts.leapMonth ? '闰' : '';
  chart.lunarText = `农历${lunarYear}年${leapMark}${lunarMonth}月${lunarDay}日`;
  return chart;
}
