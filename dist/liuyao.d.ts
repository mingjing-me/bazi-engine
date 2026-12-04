import type { Zhi, WuXing } from './core.js';
type Trigram = '乾' | '兑' | '离' | '震' | '巽' | '坎' | '艮' | '坤';
export interface GongGua {
    name: string;
    lines: number[];
    shi: number;
    ying: number;
    ju: string;
}
export type LiuQin = '兄弟' | '父母' | '子孙' | '官鬼' | '妻财';
export interface YaoInfo {
    pos: number;
    value: number;
    yang: boolean;
    dong: boolean;
    ganZhi: string;
    wuxing: WuXing;
    qin: LiuQin;
    god: string;
    isShi: boolean;
    isYing: boolean;
    isVoid: boolean;
    isYuePo: boolean;
    isRiChong: boolean;
    fuShen?: {
        ganZhi: string;
        wuxing: WuXing;
        qin: LiuQin;
    };
    bian?: {
        ganZhi: string;
        wuxing: WuXing;
        qin: LiuQin;
        jinTui: '进' | '退' | null;
    };
}
export interface LiuYaoChart {
    benName: string;
    bianName: string | null;
    gong: Trigram;
    gongWuxing: WuXing;
    ju: string;
    shiPos: number;
    yingPos: number;
    lines: YaoInfo[];
    monthZhi: Zhi;
    dayGanZhi: string;
    voidZhi: [Zhi, Zhi];
    isLiuChong: boolean;
    isLiuHe: boolean;
    qinSet: LiuQin[];
}
/**
 * 装卦：六爻值（自下而上，6老阴/7少阳/8少阴/9老阳）+ 占日干支 + 月支 → 完整卦盘。
 * @param values 六个爻值，自下而上
 * @param dayGanZhi 占日干支（定旬空、六神）
 * @param monthZhi 占月地支（定月破）
 */
export declare function castLiuYao(values: number[], dayGanZhi: string, monthZhi: Zhi): LiuYaoChart;
export {};
//# sourceMappingURL=liuyao.d.ts.map