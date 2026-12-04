import type { Gan, Zhi, WuXing, ShiShen } from './core.js';
import type { ChartGongs } from './xiangfa.js';
export interface Pillar {
    gan: Gan;
    zhi: Zhi;
    ganShiShen: ShiShen | '日主';
    cangGan: {
        gan: Gan;
        shiShen: ShiShen;
        layer: '本气' | '中气' | '余气';
    }[];
    zhiShiShen: ShiShen;
    isVoid: boolean;
    nayin: string;
    xun: string;
    xunKong: string;
    xingYun: string;
    ziZuo: string;
    shenSha: string[];
}
export interface DaYunInfo {
    ganZhi: string;
    gan: Gan;
    zhi: Zhi;
    ganShiShen: ShiShen;
    zhiShiShen: ShiShen;
    startYear: number;
    endYear: number;
    wuxing: {
        gan: WuXing;
        zhi: WuXing;
    };
}
export interface Chart extends ChartGongs {
    gender: '男' | '女';
    solarText: string;
    trueSolarText?: string;
    lunarText?: string;
    ziHourStyle: 'next-day' | 'same-day';
    pillars: {
        year: Pillar;
        month: Pillar;
        day: Pillar;
        time: Pillar;
    };
    dayMaster: Gan;
    dayMasterWuxing: WuXing;
    dayMasterYinyang: '阳' | '阴';
    monthZhi: Zhi;
    voidZhi: [Zhi, Zhi];
    yearVoidZhi: [Zhi, Zhi];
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
    ziHourStyle?: 'next-day' | 'same-day';
}
export declare function buildPillar(ganzhi: string, dayGan: Gan, voidZhi: Zhi[]): Pillar;
export declare function buildChart(year: number, month: number, day: number, hour: number, minute: number, gender: '男' | '女', opts?: ChartOptions): Chart;
/**
 * 农历入口：农历年月日（+时辰）排盘。
 * @param lunarMonth 农历月份 1-12；闰月传 opts.leapMonth=true（历法库口径：闰月内部记为负月）
 * 其余选项（真太阳时、晚子时口径）与 buildChart 一致——农历输入同样支持出生地修正。
 */
export declare function buildChartFromLunar(lunarYear: number, lunarMonth: number, lunarDay: number, hour: number, minute: number, gender: '男' | '女', opts?: ChartOptions & {
    leapMonth?: boolean;
}): Chart;
//# sourceMappingURL=chart.d.ts.map