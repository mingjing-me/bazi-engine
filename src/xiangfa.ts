// 象法数据层：纳音、旬/旬空、星运自坐、胎元胎息命宫身宫、神煞
// 公式与 lunar 历法库逐案核对（cantian 公开案例 戊寅己未己卯辛未：胎元庚戌、胎息甲戌、
// 命宫乙卯、身宫乙卯、年柱星运死/自坐长生，全部吻合）。
// 定位：纯查表计算的「盘面粉饰层」——供展示与阅读体验，不参与旺衰格局判定。
import { GANS, ZHIS, GANHE, LIUHE, LU, DIWANG, GAN_YINYANG } from './core.js';
import type { Gan, Zhi } from './core.js';

// ---------- 六十甲子纳音 ----------
export const NAYIN: Record<string, string> = {
  '甲子': '海中金', '乙丑': '海中金', '丙寅': '炉中火', '丁卯': '炉中火', '戊辰': '大林木',
  '己巳': '大林木', '庚午': '路旁土', '辛未': '路旁土', '壬申': '剑锋金', '癸酉': '剑锋金',
  '甲戌': '山头火', '乙亥': '山头火', '丙子': '涧下水', '丁丑': '涧下水', '戊寅': '城头土',
  '己卯': '城头土', '庚辰': '白蜡金', '辛巳': '白蜡金', '壬午': '杨柳木', '癸未': '杨柳木',
  '甲申': '泉中水', '乙酉': '泉中水', '丙戌': '屋上土', '丁亥': '屋上土', '戊子': '霹雳火',
  '己丑': '霹雳火', '庚寅': '松柏木', '辛卯': '松柏木', '壬辰': '长流水', '癸巳': '长流水',
  '甲午': '沙中金', '乙未': '沙中金', '丙申': '山下火', '丁酉': '山下火', '戊戌': '平地木',
  '己亥': '平地木', '庚子': '壁上土', '辛丑': '壁上土', '壬寅': '金箔金', '癸卯': '金箔金',
  '甲辰': '覆灯火', '乙巳': '覆灯火', '丙午': '天河水', '丁未': '天河水', '戊申': '大驿土',
  '己酉': '大驿土', '庚戌': '钗钏金', '辛亥': '钗钏金', '壬子': '桑柘木', '癸丑': '桑柘木',
  '甲寅': '大溪水', '乙卯': '大溪水', '丙辰': '沙中土', '丁巳': '沙中土', '戊午': '天上火',
  '己未': '天上火', '庚申': '石榴木', '辛酉': '石榴木', '壬戌': '大海水', '癸亥': '大海水',
};

// ---------- 旬与旬空（六甲旬公式：旬首地支前两位为空） ----------
export function xunOf(ganzhi: string): string {
  const gi = GANS.indexOf(ganzhi[0] as Gan);
  const zi = ZHIS.indexOf(ganzhi[1] as Zhi);
  const xunShou = (zi - gi + 12) % 12;
  return '甲' + ZHIS[xunShou];
}
export function xunKongOfGanZhi(ganzhi: string): [Zhi, Zhi] {
  const gi = GANS.indexOf(ganzhi[0] as Gan);
  const zi = ZHIS.indexOf(ganzhi[1] as Zhi);
  const xunShou = (zi - gi + 12) % 12;
  return [ZHIS[(xunShou + 10) % 12], ZHIS[(xunShou + 11) % 12]];
}

// ---------- 十二长生全周期（阳干顺行、阴干逆行，火土同宫） ----------
// 顺序：长生→沐浴→冠带→临官→帝旺→衰→病→死→墓→绝→胎→养
export const STAGE_NAMES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'] as const;
const ZHANGSHENG_CYCLE: Record<Gan, Zhi[]> = {
  甲: ['亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌'],
  乙: ['午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌', '酉', '申', '未'],
  丙: ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
  丁: ['酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌'],
  戊: ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
  己: ['酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌'],
  庚: ['巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰'],
  辛: ['子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑'],
  壬: ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'],
  癸: ['卯', '寅', '丑', '子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰'],
};
export function changShengOf(gan: Gan, zhi: Zhi): string {
  return STAGE_NAMES[ZHANGSHENG_CYCLE[gan].indexOf(zhi)];
}

// ---------- 胎元·胎息·命宫·身宫 ----------
const MONTH_ZHI: Zhi[] = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑']; // 正月起寅
// 命宫/身宫天干用五虎遁：年干起正月干 = (yearGanIndex%5)*2+2
function gongGan(yearGan: Gan, offset: number): Gan {
  const start = ((GANS.indexOf(yearGan) % 5) * 2 + 2) % 10; // 甲己年丙寅(2)、乙庚年戊寅(4)…
  return GANS[(start + offset - 1) % 10];
}
// 胎元：月干顺推一位、月支顺推三位（受胎之月）
export function taiYuanOf(monthGanZhi: string): string {
  const g = GANS[(GANS.indexOf(monthGanZhi[0] as Gan) + 1) % 10];
  const z = ZHIS[(ZHIS.indexOf(monthGanZhi[1] as Zhi) + 3) % 12];
  return g + z;
}
// 胎息：日柱天干之五合、地支之六合
export function taiXiOf(dayGanZhi: string): string {
  const dg = dayGanZhi[0] as Gan, dz = dayGanZhi[1] as Zhi;
  const heGan = GANHE.find(h => h[0] === dg || h[1] === dg)!;
  const heZhi = LIUHE.find(h => h[0] === dz || h[1] === dz)!;
  return (heGan[0] === dg ? heGan[1] : heGan[0]) + (heZhi[0] === dz ? heZhi[1] : heZhi[0]);
}
// 命宫：月支序+时支序（寅起算，1 起），14 或 26 减之，余数起支；干以五虎遁起
export function mingGongOf(yearGan: Gan, monthZhi: Zhi, timeZhi: Zhi): string {
  const s = (MONTH_ZHI.indexOf(monthZhi) + 1) + (MONTH_ZHI.indexOf(timeZhi) + 1); // 1 起序
  const pos1 = (s >= 14 ? 26 : 14) - s; // 1 起命宫支序
  return gongGan(yearGan, pos1) + MONTH_ZHI[pos1 - 1];
}
// 身宫：月支序（寅起）+时支序（子起），过 12 减 12
export function shenGongOf(yearGan: Gan, monthZhi: Zhi, timeZhi: Zhi): string {
  let pos1 = (MONTH_ZHI.indexOf(monthZhi) + 1) + (ZHIS.indexOf(timeZhi) + 1);
  if (pos1 > 12) pos1 -= 12;
  return gongGan(yearGan, pos1) + MONTH_ZHI[pos1 - 1];
}

// ---------- 神煞（核心煞，按柱标注） ----------
// 天乙贵人（以日干查）
const TIANYI: Record<Gan, Zhi[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['寅', '午'], 壬: ['卯', '巳'], 癸: ['卯', '巳'],
};
// 文昌贵人（以日干查）
const WENCHANG: Record<Gan, Zhi> = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};
// 三合局锚 → 桃花/驿马/华盖（以年支、日支双查）
const SANHE_SHA: Record<string, { 桃花: Zhi; 驿马: Zhi; 华盖: Zhi }> = {
  '申子辰': { 桃花: '酉', 驿马: '寅', 华盖: '辰' },
  '寅午戌': { 桃花: '卯', 驿马: '申', 华盖: '戌' },
  '巳酉丑': { 桃花: '午', 驿马: '亥', 华盖: '丑' },
  '亥卯未': { 桃花: '子', 驿马: '巳', 华盖: '未' },
};
function anchorOf(z: Zhi): { 桃花: Zhi; 驿马: Zhi; 华盖: Zhi } | null {
  const key = Object.keys(SANHE_SHA).find(k => k.includes(z));
  return key ? SANHE_SHA[key] : null;
}

// 国印贵人（以日干查，《渊海子平》口径）
const GUOYIN: Record<Gan, Zhi> = {
  甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑', 己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申',
};
// 金舆（以日干查；注：另有年干派与异表——主流日干表）
const JINYU: Record<Gan, Zhi> = {
  甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅',
};
// 天德贵人（以月支查，得干或支）；天德合=天德之五合（干）或六合（支）之字
const TIANDE: Record<Zhi, Gan | Zhi> = {
  寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
  申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
};
// 月德贵人（以月支三合局查，皆阳干）；月德合=月德之五合之干
const YUEDE: Record<string, Gan> = { '寅午戌': '丙', '申子辰': '壬', '亥卯未': '甲', '巳酉丑': '庚' };
const heGanOf = (g: Gan): Gan => { const h = GANHE.find(x => x[0] === g || x[1] === g)!; return (h[0] === g ? h[1] : h[0]) as Gan; };
const heZhiOf = (z: Zhi): Zhi => { const h = LIUHE.find(x => x[0] === z || x[1] === z)!; return (h[0] === z ? h[1] : h[0]) as Zhi; };
function yueDeOf(monthZhi: Zhi): Gan | null {
  const key = Object.keys(YUEDE).find(k => k.includes(monthZhi));
  return key ? YUEDE[key] : null;
}

/**
 * 计算某一支柱上的神煞。
 * 日干为锚：天乙/文昌/禄/刃/国印/金舆；月支为锚：天德（合）/月德（合）；年日支双查：桃花/驿马/华盖。
 * @param gan 本柱天干（天德月德可能落在干上）
 * @param zhi 本柱地支
 * @param dayGan 日主
 * @param anchors 年支与日支（桃花/驿马/华盖双查锚）
 * @param monthZhi 月令（天德/月德锚）
 */
export function shenShaOn(gan: Gan, zhi: Zhi, dayGan: Gan, anchors: Zhi[], monthZhi: Zhi): string[] {
  const hits: string[] = [];
  if (TIANYI[dayGan].includes(zhi)) hits.push('天乙贵人');
  if (WENCHANG[dayGan] === zhi) hits.push('文昌贵人');
  if (GUOYIN[dayGan] === zhi) hits.push('国印');
  if (JINYU[dayGan] === zhi) hits.push('金舆');
  if (LU[dayGan] === zhi) hits.push('禄神');
  if (GAN_YINYANG[dayGan] === '阳' && DIWANG[dayGan] === zhi) hits.push('羊刃');
  // 天德（合）：目标或干或支；本字不在而合字在，记「天德合」
  const td = TIANDE[monthZhi];
  if (td) {
    if (GANS.includes(td as Gan)) {
      if (gan === td) hits.push('天德');
      else if (heGanOf(td as Gan) === gan) hits.push('天德合');
    } else {
      if (zhi === td) hits.push('天德');
      else if (heZhiOf(td as Zhi) === zhi) hits.push('天德合');
    }
  }
  // 月德（合）：目标皆阳干
  const yd = yueDeOf(monthZhi);
  if (yd) {
    if (gan === yd) hits.push('月德');
    else if (heGanOf(yd) === gan) hits.push('月德合');
  }
  for (const a of anchors) {
    const row = anchorOf(a);
    if (!row) continue;
    if (row.桃花 === zhi && !hits.includes('桃花')) hits.push('桃花');
    if (row.驿马 === zhi && !hits.includes('驿马')) hits.push('驿马');
    if (row.华盖 === zhi && !hits.includes('华盖')) hits.push('华盖');
  }
  return hits;
}

// ---------- 图表级增强 ----------
export interface ChartGongs { taiYuan: string; taiXi: string; mingGong: string; shenGong: string; }
export function chartGongsOf(yearGan: Gan, monthGanZhi: string, dayGanZhi: string, timeZhi: Zhi): ChartGongs {
  const mz = monthGanZhi[1] as Zhi;
  return {
    taiYuan: taiYuanOf(monthGanZhi),
    taiXi: taiXiOf(dayGanZhi),
    mingGong: mingGongOf(yearGan, mz, timeZhi),
    shenGong: shenGongOf(yearGan, mz, timeZhi),
  };
}
