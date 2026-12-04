import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChart, buildChartFromLunar, reverseLookup } from '../dist/index.js';

const pz = (c) => [c.pillars.year, c.pillars.month, c.pillars.day, c.pillars.time].map(p => p.gan + p.zhi);

test('交节日临界：1976-11-07 立冬 14:58，交节前出生月柱退回上一节', () => {
  assert.deepEqual(pz(buildChart(1976, 11, 7, 10, 0, '男')), ['丙辰', '戊戌', '癸亥', '丁巳']);
  assert.deepEqual(pz(buildChart(1976, 11, 7, 16, 0, '男')), ['丙辰', '己亥', '癸亥', '庚申']);
});

test('晚子时双口径：2026-06-05 23:45（芒种前3分钟案）', () => {
  // 东森默认口径：日柱按次日辛亥排，月柱不触发交节修正、保持癸巳
  const a = buildChart(2026, 6, 5, 23, 45, '男');
  assert.equal(a.ziHourStyle, 'next-day');
  assert.deepEqual(pz(a), ['丙午', '癸巳', '辛亥', '戊子']);
  // 兼容流派：不换日，日柱庚戌，时柱同为戊子（五鼠遁同日干）
  const b = buildChart(2026, 6, 5, 23, 45, '男', { ziHourStyle: 'same-day' });
  assert.deepEqual(pz(b), ['丙午', '癸巳', '庚戌', '戊子']);
});

test('真太阳时：乌鲁木齐（87.62°E）钟表 12:30 退回巳时', () => {
  const c = buildChart(2000, 6, 1, 12, 30, '男', { place: '乌鲁木齐' });
  assert.equal(c.trueSolarText, '2000-06-01 10:22');
  assert.equal(c.pillars.time.gan + c.pillars.time.zhi, '辛巳');
  // 不修正则时柱为午
  const raw = buildChart(2000, 6, 1, 12, 30, '男');
  assert.equal(raw.pillars.time.zhi, '午');
});

test('农历入口：2023 二月十五 与 闰二月十五 是两个不同的日子', () => {
  const a = buildChartFromLunar(2023, 2, 15, 8, 0, '男');
  assert.equal(a.solarText, '2023-03-06 08:00');
  assert.deepEqual(pz(a), ['癸卯', '乙卯', '癸亥', '丙辰']);
  const b = buildChartFromLunar(2023, 2, 15, 8, 0, '男', { leapMonth: true });
  assert.equal(b.solarText, '2023-04-05 08:00');
  assert.equal(b.lunarText, '农历2023年闰2月15日');
  assert.deepEqual(pz(b), ['癸卯', '乙卯', '癸巳', '丙辰']);
});

test('排盘反查：已知盘回环必含原日期，且干支一致', () => {
  const hits = reverseLookup({ year: '己卯', month: '丙子', day: '戊午' }, { startYear: 1999, endYear: 2001 });
  assert.deepEqual(hits.map(h => h.solarText), ['2000-01-01']);
  // 带时柱过滤：戊午日午时 = 戊午
  const hits2 = reverseLookup({ day: '戊午', time: '戊午' }, { startYear: 2000, endYear: 2000 });
  assert.ok(hits2.length > 0);
  assert.deepEqual(hits2[0].hours, [11, 12]);
});

test('反查非法干支直接抛错', () => {
  assert.throws(() => reverseLookup({ year: '甲丑' }));
  assert.throws(() => reverseLookup({ day: '猫卯' }));
});

test('年代边界：1885 / 2150 正常出盘（与 lunar_python 对照一致）', () => {
  assert.deepEqual(pz(buildChart(1885, 6, 15, 10, 0, '男')), ['乙酉', '壬午', '辛丑', '癸巳']);
  assert.deepEqual(pz(buildChart(2150, 6, 15, 10, 0, '男')), ['庚戌', '壬午', '庚戌', '辛巳']);
});

test('象法四件套：戊寅 己未 己卯 辛未 → 胎元庚戌、胎息甲戌、命宫乙卯、身宫乙卯', () => {
  const c = buildChart(1998, 7, 31, 14, 0, '男');
  assert.deepEqual(pz(c), ['戊寅', '己未', '己卯', '辛未']);
  assert.equal(c.taiYuan, '庚戌');
  assert.equal(c.taiXi, '甲戌');
  assert.equal(c.mingGong, '乙卯');
  assert.equal(c.shenGong, '乙卯');
});

test('柱上象法字段齐备：纳音/旬空/星运/自坐/神煞', () => {
  const c = buildChart(1998, 7, 31, 14, 0, '男');
  const y = c.pillars.year;
  assert.equal(y.nayin, '城头土');   // 戊寅
  assert.equal(y.xun, '甲戌');
  assert.equal(y.xunKong, '申酉');
  assert.ok(y.xingYun.length > 0 && y.ziZuo.length > 0);
  assert.ok(Array.isArray(y.shenSha));
});
