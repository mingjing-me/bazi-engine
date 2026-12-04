declare module 'lunar-javascript' {
  export class EightChar {
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
    getYearXunKong(): string;
    getDayXunKong(): string;
    getYun(gender: 0 | 1): Yun;
  }
  export class Yun {
    getStartSolar(): Solar;
    getDaYun(): DaYun[];
  }
  export class DaYun {
    getStartAge(): number;
    getStartYear(): number;
    getGanZhi(): string;
  }
  export class Lunar {
    static fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Lunar;
    getSolar(): Solar;
    getEightChar(): EightChar;
    getJieQiTable(): Record<string, Solar>;
    getYearInGanZhiExact(): string;
    getMonthInGanZhiExact(): string;
    getDayInGanZhiExact(): string;
    getTimeInGanZhi(): string;
  }
  export class Solar {
    static fromYmd(y: number, m: number, d: number): Solar;
    static fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Solar;
    getLunar(): Lunar;
    next(days: number): Solar;
    toYmd(): string;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
  }
}
