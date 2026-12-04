import { test } from 'node:test';
import assert from 'node:assert/strict';
import { castLiuYao } from '../dist/index.js';

test('乾为天：全少阳，本宫世六应三，初爻甲子子孙', () => {
  const c = castLiuYao([7, 7, 7, 7, 7, 7], '甲子', '午');
  assert.equal(c.benName, '乾为天');
  assert.equal(c.bianName, null);
  assert.equal(c.gong, '乾');
  assert.equal(c.ju, '本宫');
  assert.equal(c.shiPos, 6);
  assert.equal(c.yingPos, 3);
  assert.equal(c.lines[0].ganZhi, '甲子');
  assert.equal(c.lines[0].qin, '子孙');
  assert.equal(c.isLiuChong, true); // 八纯卦皆六冲
});

test('动爻变卦：下卦全动 地天泰 → 坤为地', () => {
  const c = castLiuYao([9, 9, 9, 8, 8, 8], '甲子', '午'); // 下乾三爻全老阳
  assert.equal(c.benName, '地天泰');
  assert.equal(c.bianName, '坤为地');
  assert.deepEqual(c.lines.filter(l => l.dong).map(l => l.pos), [1, 2, 3]);
  // 老阳化阴：泰卦初爻甲子，化出变卦（坤）初爻乙未
  assert.equal(c.lines[0].ganZhi, '甲子');
  assert.equal(c.lines[0].bian.ganZhi, '乙未');
});

test('卦名表抽查：修正过的离宫/艮宫卦名', () => {
  // 上离下震 = 火雷噬嗑；上离下巽 = 火风鼎；上震下离 = 雷火丰
  const mk = (up, low) => castLiuYao([...low, ...up], '甲子', '午').benName;
  const Y = 7, N = 8; // 少阳/少阴
  assert.equal(mk([Y, N, Y], [Y, N, N]), '火雷噬嗑');
  assert.equal(mk([Y, N, Y], [N, Y, Y]), '火风鼎');
  assert.equal(mk([Y, N, N], [Y, N, Y]), '雷火丰');
  // 艮宫：山雷颐 / 艮为山 / 山地剥 / 山天大畜
  assert.equal(mk([N, N, Y], [Y, N, N]), '山雷颐');
  assert.equal(mk([N, N, Y], [N, N, Y]), '艮为山');
  assert.equal(mk([N, N, Y], [N, N, N]), '山地剥');
  assert.equal(mk([N, N, Y], [Y, Y, Y]), '山天大畜');
});

test('旬空标注：甲子旬空戌亥', () => {
  const c = castLiuYao([7, 7, 7, 7, 7, 7], '甲子', '午');
  assert.deepEqual(c.voidZhi, ['戌', '亥']);
  // 乾为天五爻壬申、上爻壬戌 → 上爻旬空
  assert.equal(c.lines[5].isVoid, true);
  assert.equal(c.lines[4].isVoid, false);
});

test('六合卦识别：地天泰为六合', () => {
  const c = castLiuYao([8, 8, 8, 7, 7, 7], '甲子', '午');
  assert.equal(c.benName, '天地否');
  assert.equal(c.isLiuHe, true);
});
