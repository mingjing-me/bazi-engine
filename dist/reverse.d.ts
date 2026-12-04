export interface ReverseQuery {
    year?: string;
    month?: string;
    day?: string;
    time?: string;
}
export interface ReverseMatch {
    year: number;
    month: number;
    day: number;
    solarText: string;
    yearGanZhi: string;
    monthGanZhi: string;
    dayGanZhi: string;
    /** 匹配 opts.time 的时辰列表（0-23 小时整点）；未指定时柱时为空数组 */
    hours: number[];
}
export interface ReverseOptions {
    startYear?: number;
    endYear?: number;
}
/**
 * 反查：给定任意柱组合，列出范围内全部匹配日。
 * 默认范围 1900–2100。指定了 time 柱时，hours 给出该日匹配的时辰（含晚子时的 23 点）。
 */
export declare function reverseLookup(query: ReverseQuery, opts?: ReverseOptions): ReverseMatch[];
//# sourceMappingURL=reverse.d.ts.map