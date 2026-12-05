# CHANGELOG

## 0.2.0 — 2026-12-05

- 新增 MCP server（stdio）：5 个工具 build_chart / build_chart_lunar / reverse_lookup / cast_liuyao / list_places，全部只读纯计算注解
- 登记进 MCP 官方 Registry：io.github.mingjing-me/bazi-engine
- 测试扩至 20 例（含 6 例 MCP stdio 按名调用）

## 0.1.0 — 2026-12-04

首个公开版本。明镜解ME 线上站同源事实层底座抽包：

- 四柱排盘：干支、十神、藏干分层、纳音、旬空、星运/自坐、神煞（11 种）、胎元胎息命宫身宫
- 大运起运细算：三天折一年，交节日时刻修正（1976 立冬案）
- 真太阳时：经度修正 + 均时差，内置约 48 城经度表
- 农历输入：含闰月（leapMonth）
- 晚子时双口径：默认东森口径换日（不认分早晚子时），same-day 兼容开关
- 排盘反查：任意柱组合反推阳历日期（默认 1900–2100）
- 六爻装卦事实层：世应、纳甲、六亲、六神、旬空、伏神、进退神（《火珠林》正法）
- 年代边界实测 1885–2150，与 lunar_python 交叉对照
- 测试 14 例全绿
