// 六爻排卦引擎（事实层）：六爻值（6老阴/7少阳/8少阴/9老阳）→ 本卦/变卦、八宫世应、纳甲、六亲、六神、
// 旬空、月破日破、伏神、进退神。装卦严守《火珠林》正法。
// 只含装卦事实层——不占断。断卦规则属各家体系，不在本库。
import { GANS, ZHIS, ZHI_WUXING, SHENG, KE, CHONG } from './core.js';
import type { Gan, Zhi, WuXing } from './core.js';
import { xunKongOfGanZhi } from './xiangfa.js';

const zi = (z: Zhi) => ZHIS.indexOf(z);

// ── 八卦（自下而上，1=阳 0=阴）──
type Trigram = '乾' | '兑' | '离' | '震' | '巽' | '坎' | '艮' | '坤';
const TRIGRAM_LINES: Record<Trigram, number[]> = {
  乾: [1, 1, 1], 兑: [1, 1, 0], 离: [1, 0, 1], 震: [1, 0, 0],
  巽: [0, 1, 1], 坎: [0, 1, 0], 艮: [0, 0, 1], 坤: [0, 0, 0],
};
const TRIGRAMS = Object.keys(TRIGRAM_LINES) as Trigram[];
const TRIGRAM_WX: Record<Trigram, WuXing> = { 乾: '金', 兑: '金', 离: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土' };
const linesToTrigram = (l: number[]): Trigram =>
  TRIGRAMS.find(t => TRIGRAM_LINES[t].every((v, i) => v === l[i]))!;

// ── 六十四卦名（上卦×下卦）──
const GUA_NAME: Record<Trigram, Record<Trigram, string>> = {
  乾: { 乾: '乾为天', 兑: '天泽履', 离: '天火同人', 震: '天雷无妄', 巽: '天风姤', 坎: '天水讼', 艮: '天山遁', 坤: '天地否' },
  兑: { 乾: '泽天夬', 兑: '兑为泽', 离: '泽火革', 震: '泽雷随', 巽: '泽风大过', 坎: '泽水困', 艮: '泽山咸', 坤: '泽地萃' },
  离: { 乾: '火天大有', 兑: '火泽睽', 离: '离为火', 震: '火雷噬嗑', 巽: '火风鼎', 坎: '火水未济', 艮: '火山旅', 坤: '火地晋' },
  震: { 乾: '雷天大壮', 兑: '雷泽归妹', 离: '雷火丰', 震: '震为雷', 巽: '雷风恒', 坎: '雷水解', 艮: '雷山小过', 坤: '雷地豫' },
  巽: { 乾: '风天小畜', 兑: '风泽中孚', 离: '风火家人', 震: '风雷益', 巽: '巽为风', 坎: '风水涣', 艮: '风山渐', 坤: '风地观' },
  坎: { 乾: '水天需', 兑: '水泽节', 离: '水火既济', 震: '水雷屯', 巽: '水风井', 坎: '坎为水', 艮: '水山蹇', 坤: '水地比' },
  艮: { 乾: '山天大畜', 兑: '山泽损', 离: '山火贲', 震: '山雷颐', 巽: '山风蛊', 坎: '山水蒙', 艮: '艮为山', 坤: '山地剥' },
  坤: { 乾: '地天泰', 兑: '地泽临', 离: '地火明夷', 震: '地雷复', 巽: '地风升', 坎: '地水师', 艮: '地山谦', 坤: '坤为地' },
};

// ── 八宫：宫五行 + 变爻序列得本宫八卦，世应随爻位 ──
export interface GongGua { name: string; lines: number[]; shi: number; ying: number; ju: string; }
const GONGS: Trigram[] = ['乾', '坎', '艮', '震', '巽', '离', '坤', '兑'];
// 变爻序列（0-based 爻位）：本宫不变；一世[0]；二世[0,1]；三世[0,1,2]；四世[0..3]；五世[0..4]；游魂[0,1,2,4]；归魂[4]
const JU_FLIPS: { ju: string; flips: number[]; shi: number }[] = [
  { ju: '本宫', flips: [], shi: 6 }, { ju: '一世', flips: [0], shi: 1 }, { ju: '二世', flips: [0, 1], shi: 2 },
  { ju: '三世', flips: [0, 1, 2], shi: 3 }, { ju: '四世', flips: [0, 1, 2, 3], shi: 4 }, { ju: '五世', flips: [0, 1, 2, 3, 4], shi: 5 },
  { ju: '游魂', flips: [0, 1, 2, 4], shi: 4 }, { ju: '归魂', flips: [4], shi: 3 },
];
function gongGuas(gong: Trigram): GongGua[] {
  const base = [...TRIGRAM_LINES[gong], ...TRIGRAM_LINES[gong]];
  return JU_FLIPS.map(({ ju, flips, shi }) => {
    const lines = base.map((v, i) => (flips.includes(i) ? 1 - v : v));
    const up = linesToTrigram(lines.slice(3)), low = linesToTrigram(lines.slice(0, 3));
    return { name: GUA_NAME[up][low], lines, shi, ying: ((shi + 2) % 6) + 1, ju };
  });
}
const ALL_64: (GongGua & { gong: Trigram })[] = GONGS.flatMap(g => gongGuas(g).map(x => ({ ...x, gong: g })));

// ── 纳甲（各宫内外卦所配干支，自下而上）──
const NAJIA: Record<Trigram, { inner: string[]; outer: string[] }> = {
  乾: { inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
  坎: { inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
  艮: { inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
  震: { inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
  巽: { inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
  离: { inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
  坤: { inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] },
  兑: { inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] },
};

// ── 六亲（相对宫五行）──
export type LiuQin = '兄弟' | '父母' | '子孙' | '官鬼' | '妻财';
function liuQinOf(gongWx: WuXing, yaoWx: WuXing): LiuQin {
  if (yaoWx === gongWx) return '兄弟';
  if (SHENG[yaoWx] === gongWx) return '父母';
  if (SHENG[gongWx] === yaoWx) return '子孙';
  if (KE[yaoWx] === gongWx) return '官鬼';
  return '妻财';
}

// ── 六神（以占日起青龙）──
const GODS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'] as const;
function godStart(dayGan: Gan): number {
  if ('甲乙'.includes(dayGan)) return 0;
  if ('丙丁'.includes(dayGan)) return 1;
  if (dayGan === '戊') return 2;
  if (dayGan === '己') return 3;
  if ('庚辛'.includes(dayGan)) return 4;
  return 5;
}

// ── 六冲卦 / 六合卦 ──
const GUA_LIUCHONG = new Set(['乾为天', '坎为水', '艮为山', '震为雷', '巽为风', '离为火', '坤为地', '兑为泽', '天雷无妄', '雷天大壮']);
const GUA_LIUHE = new Set(['天地否', '地天泰', '泽水困', '水泽节', '山火贲', '火山旅', '地雷复', '雷地豫']);

export interface YaoInfo {
  pos: number;               // 1-6（初爻=1）
  value: number;             // 6/7/8/9
  yang: boolean;             // 本卦阴阳
  dong: boolean;             // 老阴老阳为动
  ganZhi: string; wuxing: WuXing; qin: LiuQin; god: string;
  isShi: boolean; isYing: boolean;
  isVoid: boolean;           // 旬空
  isYuePo: boolean; isRiChong: boolean;
  fuShen?: { ganZhi: string; wuxing: WuXing; qin: LiuQin };  // 伏神（本宫所伏）
  bian?: { ganZhi: string; wuxing: WuXing; qin: LiuQin; jinTui: '进' | '退' | null }; // 动而化出
}

export interface LiuYaoChart {
  benName: string; bianName: string | null;
  gong: Trigram; gongWuxing: WuXing; ju: string;
  shiPos: number; yingPos: number;
  lines: YaoInfo[];          // 自下而上
  monthZhi: Zhi; dayGanZhi: string; voidZhi: [Zhi, Zhi];
  isLiuChong: boolean; isLiuHe: boolean;
  qinSet: LiuQin[];          // 本卦六亲现况（缺者不上卦）
}

function buildLines(values: number[], gong: Trigram, ju: string, shi: number, ying: number,
  dayGan: Gan, dayGanZhi: string, monthZhi: Zhi): { lines: YaoInfo[]; voidZhi: [Zhi, Zhi] } {
  const gongWx = TRIGRAM_WX[gong];
  const voidZhi = xunKongOfGanZhi(dayGanZhi);
  const g0 = godStart(dayGan);
  const up = linesToTrigram(values.slice(3).map(v => (v === 7 || v === 9 ? 1 : 0)));
  const low = linesToTrigram(values.slice(0, 3).map(v => (v === 7 || v === 9 ? 1 : 0)));
  const najia = [...NAJIA[low].inner, ...NAJIA[up].outer];
  // 伏神：本宫纯卦同位六亲（本卦缺亲时引用）
  const palaceGua = gongGuas(gong)[0];
  const pUp = linesToTrigram(palaceGua.lines.slice(3)), pLow = linesToTrigram(palaceGua.lines.slice(0, 3));
  const palaceNajia = [...NAJIA[pLow].inner, ...NAJIA[pUp].outer];
  const qins = najia.map(gz => liuQinOf(gongWx, ZHI_WUXING[gz[1] as Zhi]));
  const missing = (['兄弟', '父母', '子孙', '官鬼', '妻财'] as LiuQin[]).filter(q => !qins.includes(q));

  const lines: YaoInfo[] = values.map((v, i) => {
    const gz = najia[i], z = gz[1] as Zhi, wx = ZHI_WUXING[z];
    const qin = qins[i];
    let fuShen: YaoInfo['fuShen'];
    if (missing.length) {
      const pgz = palaceNajia[i], pwx = ZHI_WUXING[pgz[1] as Zhi], pqin = liuQinOf(gongWx, pwx);
      if (missing.includes(pqin)) fuShen = { ganZhi: pgz, wuxing: pwx, qin: pqin };
    }
    let bian: YaoInfo['bian'];
    if (v === 6 || v === 9) {
      // 动爻化出：以全部动爻齐变后的变卦纳甲为准（多爻齐动不可逐爻单变）
      const bAll = values.map(x => (x === 6 ? 9 : x === 9 ? 6 : x));
      const bUp = linesToTrigram(bAll.slice(3).map(x => (x === 7 || x === 9 ? 1 : 0)));
      const bLow = linesToTrigram(bAll.slice(0, 3).map(x => (x === 7 || x === 9 ? 1 : 0)));
      const bz = [...NAJIA[bLow].inner, ...NAJIA[bUp].outer][i];
      const bwx = ZHI_WUXING[bz[1] as Zhi];
      const jinTui = wx === bwx
        ? (zi(bz[1] as Zhi) - zi(z) + 12) % 12 === 1 ? '进' as const : '退' as const
        : null;
      bian = { ganZhi: bz, wuxing: bwx, qin: liuQinOf(gongWx, bwx), jinTui };
    }
    return {
      pos: i + 1, value: v, yang: v === 7 || v === 9, dong: v === 6 || v === 9,
      ganZhi: gz, wuxing: wx, qin, god: GODS[(g0 + i) % 6],
      isShi: i + 1 === shi, isYing: i + 1 === ying,
      isVoid: voidZhi.includes(z),
      isYuePo: CHONG.some(c => c.includes(z) && c.includes(monthZhi)),
      isRiChong: CHONG.some(c => c.includes(z) && c.includes(dayGanZhi[1] as Zhi)),
      fuShen, bian,
    };
  });
  return { lines, voidZhi };
}

/**
 * 装卦：六爻值（自下而上，6老阴/7少阳/8少阴/9老阳）+ 占日干支 + 月支 → 完整卦盘。
 * @param values 六个爻值，自下而上
 * @param dayGanZhi 占日干支（定旬空、六神）
 * @param monthZhi 占月地支（定月破）
 */
export function castLiuYao(values: number[], dayGanZhi: string, monthZhi: Zhi): LiuYaoChart {
  const dayGan = dayGanZhi[0] as Gan;
  const benLines = values.map(v => (v === 7 || v === 9 ? 1 : 0));
  const up = linesToTrigram(benLines.slice(3)), low = linesToTrigram(benLines.slice(0, 3));
  const name = GUA_NAME[up][low];
  const g = ALL_64.find(x => x.name === name)!;
  const { lines, voidZhi } = buildLines(values, g.gong, g.ju, g.shi, g.ying, dayGan, dayGanZhi, monthZhi);
  const hasDong = values.some(v => v === 6 || v === 9);
  let bianName: string | null = null;
  if (hasDong) {
    const bLines = values.map(v => (v === 6 ? 1 : v === 9 ? 0 : v === 7 ? 1 : 0));
    bianName = GUA_NAME[linesToTrigram(bLines.slice(3))][linesToTrigram(bLines.slice(0, 3))];
  }
  return {
    benName: name, bianName,
    gong: g.gong, gongWuxing: TRIGRAM_WX[g.gong], ju: g.ju,
    shiPos: g.shi, yingPos: g.ying,
    lines, monthZhi, dayGanZhi, voidZhi,
    isLiuChong: GUA_LIUCHONG.has(name), isLiuHe: GUA_LIUHE.has(name),
    qinSet: [...new Set(lines.map(l => l.qin))],
  };
}
