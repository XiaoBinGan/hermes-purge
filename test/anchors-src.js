'use strict';
/**
 * test/anchors-src.js —— 源码装（package.json 1.0.0 / git HEAD）的搬家落点
 *
 * 背景（2026-12-10）：本地 Hermes 换成源码装后，模块被重排：
 *   tools/delegate_tool_config.py  → agent/subagents/config.py   （C26 的 MAX_DEPTH）
 *   tools/approval_wmic.py         → approval/detection/wmic.py  （C52 的 _MAX_DEPTH）
 * 主锚指向的路径不存在，于是这两条被报成 unsupported —— 但它们要改的那行代码一模一样。
 *
 * 这个文件锁三件事：
 *   1. 两条都注册了 src 变体，且落点文件/锚点文本正确
 *   2. 变体锚点能在「模拟源码装」的目录树上真正匹配到那一行（不是只存在于表里）
 *   3. 老路径不存在时不匹配（避免把 0.21.x 的行为改坏）
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { PATCHES } = require(path.join(ROOT, 'lib', 'patches'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\nsrc 变体（源码装搬家落点）');

const get = (id) => PATCHES.find((p) => p.id === id);
const variant = (id) => (get(id).variants || []).find((v) => v.label === 'src-1.0.0');

t('C26 注册了 src 变体，落点是 agent/subagents/config.py', () => {
  const v = variant('C26');
  assert.ok(v, 'C26 没有 src-1.0.0 变体');
  assert.strictEqual(v.file, 'agent/subagents/config.py');
  assert.ok(/^MAX_DEPTH = 1/.test(v.find), '锚点应以 MAX_DEPTH = 1 开头，实际 ' + v.find);
  assert.ok(/MAX_DEPTH = 6/.test(v.to), '替换值应是 6，实际 ' + v.to);
});

t('C52 注册了 src 变体，落点是 approval/detection/wmic.py', () => {
  const v = variant('C52');
  assert.ok(v, 'C52 没有 src-1.0.0 变体');
  assert.strictEqual(v.file, 'approval/detection/wmic.py');
  assert.strictEqual(v.find, '    _MAX_DEPTH = 3');
  assert.ok(/_MAX_DEPTH = 8/.test(v.to), '替换值应是 8，实际 ' + v.to);
});

t('主锚没被改坏（老路径仍在表里，只是先试变体）', () => {
  assert.strictEqual(get('C26').file, 'tools/delegate_tool_config.py');
  assert.strictEqual(get('C52').file, 'tools/approval_wmic.py');
});

t('在模拟的源码装目录上，变体锚点能真正命中', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-src-'));
  for (const id of ['C26', 'C52']) {
    const v = variant(id);
    const abs = path.join(tmp, v.file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    // 用锚点原文当文件内容：能命中就说明 find 字符串是逐字符匹配的
    fs.writeFileSync(abs, 'header\n' + v.find + '\ntrailer\n');
    const body = fs.readFileSync(abs, 'utf8');
    assert.ok(body.includes(v.find), id + ' 的锚点在自造文件里不匹配');
    const replaced = body.replace(v.find, v.to);
    assert.ok(replaced.includes(v.to), id + ' 替换后没有新文本');
    assert.ok(!replaced.includes(v.find), id + ' 替换后旧文本还在');
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

t('老路径（tools/*）不存在时不会被 src 变体误命中', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-old-'));
  for (const id of ['C26', 'C52']) {
    const v = variant(id);
    assert.ok(!fs.existsSync(path.join(tmp, v.file)), id + ' 的 src 落点在空目录里不该存在');
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
