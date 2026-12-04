export interface SolarTimeInput {
    longitude?: number;
    tzOffset?: number;
    useEot?: boolean;
}
/** 均时差（分钟），NOAA/Spencer 近似公式。正=真太阳比平太阳快 */
export declare function equationOfTimeMinutes(year: number, month: number, day: number): number;
/** 时区中央经线（如 UTC+8 → 120°E） */
export declare function tzLongitude(tzOffset: number): number;
/**
 * 真太阳时修正量（分钟）= 经度修正 + 均时差（可选）。
 * 用法：把钟表时间加上这个分钟数，即得当地真太阳时。
 */
export declare function solarCorrectionMinutes(year: number, month: number, day: number, opts: SolarTimeInput & {
    longitude: number;
}): number;
export interface YmdHm {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
}
/** 钟表时间 + 修正分钟 → 修正后时间（自动处理跨日） */
export declare function applyCorrection(t: YmdHm, minutes: number): YmdHm;
export declare const CITY_LONGITUDE: Record<string, number>;
/** 解析出生地：数字经度直接使用，字符串查城市表。查不到抛错（宁缺勿滥） */
export declare function resolveLongitude(place: string | number): number;
//# sourceMappingURL=solar.d.ts.map