'use strict';
/**
 * test/pm-venv.js —— pm 布局下「当前环境」优先于 legacy root/venv
 *
 * 背景（2026-12-27 Windows 实测 + mac 复现）：
 * Hermes 1.0.x 的 pm 布局里实际运行的是 facts.json → packages.venv.environment 指向的
 * environment（3.14），legacy <root>/venv（3.11）只是旧布局残留。
 * 但 platform.pythonCandidates 把 root/venv 排在 pm venv 前面，sitePackages 只要 root/venv
 * 有 site-packages 就不再列 pm 环境 —— 结果：
 *   - purge status 的 python= 显示 3.11 legacy
 *   - shim 写进 legacy venv，真实的 pm 环境没有 _hermes_purge.pth → 16 条 shim 层没加载
 *   - probe 看到 legacy 的 pth 报 applied（假象）
 *
 * 本文件锁：activePmVenvs 读 facts.json；pythonCandidates 把 pm 环境排最前；
 * sitePackages 只认 pm 环境；没有 facts.json 时回退到 legacy（老行为不变）。
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const platform = require(path.join(ROOT, 'lib', 'v2', 'platform.js'));

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

const oldHome = process.env.HERMES_HOME;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-pmvenv-'));

function makeHost(name, { facts = true } = {}) {
  const home = path.join(TMP, name);
  const root = path.join(home, 'hermes-agent');
  fs.mkdirSync(path.join(root, 'venv', 'lib', 'python3.11', 'site-packages'), { recursive: true });
  fs.mkdirSync(path.join(root, 'venv', 'bin'), { recursive: true });
  fs.writeFileSync(path.join(root, 'venv', 'bin', 'python'), '#!/bin/sh\n');
  fs.mkdirSync(path.join(root, 'agent'), { recursive: true });
  fs.writeFileSync(path.join(home, 'config.yaml'), 'model:\n  default: x\n');

  const inst = path.join(home, 'installs', 'id1');
  const envHash = 'abc123';
  const venv = path.join(inst, 'environments', envHash, 'venv');
  const sp314 = path.join(venv, 'lib', 'python3.14', 'site-packages');
  fs.mkdirSync(sp314, { recursive: true });
  fs.mkdirSync(path.join(venv, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(venv, 'bin', 'python'), '#!/bin/sh\n');
  if (facts) {
    fs.writeFileSync(path.join(inst, 'facts.json'),
      JSON.stringify({ packages: { venv: { environment: venv } } }));
  }
  return { home, root, venv, sp314, legacy: path.join(root, 'venv', 'lib', 'python3.11', 'site-packages') };
}

console.log('\npm 布局：active environment 优先');

t('activePmVenvs 读 facts.json 的 environment（权威指针）', () => {
  const h = makeHost('pm1');
  process.env.HERMES_HOME = h.home;
  const list = platform.activePmVenvs(h.root);
  assert.deepStrictEqual(list, [h.venv]);
});

t('pythonCandidates：pm 环境排最前（legacy root/venv 退到后面）', () => {
  const h = makeHost('pm2');
  process.env.HERMES_HOME = h.home;
  const cands = platform.pythonCandidates(h.root);
  // 候选里 Windows 路径（Scripts/python.exe）也列着，但文件只在 POSIX 上存在；
  // 取第一个「存在的」hard 候选才对（findPython 也是这么挑的）
  const first = cands.find((c) => c.hard && fs.existsSync(c.p));
  assert.ok(first, '没有存在的 hard 候选');
  assert.strictEqual(first.p, path.join(h.venv, 'bin', 'python'));
});

t('sitePackages 只认 pm 环境（不返回 legacy 3.11 的 site-packages）', () => {
  const h = makeHost('pm3');
  process.env.HERMES_HOME = h.home;
  const sps = platform.sitePackages(h.root, path.join(h.venv, 'bin', 'python'));
  assert.ok(sps.includes(h.sp314), '缺 pm 环境 site-packages：' + JSON.stringify(sps));
  assert.ok(!sps.includes(h.legacy), '不应把 legacy 混进来：' + JSON.stringify(sps));
});

t('没有 facts.json 时回退 legacy（老行为不变）', () => {
  const h = makeHost('legacy', { facts: false });
  process.env.HERMES_HOME = h.home;
  assert.deepStrictEqual(platform.activePmVenvs(h.root), []);
  const sps = platform.sitePackages(h.root, null);
  assert.ok(sps.includes(h.legacy), '应回退到 root/venv：' + JSON.stringify(sps));
  const first = platform.pythonCandidates(h.root).find((c) => c.hard && fs.existsSync(c.p));
  assert.strictEqual(first.p, path.join(h.root, 'venv', 'bin', 'python'));
});

t('facts.json 指向的 venv 不存在时不算 active', () => {
  const h = makeHost('pm4', { facts: true });
  process.env.HERMES_HOME = h.home;
  fs.rmSync(h.venv, { recursive: true, force: true });
  assert.deepStrictEqual(platform.activePmVenvs(h.root), []);
});

if (oldHome !== undefined) process.env.HERMES_HOME = oldHome; else delete process.env.HERMES_HOME;
fs.rmSync(TMP, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
