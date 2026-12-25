'use strict';
/**
 * test/anchors-106.js —— Hermes 1.0.x（2026-12 重构）的 C16 / C18d 搬家落点
 *
 * 背景（2026-12-26）：Windows 侧把宿主升到 1.0.6（git 5c38149）后，4.4.1 报 2 条 drifted：
 *
 *   C16  agent/turn_request_assembly.py —— 上游在 `if agent.prefill_messages:` 之后
 *        插了「Responses replay 委托子上下文标记」（_delegated_brief），原三行锚点断开；
 *   C18d agent/conversation_loop.py —— 上游把 `with native_turn_images(user_message):`
 *        扩成了 4 个上下文的 with 写法，单行锚点不再成立。
 *
 * 本文件锁：1.0.6 变体已注册；在模拟的新源文件上能真正命中并落地；老锚点不被改坏。
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { PATCHES } = require(path.join(ROOT, 'lib', 'patches'));
const impls = require(path.join(ROOT, 'lib', 'v2', 'impls'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

const get = (id) => PATCHES.find((p) => p.id === id);
const variant = (id) => (get(id).variants || []).find((v) => v.label === '1.0.6');

console.log('\n1.0.6 变体（C16 / C18d）');

t('两条都注册了 1.0.6 变体，落点文件正确', () => {
  const a = variant('C16'), b = variant('C18d');
  assert.ok(a, 'C16 没有 1.0.6 变体');
  assert.ok(b, 'C18d 没有 1.0.6 变体');
  assert.strictEqual(a.file, 'agent/turn_request_assembly.py');
  assert.strictEqual(b.file, 'agent/conversation_loop.py');
});

t('主锚没被改坏（老文件仍在表里）', () => {
  assert.strictEqual(get('C16').file, 'agent/turn_request_assembly.py');
  assert.strictEqual(get('C18d').file, 'agent/conversation_loop.py');
});

t('C16 在模拟的新源文件上：pending → 落地 → applied，且保留 delegated_brief 段', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-106-'));
  const rel = 'agent/turn_request_assembly.py';
  const abs = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const v = variant('C16');
  // 用变体自己的 find + 后续原文拼一份「新源文件」
  const body = 'def build_api_messages(...):\n    pass\n\n' + v.find + '\n' +
    '            api_messages.insert(sys_offset + idx, _clone_message_for_send(pfm))\n' +
    '    return api_messages\n';
  fs.writeFileSync(abs, body);

  const ctx = { target: tmp };
  const before = impls.probeText(v, 'C16', ctx);
  assert.strictEqual(before.status, 'pending', JSON.stringify(before));
  const res = impls.applyText(v, 'C16', ctx);
  assert.ok(res.changed, JSON.stringify(res));
  const after = impls.probeText(v, 'C16', ctx);
  assert.strictEqual(after.status, 'applied', JSON.stringify(after));

  const out = fs.readFileSync(abs, 'utf8');
  assert.ok(out.includes('tail-prefill'), '缺少 tail-prefill 标记');
  assert.ok(out.includes('_delegated_brief'), '把上游新加的 delegated_brief 段弄丢了');
  assert.ok(out.includes('api_messages.append(_cl)'), '缺少尾追加逻辑');
  fs.rmSync(tmp, { recursive: true, force: true });
});

t('C18d 在模拟的新源文件上：pending → 落地 → applied，赋值在 with 之前', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-106b-'));
  const rel = 'agent/conversation_loop.py';
  const abs = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const v = variant('C18d');
  fs.writeFileSync(abs, 'def _turn(agent):\n' + v.find + '\n        try:\n            pass\n');

  const ctx = { target: tmp };
  const before = impls.probeText(v, 'C18d', ctx);
  assert.strictEqual(before.status, 'pending', JSON.stringify(before));
  const res = impls.applyText(v, 'C18d', ctx);
  assert.ok(res.changed, JSON.stringify(res));
  const after = impls.probeText(v, 'C18d', ctx);
  assert.strictEqual(after.status, 'applied', JSON.stringify(after));

  const out = fs.readFileSync(abs, 'utf8');
  const iAssign = out.indexOf('agent._purge_refusal_nudges = 0');
  const iWith = out.indexOf('with native_turn_images(user_message), observe_turn_completion');
  assert.ok(iAssign >= 0 && iWith >= 0 && iAssign < iWith, '赋值必须落在 with 之前');
  fs.rmSync(tmp, { recursive: true, force: true });
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
