// 真太阳时换算：经度修正 + 均时差（Equation of Time）
// 钟表时间是时区均值时间，真太阳时是当地实际太阳位置时间——排盘用后者才是「当地的时辰」。
// 经度修正：(出生地经度 − 时区中央经线) × 4 分钟/度（地球自转 15°/小时）。
// 均时差：地球轨道离心率与黄赤交角造成的全年 ±16 分钟波动，用 NOAA 近似公式（误差 ≤1 分钟）。

export interface SolarTimeInput {
  longitude?: number;      // 出生地经度（东经为正）。不给则不修正
  tzOffset?: number;       // 时区（小时），默认 8（中国）
  useEot?: boolean;        // 是否叠加均时差，默认 true
}

/** 年积日（1-366） */
function dayOfYear(year: number, month: number, day: number): number {
  const t = Date.UTC(year, month - 1, day);
  const start = Date.UTC(year, 0, 1);
  return Math.round((t - start) / 86400000) + 1;
}

/** 均时差（分钟），NOAA/Spencer 近似公式。正=真太阳比平太阳快 */
export function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const n = dayOfYear(year, month, day);
  const B = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

/** 时区中央经线（如 UTC+8 → 120°E） */
export function tzLongitude(tzOffset: number): number {
  return tzOffset * 15;
}

/**
 * 真太阳时修正量（分钟）= 经度修正 + 均时差（可选）。
 * 用法：把钟表时间加上这个分钟数，即得当地真太阳时。
 */
export function solarCorrectionMinutes(
  year: number, month: number, day: number,
  opts: SolarTimeInput & { longitude: number },
): number {
  const tz = opts.tzOffset ?? 8;
  const lonCorr = (opts.longitude - tzLongitude(tz)) * 4;
  const eot = (opts.useEot ?? true) ? equationOfTimeMinutes(year, month, day) : 0;
  return lonCorr + eot;
}

export interface YmdHm { year: number; month: number; day: number; hour: number; minute: number; }

/** 钟表时间 + 修正分钟 → 修正后时间（自动处理跨日） */
export function applyCorrection(t: YmdHm, minutes: number): YmdHm {
  const ms = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) + Math.round(minutes * 60000);
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

// 主要城市经度表（东经°，覆盖省会/直辖市/港澳台北及命理常用地）
export const CITY_LONGITUDE: Record<string, number> = {
  北京: 116.41, 上海: 121.47, 天津: 117.20, 重庆: 106.55,
  广州: 113.26, 深圳: 114.06, 珠海: 113.57, 佛山: 113.12, 东莞: 113.75,
  杭州: 120.15, 宁波: 121.55, 温州: 120.70, 南京: 118.78, 苏州: 120.62, 无锡: 120.30,
  武汉: 114.30, 成都: 104.07, 西安: 108.94, 青岛: 120.38, 济南: 117.12,
  郑州: 113.63, 长沙: 112.94, 合肥: 117.28, 福州: 119.30, 厦门: 118.09, 南昌: 115.86,
  沈阳: 123.43, 大连: 121.62, 长春: 125.32, 哈尔滨: 126.63,
  石家庄: 114.51, 太原: 112.55, 呼和浩特: 111.75,
  兰州: 103.83, 西宁: 101.78, 银川: 106.23, 乌鲁木齐: 87.62, 拉萨: 91.14,
  昆明: 102.83, 贵阳: 106.63, 南宁: 108.37, 海口: 110.33, 三亚: 109.51,
  香港: 114.17, 澳门: 113.55, 台北: 121.56, 高雄: 120.31,
};

/** 解析出生地：数字经度直接使用，字符串查城市表。查不到抛错（宁缺勿滥） */
export function resolveLongitude(place: string | number): number {
  if (typeof place === 'number') return place;
  const lon = CITY_LONGITUDE[place];
  if (lon === undefined) {
    throw new Error(`城市「${place}」不在内置经度表（共 ${Object.keys(CITY_LONGITUDE).length} 城），请直接传经度数字`);
  }
  return lon;
}
