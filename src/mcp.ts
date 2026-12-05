#!/usr/bin/env node
/**
 * bazi-engine MCP Server（stdio）
 * 让 AI 客户端（Claude/Kimi/Cursor 等）直接调用排盘事实层。
 * 用法：客户端 MCP 配置加一行 { "command": "npx", "args": ["@mingjing-me/bazi-engine"] }
 * 只排盘、不占断——判定层属明镜解ME 私有体系。
 * @license Apache-2.0 © 明镜解ME (mingjing.me)
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRequire } from 'node:module';
import { z } from 'zod';
import {
  buildChart, buildChartFromLunar, reverseLookup, castLiuYao,
  CITY_LONGITUDE, ZHIS,
} from './index.js';
import type { ChartOptions } from './index.js';
import type { Zhi } from './index.js';

const pkg = createRequire(import.meta.url)('../package.json') as { version: string };
const server = new McpServer({ name: 'bazi-engine', version: pkg.version });

const text = (obj: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(obj, null, 1) }] });

// 工具注解（MCP ToolAnnotations，M8ven/目录兼容审计项）：
// 全部工具均为只读纯计算——无写操作、无副作用、幂等、不开放外呼。
const ANNOT = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

const ZhiEnum = z.enum(ZHIS as [Zhi, ...Zhi[]]);

const chartOptsSchema = {
  place: z.union([z.string(), z.number()]).optional()
    .describe('出生地：城市名（用 list_places 查支持的城市）或经度数字。不给则按钟表时间排'),
  tzOffset: z.number().optional().describe('时区（小时），默认 8（中国标准时间）'),
  useEot: z.boolean().optional().describe('是否叠加均时差，默认 true（仅给出生地时生效）'),
  ziHourStyle: z.enum(['next-day', 'same-day']).optional()
    .describe("晚子时口径：'next-day' 日柱按次日排（默认，作者东森定口径，不认分早晚子时）；'same-day' 不换日（兼容流派）"),
};

const optsOf = (o: { place?: string | number; tzOffset?: number; useEot?: boolean; ziHourStyle?: 'next-day' | 'same-day' }): ChartOptions => {
  const opts: ChartOptions = {};
  if (o.place !== undefined) {
    if (typeof o.place === 'number') opts.longitude = o.place;
    else opts.place = o.place;
  }
  if (o.tzOffset !== undefined) opts.tzOffset = o.tzOffset;
  if (o.useEot !== undefined) opts.useEot = o.useEot;
  if (o.ziHourStyle !== undefined) opts.ziHourStyle = o.ziHourStyle;
  return opts;
};

server.tool(
  'build_chart',
  '八字排盘（核心）：阳历生日时刻 → 四柱干支、十神、藏干分层、纳音、旬空、星运/自坐、神煞（11种）、' +
  '胎元胎息命宫身宫、大运序列（起运细算，交节时刻修正）。可选真太阳时（出生地经度修正）。' +
  '只输出盘上事实，不做吉凶判定。BaZi charting: solar datetime → Four Pillars with full symbolic layer and luck pillars. Facts only, no fortune-telling verdicts.',
  {
    year: z.number().int().min(1800).max(2200).describe('公历年（实测支持 1885–2150）'),
    month: z.number().int().min(1).max(12).describe('公历月'),
    day: z.number().int().min(1).max(31).describe('公历日'),
    hour: z.number().int().min(0).max(23).describe('时（24小时制）'),
    minute: z.number().int().min(0).max(59).describe('分'),
    gender: z.enum(['男', '女']).describe('性别（定大运顺逆）'),
    ...chartOptsSchema,
  },
  ANNOT,
  async ({ year, month, day, hour, minute, gender, ...o }) =>
    text(buildChart(year, month, day, hour, minute, gender, optsOf(o))),
);

server.tool(
  'build_chart_lunar',
  '农历排盘：农历年月日（+时辰）→ 完整四柱盘，选项同 build_chart。' +
  '闰月传 leapMonth=true（历法库口径：闰月记为负月），绝不与正月混排。' +
  'Lunar-calendar input variant; leap month via leapMonth flag.',
  {
    lunarYear: z.number().int().min(1800).max(2200).describe('农历年'),
    lunarMonth: z.number().int().min(1).max(12).describe('农历月'),
    lunarDay: z.number().int().min(1).max(30).describe('农历日'),
    hour: z.number().int().min(0).max(23).describe('时（24小时制）'),
    minute: z.number().int().min(0).max(59).describe('分'),
    gender: z.enum(['男', '女']).describe('性别（定大运顺逆）'),
    leapMonth: z.boolean().optional().describe('是否闰月，默认 false'),
    ...chartOptsSchema,
  },
  ANNOT,
  async ({ lunarYear, lunarMonth, lunarDay, hour, minute, gender, leapMonth, ...o }) =>
    text(buildChartFromLunar(lunarYear, lunarMonth, lunarDay, hour, minute, gender, { ...optsOf(o), leapMonth })),
);

server.tool(
  'reverse_lookup',
  '排盘反查：给任意柱组合（年/月/日/时柱干支，至少一柱）反推范围内全部匹配的阳历日期。' +
  '用途：择日、考证、反推生辰。精度口径：年/月柱按「交节日 0 点」比对，交节日当天临界盘请用 build_chart 复核。' +
  'Reverse lookup: given any pillar subset, find all matching solar dates in range.',
  {
    year: z.string().optional().describe('年柱干支，如 甲子'),
    month: z.string().optional().describe('月柱干支，如 丙寅'),
    day: z.string().optional().describe('日柱干支（确定后按 60 天步长跳，查询最快）'),
    time: z.string().optional().describe('时柱干支（结果含匹配时辰列表）'),
    startYear: z.number().int().optional().describe('起始年，默认 1900'),
    endYear: z.number().int().optional().describe('结束年，默认 2100'),
  },
  ANNOT,
  async ({ year, month, day, time, startYear, endYear }) => {
    if (!year && !month && !day && !time) {
      return text({ error: '至少给一柱（year/month/day/time 任一）' });
    }
    const hits = reverseLookup(
      { ...(year ? { year } : {}), ...(month ? { month } : {}), ...(day ? { day } : {}), ...(time ? { time } : {}) },
      { ...(startYear ? { startYear } : {}), ...(endYear ? { endYear } : {}) },
    );
    const total = hits.length;
    const capped = hits.slice(0, 200);
    return text({ total, truncated: total > capped.length, matches: capped });
  },
);

server.tool(
  'cast_liuyao',
  '六爻装卦（事实层，《火珠林》正法）：六爻值 → 本卦/变卦、八宫世应、纳甲、六亲、六神、' +
  '旬空、月破日破、伏神、进退神。只占装卦事实，不做断卦。' +
  'LiuYao (Wen Wang Gua) casting: six line values → hexagram with najia, kinship, gods, void, hidden lines. Facts only.',
  {
    values: z.array(z.number().int().min(6).max(9)).length(6)
      .describe('六个爻值，自下而上：6=老阴(动)、7=少阳、8=少阴、9=老阳(动)'),
    dayGanZhi: z.string().describe('占日干支，如 甲子（定旬空、六神）'),
    monthZhi: ZhiEnum.describe('占月地支，如 午（定月破）'),
  },
  ANNOT,
  async ({ values, dayGanZhi, monthZhi }) => text(castLiuYao(values, dayGanZhi, monthZhi)),
);

server.tool(
  'list_places',
  '查询真太阳时内置的城市经度表（约 48 城）。城市不在表中的，build_chart 可改用 longitude 直接给经度。' +
  'List built-in cities with longitudes for true solar time correction.',
  {},
  ANNOT,
  async () => text({ cities: CITY_LONGITUDE, note: '不在表中的城市：build_chart 用 place 传经度数字即可' }),
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('bazi-engine MCP server ready (stdio)');
