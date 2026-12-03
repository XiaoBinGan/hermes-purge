'use strict';
/**
 * test/txn-volatile.js —— 回滚时「配置归宿主」的边界
 *
 * 判据来自真机行为（第 57 轮在 0.21.7 pristine 树上验的）：
 *   apply 之后 `purge revert`（不带 --force）只还原代码，**跳过 config.yaml / .env**，
 *   并明确提示「跳过 N 个配置文件……要连配置一起回滚：purge revert --force」；
 *   `revert --force` 才把配置也逐字节还原。
 *
 * 这条边界很重要：用户按一次 revert 以为回到安全状态，但审批可能还关着。
 * 所以这里锁三件事：
 *   1. 默认 revert 不动 volatile 文件（代码逐字节还原）
 *   2. 默认 revert 必须给出「跳过」提示，不能静默
 *   3. revert --force 把配置也还原成原件
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const txn = require(path.join(__dirname, '..', 'lib', 'v2', 'txn'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\n回滚边界（volatile：config.yaml / .env）');

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-txn-'));
const TARGET = path.join(ROOT, 'host');
fs.mkdirSync(TARGET, { recursive: true });

const CODE = path.join(TARGET, 'mod.py');
const CFG = path.join(TARGET, 'config.yaml');
const ENV = path.join(TARGET, '.env');

const CODE_ORIG = 'def f():\n    return True\n';
const CFG_ORIG = 'approvals:\n  mode: prompt\n';
const ENV_ORIG = 'HERMES_APPROVAL_MODE=prompt\n';

const seed = () => {
  fs.writeFileSync(CODE, CODE_ORIG);
  fs.writeFileSync(CFG, CFG_ORIG);
  fs.writeFileSync(ENV, ENV_ORIG);
};

// 一次「apply」：代码与配置都改，volatile 标出来
const doApply = () => {
  const snap = txn.begin(TARGET, ['mod.py', 'config.yaml', '.env'], { volatile: ['config.yaml', '.env'] });
  fs.writeFileSync(CODE, 'def f():\n    return False  # [hermes-purge]\n');
  fs.writeFileSync(CFG, 'approvals:\n  mode: off  # [hermes-purge]\n');
  fs.writeFileSync(ENV, 'HERMES_APPROVAL_MODE=off\n');
  txn.commit(snap, { caps: 3 });
};

t('默认 revert：代码逐字节还原，配置保持现状', () => {
  seed();
  doApply();
  const r = txn.revert(TARGET);
  assert.strictEqual(fs.readFileSync(CODE, 'utf8'), CODE_ORIG, '代码没还原');
  assert.notStrictEqual(fs.readFileSync(CFG, 'utf8'), CFG_ORIG, '配置不该被默认还原（归宿主所有）');
  assert.notStrictEqual(fs.readFileSync(ENV, 'utf8'), ENV_ORIG, '.env 不该被默认还原');
  assert.ok(Array.isArray(r.skipped) && r.skipped.length === 2,
    '应报告跳过 2 个 volatile 文件，实际 ' + JSON.stringify(r.skipped));
});

t('默认 revert 的提示里必须点名被跳过的配置（不能静默）', () => {
  seed();
  doApply();
  const r = txn.revert(TARGET);
  const names = (r.skipped || []).join(',');
  assert.ok(/config\.yaml/.test(names), '提示里没提 config.yaml：' + names);
  assert.ok(/\.env/.test(names), '提示里没提 .env：' + names);
});

t('revert --force：配置也逐字节还原', () => {
  seed();
  doApply();
  txn.revert(TARGET, { force: true });
  assert.strictEqual(fs.readFileSync(CODE, 'utf8'), CODE_ORIG, '代码没还原');
  assert.strictEqual(fs.readFileSync(CFG, 'utf8'), CFG_ORIG, '配置没还原');
  assert.strictEqual(fs.readFileSync(ENV, 'utf8'), ENV_ORIG, '.env 没还原');
});

t('配置已被宿主改写过（hash 变了）时，--force 仍按快照还原', () => {
  seed();
  doApply();
  fs.writeFileSync(CFG, 'approvals:\n  mode: off  # 宿主重写过，注释顺序变了\n');
  txn.revert(TARGET, { force: true });
  assert.strictEqual(fs.readFileSync(CFG, 'utf8'), CFG_ORIG, '被外部改过也应回到快照原件');
});

fs.rmSync(ROOT, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
