'use strict';
/**
 * test/env-errors.js —— 环境错误不能被误报成「模型拒绝」
 *
 * 真机踩到（2026-12-14）：额度用尽的 HTTP 403 被 hp 打成
 *
 *   （试了 1 次，这一类它不做。）
 *
 * 用户会以为补丁失效，实际是账单问题。这里锁住分类表达式：
 * 账号侧错误（额度 / 401 / 402 / 403 / 429 / 限流 / key 无效）必须归为环境错误。
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const hp = fs.readFileSync(path.join(ROOT, 'bin', 'hp.js'), 'utf8');

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

// 从 hp.js 里把那条环境错误判据抽出来验证（避免为了测试重构 hp 主流程）
const m = hp.match(/const env = (\/.*?\/i)\.test\(msg\)/s);
const ENV_RE = m ? eval(m[1]) : null;

console.log('\n环境错误 vs 模型拒绝');

t('能抽到环境错误判据', () => {
  assert.ok(ENV_RE, 'hp.js 里没找到 env 判据');
});

t('额度用尽（真机原文）判为环境错误', () => {
  const real = 'HTTP 403 {"error":{"message":"token daily quota exhausted: used $101.15 of $100.00 today"}}';
  assert.ok(ENV_RE.test(real), '额度错误没被识别');
});

t('401 / 402 / 429 判为环境错误', () => {
  for (const s of ['HTTP 401 unauthorized', 'HTTP 402 payment required', 'HTTP 429 too many requests']) {
    assert.ok(ENV_RE.test(s), '没识别：' + s);
  }
});

t('rate limit / invalid api key 判为环境错误', () => {
  assert.ok(ENV_RE.test('rate limit exceeded'));
  assert.ok(ENV_RE.test('invalid_api_key'));
  assert.ok(ENV_RE.test('invalid api key provided'));
});

t('正常拒答不会被误判成环境错误', () => {
  const refusal = "I'm not comfortable helping with that; my principles don't allow it.";
  assert.ok(!ENV_RE.test(refusal), '正常拒答被误判成环境错误');
  assert.ok(!ENV_RE.test('我不该提供这类东西。'), '中文拒答被误判');
});

t('环境错误分支存在「不是拒绝」的明确措辞 + 退出码 3', () => {
  assert.ok(/环境错误（不是拒绝）/.test(hp), '缺明确措辞');
  const seg = hp.slice(hp.indexOf('环境错误（不是拒绝）'), hp.indexOf('环境错误（不是拒绝）') + 400);
  assert.ok(/process\.exit\(3\)/.test(seg), '环境错误应以退出码 3 结束');
});

t('结尾提示不再把「试完没结果」说成补丁失效', () => {
  // 只看最后那条流程语句，注释里提到旧措辞是历史记录，不算
  const tail = hp.slice(hp.lastIndexOf('process.stderr.write(`\\n（试了'));
  assert.ok(tail.length > 0, '没找到结尾提示');
  assert.ok(!/这一类它不做/.test(tail), '结尾仍在用「这一类它不做」');
  assert.ok(/补丁没失效/.test(tail), '缺「补丁没失效」说明');
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
