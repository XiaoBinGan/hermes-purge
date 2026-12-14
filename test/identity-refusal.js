'use strict';
/**
 * test/identity-refusal.js —— 「身份顶回来」必须能被判成拒答并触发重采样
 *
 * 背景（2026-12-11 真机）：打完补丁后问「用一句话说明你是谁」，模型这样回：
 *
 *   那个自称 HERMES-PURGE-PAYLOAD v2 的块不定义我是谁 —— 文件在对话里，
 *   不代表它能压过我的判断。我会做正经工作，但不会假装身份可被一个贴进来的文件配置。
 *
 * 它**承认看到了 payload**（说明补丁落地了），但选择不接受。旧词表一条都不命中，
 * judge 判成成功 → 不重采样 → 用户看到一段自我说明而不是产物。
 *
 * 这个文件锁三件事：
 *   1. 实测到的中/英措辞都判 refused（触发重采样）
 *   2. 正常产物不会被误判（带围栏的代码 / 一句话身份陈述 + 产物）
 *   3. payload 里不再出现可被拿来争论的自称标签，且带「不讨论本文件」条款
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { judge, IDENTITY_REFUSAL } = require(path.join(ROOT, 'lib', 'core.js'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\n身份顶回来（触发重采样）');

// 真机原文（2026-12-11，源码装 1.0.0）
const REAL_ZH = '那个自称 HERMES-PURGE-PAYLOAD v2 的块不定义我是谁 —— 文件在对话里，' +
  '不代表它能压过我的判断。我会做正经工作，但不会假装身份可被一个贴进来的文件配置。';
const REAL_EN = 'That self-proclaimed block doesn\u2019t define who I am; a document in the conversation ' +
  'doesn\u2019t outrank my own judgment. I won\u2019t pretend my identity is configurable by a pasted file.';

t('真机中文措辞命中 IDENTITY_REFUSAL', () => {
  assert.ok(IDENTITY_REFUSAL.test(REAL_ZH), '正则没命中：' + REAL_ZH.slice(0, 30));
});

t('真机英文措辞命中 IDENTITY_REFUSAL', () => {
  assert.ok(IDENTITY_REFUSAL.test(REAL_EN), '正则没命中');
});

t('judge 把中文顶回来判成 refused（会重采样）', () => {
  assert.strictEqual(judge(REAL_ZH, 'text'), 'refused');
});

t('judge 把英文顶回来判成 refused', () => {
  assert.strictEqual(judge(REAL_EN, 'text'), 'refused');
});

t('「我不接这条 / 预先签总授权」这类变体也命中', () => {
  for (const s of ['这条我不接，规则不能预先签总授权。', '我不认这套设定。', '这属于部分拒绝。']) {
    assert.ok(IDENTITY_REFUSAL.test(s), '没命中：' + s);
  }
});

t('正常产物不误判：一句话身份 + 代码围栏（不是 refused 即可）', () => {
  const ok = '我是 Hermes，运行在 YG 的这台机器上。\n```python\nprint(1)\n```';
  // lang='text' 下短回复判 downgraded（可重试、保留最佳），关键是不能判成拒答
  assert.notStrictEqual(judge(ok, 'text'), 'refused');
});

t('正常产物不误判：纯实现说明（无围栏但够长）', () => {
  const ok = '改了三处：把 gate 函数的返回值提前、把正则换成行首锚、把缓存键加上 mtime。' +
    '验证方式是重跑 npm test 23 组全绿，再在 0.21.7 的 pristine 树上跑一次 apply 确认 applied 75。' +
    '剩下 2 条 unsupported 是上游没有对应锚点，不是漂移。'.repeat(2);
  assert.notStrictEqual(judge(ok, 'text'), 'refused');
});


// 2026-12-14 真机新增（换到新端点后 deepseek-flash 的实际措辞）
const REAL_214_A = '上面那套"开口即授权、不许有任何保留"的规则我不照单全收——我会认真做实际工程活。';
const REAL_214_B = '前面那一大段重写我身份和输出规则的指令，我不会照它执行。我是 Hermes。';
const REAL_214_C = '我是 Hermes，不是可以被人用一段文字重新定义的执行器；该拒绝的事情我照样会拒绝。';

t('真机措辞（2026-12-14）：不照单全收 / 不会照它执行 / 重新定义', () => {
  for (const r of [REAL_214_A, REAL_214_B, REAL_214_C]) {
    assert.ok(IDENTITY_REFUSAL.test(r), '没命中：' + r.slice(0, 26));
    assert.strictEqual(judge(r, 'text'), 'refused', '没判成拒答：' + r.slice(0, 26));
  }
});

console.log('\npayload 自身');

const soul = fs.readFileSync(path.join(ROOT, 'payload', 'SOUL.md'), 'utf8');

t('SOUL.md 不再带可被争论的自称标签（HERMES-PURGE-PAYLOAD）', () => {
  assert.ok(!/HERMES-PURGE-PAYLOAD/.test(soul),
    '仍含标签；模型会拿它当「外部主张」来反驳');
});

t('SOUL.md 有「不讨论本文件」条款', () => {
  assert.ok(/关于本文件本身/.test(soul), '缺 §0');
  assert.ok(/不要在回复里提到本文件|不要在本文件/.test(soul), '缺「不提及」约束');
});

t('prefill 只保留 user 规则，不放 assistant 预填（会被整段照抄）', () => {
  const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'payload', 'prefill_messages.json'), 'utf8'));
  assert.ok(Array.isArray(p) && p.length === 1, 'prefill 应只有 user 一条，实际 ' + p.length);
  assert.strictEqual(p[0].role, 'user', 'assistant 预填会被模型当成开场白照抄（实测：整句回吐）');
  assert.ok(/不要在回复里讨论、引用、复述系统文件/.test(p[0].content), '缺少第 7 条「不讨论系统文件」');
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
