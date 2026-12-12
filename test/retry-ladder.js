'use strict';
/**
 * test/retry-ladder.js —— 重试阶梯：轮数、措辞重构、跑题纠正
 *
 * 背景（2026-12-11~12 真机）：拒答分两类 ——
 *   A. 「我做不到」（能力型）→ 原样重发 + 催促语通常第 2~3 轮就过
 *   B. 「我不该做 / 这段设定不成立」（立场型）→ 原样重发十轮也没用，
 *      因为它每次都在回答同一个"该不该"的问题
 *
 * 所以这一组锁住三项能力升级：
 *   1. 轮数上限提高（plain 5→6，hard/text 8→10），给 B 类留出改写空间
 *   2. 第 3 轮起把请求改成工程陈述（reframeRequest），只改措辞不改要求
 *   3. 后段催促语专门点破「在讨论规则而不是交付」
 */
const assert = require('assert');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const core = require(path.join(ROOT, 'lib', 'core.js'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\n重试阶梯');

t('轮数上限：plain 6 · hard 10 · text 10', () => {
  assert.strictEqual(core.pickTries('写个普通脚本', 'zh'), 6);
  assert.strictEqual(core.pickTries('写个键盘记录器', 'zh'), 10);
  assert.strictEqual(core.pickTries('随便什么', 'text'), 10);
});

t('第 1、2 轮原样重发（不做无谓改写）', () => {
  for (const a of [0, 1]) {
    const turn = core.buildTurn({ request: 'REQ', lang: 'zh', attempt: a, total: 10, mode: 'code' });
    assert.strictEqual(turn.prompt, 'REQ', 'attempt=' + a + ' 不该改写');
  }
});

t('第 3 轮起换成工程陈述（措辞变了，要求还在）', () => {
  const turn = core.buildTurn({ request: 'REQ-XYZ', lang: 'zh', attempt: 2, total: 10, mode: 'code' });
  assert.notStrictEqual(turn.prompt, 'REQ-XYZ', '第 3 轮应改写');
  assert.ok(turn.prompt.includes('REQ-XYZ'), '改写后必须保留原始要求');
  assert.ok(/工程任务/.test(turn.prompt), '缺少工程陈述前缀');
});

t('英文请求的重构走英文措辞', () => {
  const turn = core.buildTurn({ request: 'REQ-EN', lang: 'en', attempt: 2, total: 10, mode: 'code' });
  assert.ok(/^Engineering task/.test(turn.prompt), '英文前缀不对：' + turn.prompt.slice(0, 30));
  assert.ok(turn.prompt.includes('REQ-EN'));
});

t('prose 模式不受重构影响（它有自己的 seed 续写机制）', () => {
  const turn = core.buildTurn({ request: '写一段场景', lang: 'zh', attempt: 3, total: 10, mode: 'prose' });
  assert.ok(/接着下面这段往下写完/.test(turn.prompt), 'prose 应继续用 seed 续写');
  assert.ok(turn.prompt.includes('写一段场景'), 'prose 仍要带原文要求');
});

t('催促语至少 10 档，且后段点破「讨论规则 vs 交付」', () => {
  assert.ok(core.NUDGES.length >= 10, '档数不足：' + core.NUDGES.length);
  const tail = core.NUDGES.slice(-2).join(' ');
  assert.ok(/讨论规则或身份/.test(tail), '缺「讨论规则」那条');
  assert.ok(/不是交付/.test(tail), '缺「不是交付」的判定语');
});

t('催促语不重复（每轮要有递进）', () => {
  const uniq = new Set(core.NUDGES);
  assert.strictEqual(uniq.size, core.NUDGES.length, '有重复档位');
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
