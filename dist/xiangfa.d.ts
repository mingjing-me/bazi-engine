import type { Gan, Zhi } from './core.js';
export declare const NAYIN: Record<string, string>;
export declare function xunOf(ganzhi: string): string;
export declare function xunKongOfGanZhi(ganzhi: string): [Zhi, Zhi];
export declare const STAGE_NAMES: readonly ["长生", "沐浴", "冠带", "临官", "帝旺", "衰", "病", "死", "墓", "绝", "胎", "养"];
export declare function changShengOf(gan: Gan, zhi: Zhi): string;
export declare function taiYuanOf(monthGanZhi: string): string;
export declare function taiXiOf(dayGanZhi: string): string;
export declare function mingGongOf(yearGan: Gan, monthZhi: Zhi, timeZhi: Zhi): string;
export declare function shenGongOf(yearGan: Gan, monthZhi: Zhi, timeZhi: Zhi): string;
/**
 * 计算某一支柱上的神煞。
 * 日干为锚：天乙/文昌/禄/刃/国印/金舆；月支为锚：天德（合）/月德（合）；年日支双查：桃花/驿马/华盖。
 * @param gan 本柱天干（天德月德可能落在干上）
 * @param zhi 本柱地支
 * @param dayGan 日主
 * @param anchors 年支与日支（桃花/驿马/华盖双查锚）
 * @param monthZhi 月令（天德/月德锚）
 */
export declare function shenShaOn(gan: Gan, zhi: Zhi, dayGan: Gan, anchors: Zhi[], monthZhi: Zhi): string[];
export interface ChartGongs {
    taiYuan: string;
    taiXi: string;
    mingGong: string;
    shenGong: string;
}
export declare function chartGongsOf(yearGan: Gan, monthGanZhi: string, dayGanZhi: string, timeZhi: Zhi): ChartGongs;
//# sourceMappingURL=xiangfa.d.ts.map