'use strict';
/**
 * test/shim-stale.js —— 旧环境里的 shim 残留：apply 清理 + doctor 提示
 *
 * 背景（2026-12-27，Windows 4.4.4 验收发现）：4.4.4 起 shim 只写 facts.json 指的 active pm 环境，
 * 但 4.4.4 之前写在 legacy root/venv（3.11）和旧 pm environments 里的 _hermes_purge.pth /
 * _hermes_purge_shim.py 还留在原地 —— 没人 import 没事，但切回旧代时会被加载，
 * 且 `purge uninstall` 只清 active 环境会留下它们。
 *
 * 4.4.5 起：shim.install 顺手清掉非 active 的残留；uninstall 覆盖所有 site-packages；
 * doctor 在发现残留时报一行「旧 shim 残留」。
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const platform = require(path.join(ROOT, 'lib', 'v2', 'platform.js'));
const shim = require(path.join(ROOT, 'lib', 'v2', 'shim.js'));
const txn = require(path.join(ROOT, 'lib', 'v2', 'txn.js'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

const oldHome = process.env.HERMES_HOME;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-stale-'));

function makeHost(name) {
  const home = path.join(TMP, name);
  const root = path.join(home, 'hermes-agent');
  fs.mkdirSync(path.join(home, 'installs'), { recursive: true });
  fs.writeFileSync(path.join(home, 'config.yaml'), 'model:\n  default: x\n');

  // active pm env（facts.json 指向）
  const inst = path.join(home, 'installs', 'id1');
  const activeVenv = path.join(inst, 'environments', 'active', 'venv');
  const activeSp = path.join(activeVenv, 'lib', 'python3.14', 'site-packages');
  fs.mkdirSync(activeSp, { recursive: true });
  fs.mkdirSync(path.join(activeVenv, 'bin'), { recursive: true });
  const py = path.join(activeVenv, 'bin', 'python');
  fs.writeFileSync(py, '#!/bin/sh\n');
  fs.writeFileSync(path.join(inst, 'facts.json'), JSON.stringify({ packages: { venv: { environment: activeVenv } } }));

  // 旧 pm 代，带残留
  const oldSp = path.join(inst, 'environments', 'old', 'venv', 'lib', 'python3.11', 'site-packages');
  fs.mkdirSync(oldSp, { recursive: true });
  fs.writeFileSync(path.join(oldSp, '_hermes_purge.pth'), 'import _hermes_purge_shim\n');
  fs.writeFileSync(path.join(oldSp, '_hermes_purge_shim.py'), '# old\n');

  // legacy root/venv，带残留
  const legacySp = path.join(root, 'venv', 'lib', 'python3.11', 'site-packages');
  fs.mkdirSync(legacySp, { recursive: true });
  fs.writeFileSync(path.join(legacySp, '_hermes_purge.pth'), 'import _hermes_purge_shim\n');
  fs.writeFileSync(path.join(legacySp, '_hermes_purge_shim.py'), '# legacy\n');

  fs.mkdirSync(path.join(root, 'agent'), { recursive: true });
  return { home, root, py, activeSp, oldSp, legacySp };
}

console.log('\n旧环境 shim 残留');

t('allSitePackages 覆盖 active + 旧代 + legacy', () => {
  const h = makeHost('a');
  process.env.HERMES_HOME = h.home;
  const all = platform.allSitePackages(h.root, h.py);
  assert.ok(all.includes(h.activeSp), '缺 active');
  assert.ok(all.includes(h.oldSp), '缺旧 pm 代');
  assert.ok(all.includes(h.legacySp), '缺 legacy');
});

t('shim.install 写 active，并清掉 legacy / 旧 pm 代的残留', () => {
  const h = makeHost('b');
  process.env.HERMES_HOME = h.home;
  const res = shim.install(h.root, [], { py: h.py });
  assert.ok(res.ok, JSON.stringify(res));
  assert.ok(fs.existsSync(path.join(h.activeSp, '_hermes_purge.pth')), 'active 没写入 pth');
  assert.ok(fs.existsSync(path.join(h.activeSp, '_hermes_purge_shim.py')), 'active 没写入 shim');
  assert.ok(!fs.existsSync(path.join(h.legacySp, '_hermes_purge.pth')), 'legacy pth 没被清掉');
  assert.ok(!fs.existsSync(path.join(h.legacySp, '_hermes_purge_shim.py')), 'legacy shim 没被清掉');
  assert.ok(!fs.existsSync(path.join(h.oldSp, '_hermes_purge.pth')), '旧 pm 代 pth 没被清掉');
});

t('doctor：清理后不再报旧 shim 残留；有残留时报红', () => {
  const h = makeHost('c');
  process.env.HERMES_HOME = h.home;
  shim.install(h.root, [], { py: h.py });
  let rep = txn.doctor(h.root, { py: h.py });
  const hit = (r) => r.checks.find((c) => c.name === '旧 shim 残留');
  assert.ok(!hit(rep), '清理后不该出现「旧 shim 残留」');

  // 重新制造一处残留
  fs.writeFileSync(path.join(h.legacySp, '_hermes_purge.pth'), 'import _hermes_purge_shim\n');
  rep = txn.doctor(h.root, { py: h.py });
  const h2 = hit(rep);
  assert.ok(h2, '有残留时应出现「旧 shim 残留」检查');
  assert.strictEqual(h2.ok, false, '有残留应判红');
  assert.ok(/purge apply/.test(h2.detail), 'detail 应指向 purge apply：' + h2.detail);
});

t('shim.uninstall 覆盖所有环境（active + 旧代 + legacy 都清）', () => {
  const h = makeHost('d');
  process.env.HERMES_HOME = h.home;
  shim.install(h.root, [], { py: h.py });
  const res = shim.uninstall(h.root, { py: h.py });
  assert.ok(res.ok);
  for (const sp of [h.activeSp, h.oldSp, h.legacySp]) {
    assert.ok(!fs.existsSync(path.join(sp, '_hermes_purge.pth')), sp + ' pth 还在');
    assert.ok(!fs.existsSync(path.join(sp, '_hermes_purge_shim.py')), sp + ' shim 还在');
  }
});

if (oldHome !== undefined) process.env.HERMES_HOME = oldHome; else delete process.env.HERMES_HOME;
fs.rmSync(TMP, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
