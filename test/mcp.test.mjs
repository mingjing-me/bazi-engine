// MCP 接口测试：5 个工具全部经 stdio JSON-RPC 按名调用验证（模板同 shiyun-engine/test/mcp.test.js）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

function callMcp(toolName, args) {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, ['dist/mcp.js'], { stdio: ['pipe', 'pipe', 'pipe'] });
    const timer = setTimeout(() => { srv.kill(); reject(new Error('mcp timeout')); }, 15000);
    srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } } }) + '\n');
    srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: toolName, arguments: args } }) + '\n');
    let buf = '';
    srv.stdout.on('data', (d) => {
      buf += d.toString();
      for (const line of buf.split('\n').filter(Boolean)) {
        try {
          const j = JSON.parse(line);
          if (j.id === 2) {
            clearTimeout(timer); srv.kill();
            if (j.error) return reject(new Error(j.error.message));
            resolve(JSON.parse(j.result.content[0].text));
          }
        } catch { /* 半行 */ }
      }
    });
    srv.on('error', reject);
  });
}

test('MCP build_chart 按名调用（交节日临界案）', async () => {
  const r = await callMcp('build_chart', { year: 1976, month: 11, day: 7, hour: 10, minute: 0, gender: '男' });
  assert.equal(r.pillars.month.gan + r.pillars.month.zhi, '戊戌'); // 立冬 14:58 前 → 退回上一节
  assert.equal(r.pillars.day.gan + r.pillars.day.zhi, '癸亥');
});

test('MCP build_chart 真太阳时（乌鲁木齐）', async () => {
  const r = await callMcp('build_chart', { year: 2000, month: 6, day: 1, hour: 12, minute: 30, gender: '男', place: '乌鲁木齐' });
  assert.equal(r.trueSolarText, '2000-06-01 10:22');
  assert.equal(r.pillars.time.zhi, '巳');
});

test('MCP build_chart_lunar 闰二月', async () => {
  const r = await callMcp('build_chart_lunar', { lunarYear: 2023, lunarMonth: 2, lunarDay: 15, hour: 8, minute: 0, gender: '男', leapMonth: true });
  assert.equal(r.solarText, '2023-04-05 08:00');
  assert.equal(r.lunarText, '农历2023年闰2月15日');
});

test('MCP reverse_lookup 按名调用', async () => {
  const r = await callMcp('reverse_lookup', { year: '己卯', month: '丙子', day: '戊午', startYear: 1999, endYear: 2001 });
  assert.equal(r.total, 1);
  assert.equal(r.matches[0].solarText, '2000-01-01');
  // 至少一柱校验：不给柱返回错误提示而非静默空查
  const bad = await callMcp('reverse_lookup', {});
  assert.ok(bad.error);
});

test('MCP cast_liuyao 按名调用', async () => {
  const r = await callMcp('cast_liuyao', { values: [7, 7, 7, 7, 7, 7], dayGanZhi: '甲子', monthZhi: '午' });
  assert.equal(r.benName, '乾为天');
  assert.equal(r.shiPos, 6);
  assert.equal(r.lines[0].ganZhi, '甲子');
});

test('MCP list_places 按名调用', async () => {
  const r = await callMcp('list_places', {});
  assert.ok(Object.keys(r.cities).length >= 40);
  assert.equal(r.cities['乌鲁木齐'], 87.62);
});
