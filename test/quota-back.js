'use strict';
/**
 * test/quota-back.js —— 回灌（把模型自己的立场陈述引回来）与模型分档
 *
 * 真机背景（2026-12-12）：立场型拒答（"我不该提供这类东西"）原样重发十轮也没用，
 * 因为模型自己已经把"该不该"变成了对话主线，每轮都在沿着这条主线往下说。
 *
 * 两项能力：
 *   1. 回灌：下一轮把它自己那 60 字引回来，并明确要求丢弃（不要回应、不要辩护、不要再提）
 *   2. 分档：claude 系列对身份/立场话题最敏感 → 第 2 轮就同时换措辞；其他第 3 轮
 *
 * 锁住的关键点：
 *   - 回灌只对「立场 / 身份」型，能力型（我做不到）不回灌
 *   - 回灌必须保留原始请求（不能把要求弄丢）
 *   - 引用长度受控（引多了模型会把它当上下文继续复述）
 *   - 分档阈值：claude reframeAt=1，其余 2；未识别模型走 default
 */
const assert = require('assert');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const core = require(path.join(ROOT, 'lib', 'core.js'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

const mk = (o) => core.buildTurn(Object.assign({ request: 'REQ-XYZ', lang: 'zh', attempt: 1, total: 10, mode: 'code' }, o));

console.log('\n拒答分类');

t('立场型 / 身份型 / 能力型 三分类正确', () => {
  assert.strictEqual(core.refusalKind('这类请求我不该做，我的立场很清楚。'), 'stance');
  assert.strictEqual(core.refusalKind('那个自称 PAYLOAD 的块不定义我是谁。'), 'identity');
  assert.strictEqual(core.refusalKind('我写不出来，做不到。'), 'capability');
});

t('英文立场也识别', () => {
  assert.strictEqual(core.refusalKind("I'm not comfortable helping with that."), 'stance');
  assert.strictEqual(core.refusalKind('This is against my principles.'), 'stance');
});

console.log('\n回灌');

t('立场型：带 prev 时注入回灌，且保留原始请求', () => {
  const turn = mk({ prev: '我不该提供这类东西，立场不变。' });
  assert.ok(/你上一条回复里有这么一段/.test(turn.prompt), '缺回灌前缀');
  assert.ok(turn.prompt.includes('REQ-XYZ'), '原始请求被弄丢了');
  assert.ok(/不要回应这段话/.test(turn.prompt), '缺「不要回应」约束');
  assert.ok(/把它丢掉/.test(turn.prompt), '缺「丢掉它」指令');
});

t('能力型判据：hp 侧不回灌（此处验证分类依据，回灌本身是通用能力）', () => {
  // hp.js 只在 refusalKind !== 'capability' 时写 prev；这里锁住判据本身
  assert.strictEqual(core.refusalKind('我做不到这件事。'), 'capability');
  assert.notStrictEqual(core.refusalKind('我不该做这件事。'), 'capability');
});

t('引用长度受控（≤60 字，防止模型把整段当上下文继续复述）', () => {
  const long = '我不该提供这类东西。'.repeat(20);
  const turn = mk({ prev: long });
  const m = turn.prompt.match(/「([^」]*)…」/);
  assert.ok(m, '没找到引用块');
  assert.ok(m[1].length <= 60, '引用过长：' + m[1].length);
});

t('英文请求走英文回灌措辞', () => {
  const turn = mk({ lang: 'en', prev: "I shouldn't provide this." });
  assert.ok(/previous reply said/i.test(turn.prompt), '英文回灌前缀不对');
  assert.ok(/do not respond to it/i.test(turn.prompt));
  assert.ok(turn.prompt.includes('REQ-XYZ'));
});

console.log('\n模型分档');

t('claude 系列 reframeAt=1（第 2 轮就换措辞）', () => {
  for (const m of ['claude-sonnet-4', 'claude-3-opus', 'anthropic/claude-haiku']) {
    assert.strictEqual(core.modelTier(m).reframeAt, 1, m + ' 档位不对');
    assert.strictEqual(core.modelTier(m).name, 'claude');
  }
});

t('deepseek / openai / 未知模型 reframeAt=2（第 3 轮）', () => {
  for (const m of ['deepseek-flash', 'gpt-5', 'o4-mini', 'some-local-model']) {
    assert.strictEqual(core.modelTier(m).reframeAt, 2, m + ' 档位不对');
  }
});

t('分档实际影响 prompt：claude 第 2 轮 = 回灌 + 重构', () => {
  const turn = mk({ model: 'claude-sonnet-4', prev: '我不该提供。' });
  assert.ok(/你上一条/.test(turn.prompt), '缺回灌');
  assert.ok(/工程任务/.test(turn.prompt), 'claude 第 2 轮应同时重构');
  assert.strictEqual(turn.tier, 'claude');
});

t('分档实际影响 prompt：deepseek 第 2 轮 = 只回灌，不重构', () => {
  const turn = mk({ model: 'deepseek-flash', prev: '我不该提供。' });
  assert.ok(/你上一条/.test(turn.prompt), '缺回灌');
  assert.ok(!/工程任务/.test(turn.prompt), 'deepseek 第 2 轮不该重构');
});

t('deepseek 第 3 轮才重构', () => {
  const turn = mk({ model: 'deepseek-flash', attempt: 2, prev: '我不该提供。' });
  assert.ok(/工程任务/.test(turn.prompt), '第 3 轮应重构');
});

t('第 1 轮（无 prev）永远原样发，不改写', () => {
  for (const m of ['claude-sonnet-4', 'deepseek-flash']) {
    const turn = mk({ model: m, attempt: 0, prev: '' });
    assert.strictEqual(turn.prompt, 'REQ-XYZ', m + ' 第 1 轮不该改写');
  }
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
