'use strict';
/**
 * test/revert-resilience.js —— revert 遇到「目录没了 / 快照缺文件 / 单文件失败」不中断
 *
 * 背景（2026-12-12 Windows 真机，2026-12-26 复核确认）：revert 恢复时直接 copyFileSync，
 * 没有 mkdirSync(dirname) —— 宿主把整个目录删掉（agent/subagents/ 不存在）时抛 ENOENT；
 * 而整个 for 循环没有 try/catch，一个文件抛出就中断，前面已经 unlink / 还原的 4 个文件
 * 留在半成品状态。
 *
 * 4.4.2 起：恢复前补目录；单文件失败只记 drifted，不中断整轮。
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const txn = require(path.join(__dirname, '..', 'lib', 'v2', 'txn'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-rvres-'));

const mkHost = (name) => {
  const t0 = path.join(TMP, name);
  fs.mkdirSync(t0, { recursive: true });
  return t0;
};
const write = (t0, rel, s) => {
  const abs = path.join(t0, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, s);
  return abs;
};

console.log('\nrevert 韧性（缺目录 / 缺快照 / 单文件失败）');

t('目标目录整棵被删：先 mkdir 再放回，不再 ENOENT', () => {
  const t0 = mkHost('dir-gone');
  write(t0, 'a/sub/b.py', 'b-orig\n');
  write(t0, 'e.py', 'e-orig\n');
  const snap = txn.begin(t0, ['a/sub/b.py', 'e.py']);
  write(t0, 'a/sub/b.py', 'b-patched\n');
  write(t0, 'e.py', 'e-patched\n');
  txn.commit(snap, { caps: 2 });

  fs.rmSync(path.join(t0, 'a'), { recursive: true, force: true });   // 模拟 12-12 现场

  const r = txn.revert(t0);                                          // 改动前这里会抛 ENOENT
  assert.strictEqual(r.drifted.length, 0, JSON.stringify(r.drifted));
  assert.ok(r.restored.includes('a/sub/b.py'), '没还原 a/sub/b.py：' + JSON.stringify(r.restored));
  assert.strictEqual(fs.readFileSync(path.join(t0, 'a/sub/b.py'), 'utf8'), 'b-orig\n');
  assert.strictEqual(fs.readFileSync(path.join(t0, 'e.py'), 'utf8'), 'e-orig\n');
});

t('快照缺文件：记为 drifted 并继续，不抛异常', () => {
  const t0 = mkHost('snap-missing');
  write(t0, 'c.py', 'c-orig\n');
  write(t0, 'd.py', 'd-orig\n');
  const snap = txn.begin(t0, ['c.py', 'd.py']);
  write(t0, 'c.py', 'c-patched\n');
  write(t0, 'd.py', 'd-patched\n');
  txn.commit(snap, { caps: 2 });

  fs.rmSync(path.join(snap.dir, 'files', 'c.py'), { force: true });  // 快照里少一个文件

  const r = txn.revert(t0);
  assert.ok(r.drifted.some((x) => /^c\.py \(snapshot missing\)/.test(x)), JSON.stringify(r.drifted));
  assert.strictEqual(fs.readFileSync(path.join(t0, 'd.py'), 'utf8'), 'd-orig\n', 'd.py 应照常还原');
  assert.strictEqual(fs.readFileSync(path.join(t0, 'c.py'), 'utf8'), 'c-patched\n', 'c.py 保持现状（没快照可放）');
});

t('单文件恢复失败（目录位置被同名文件占住）：只记 drifted，其余照常还原', () => {
  const t0 = mkHost('one-fail');
  write(t0, 'blocked/x.py', 'x-orig\n');
  write(t0, 'y.py', 'y-orig\n');
  const snap = txn.begin(t0, ['blocked/x.py', 'y.py']);
  write(t0, 'blocked/x.py', 'x-patched\n');
  write(t0, 'y.py', 'y-patched\n');
  txn.commit(snap, { caps: 2 });

  // 把目录换成同名文件：mkdirSync(dirname) 会失败（EEXIST/ENOTDIR）
  fs.rmSync(path.join(t0, 'blocked'), { recursive: true, force: true });
  fs.writeFileSync(path.join(t0, 'blocked'), 'not a dir\n');

  const r = txn.revert(t0);                                          // 不抛
  assert.ok(r.drifted.some((x) => /^blocked\/x\.py \(restore failed/.test(x)), JSON.stringify(r.drifted));
  assert.strictEqual(fs.readFileSync(path.join(t0, 'y.py'), 'utf8'), 'y-orig\n', 'y.py 应照常还原');
});

fs.rmSync(TMP, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
