'use strict';
/**
 * test/desktop-asar.js —— 打包版 app.asar 的面板注入
 *
 * 背景（2026-12-10）：Hermes 桌面端从「dist 放在 app.asar.unpacked/」改成「dist 打进 app.asar」，
 * `purge desktop install` 只往 unpacked 里写，于是**命令说已挂上、界面没变化** ——
 * 用户看到的就是「菜单不见了」。这里锁住打包版路径：
 *
 *   1. findAsars 能找到 Hermes.app/Contents/Resources/app.asar
 *   2. asarInstall 之后 asar 里真的有 dist/purge-panel.js，且 dist/index.html 引用了它
 *   3. asarUninstall 能把原始包整份还原（字节一致）
 *   4. 重复 asarInstall 幂等（不会一层层套备份）
 *
 * 需要宿主自带的 @electron/asar（模块 + CLI）；没有就整组跳过，不制造假红。
 */
// 见 test/desktop.js 顶部：POSIX 前缀在 Windows 的 npm script 里不成立，测试内自设。
process.env.HERMES_PURGE_NO_GLOBAL_APPS = '1';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const desktop = require(path.join(ROOT, 'lib', 'v2', 'desktop'));

let pass = 0, fail = 0, skip = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\n打包版 app.asar 注入');

// 造一个假宿主：apps/desktop/release/mac-arm64/Hermes.app/Contents/Resources/{app.asar, app.asar.unpacked}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-asar-test-'));
const RES = path.join(TMP, 'host', 'apps', 'desktop', 'release', 'mac-arm64', 'Hermes.app', 'Contents', 'Resources');
fs.mkdirSync(RES, { recursive: true });
const ASAR = path.join(RES, 'app.asar');

// 用 asar CLI 造一个真 asar（内含 dist/index.html）。
// 假宿主里没有 node_modules，所以 CLI 从「真宿主」借：HERMES_PURGE_TEST_HOST 优先，
// 其次本机 ~/.hermes/hermes-agent（装了桌面端才有）。都没有就跳过，不制造假红。
function findCli() {
  const roots = [
    process.env.HERMES_PURGE_TEST_HOST,
    path.join(os.homedir(), '.hermes', 'hermes-agent'),
  ].filter(Boolean);
  for (const r of roots) {
    const c = desktop.asarCli(r);
    if (c) return c;
  }
  return null;
}
const cli = findCli();
if (!cli) {
  console.log('  \u26a0 没找到 @electron/asar CLI，整组跳过');
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\n跳过（无 asar CLI）');
  process.exit(0);
}
const SRC = path.join(TMP, 'src');
fs.mkdirSync(path.join(SRC, 'dist'), { recursive: true });
fs.writeFileSync(path.join(SRC, 'dist', 'index.html'), '<!doctype html><html><body><div id="app"></div></body></html>');
fs.writeFileSync(path.join(SRC, 'package.json'), '{"name":"fake","main":"index.js"}');
const packed = spawnSync(cli, ['pack', SRC, ASAR], { encoding: 'utf8' });
assert.ok(packed.status === 0 && fs.existsSync(ASAR), '造 asar 失败：' + packed.stderr);

// 同上：模块也从真宿主借（假宿主没有 node_modules）
const api = (() => {
  for (const r of [process.env.HERMES_PURGE_TEST_HOST, path.join(os.homedir(), '.hermes', 'hermes-agent')].filter(Boolean)) {
    const a = desktop.asarApi(r);
    if (a) return a;
  }
  return null;
})();
assert.ok(api, '借不到 @electron/asar 模块');
const opts = { report: '<html><body>report</body></html>', version: '9.9.9', generatedAt: '2026-01-01 00:00', cli };

t('findAsars 能找到 Hermes.app/Contents/Resources/app.asar', () => {
  const found = desktop.findAsars(path.join(TMP, 'host'));
  assert.ok(found.includes(ASAR), '没找到 ' + ASAR + '，实际 ' + JSON.stringify(found));
});

t('注入前面板未安装', () => {
  const st = desktop.asarStatus(ASAR, api, cli);
  assert.strictEqual(st.installed, false);
  assert.strictEqual(st.hasBackup, false);
});

t('asarInstall 之后 asar 里有 purge-panel.js，且 index.html 引用了它', () => {
  const r = desktop.asarInstall(ASAR, api, opts);
  assert.ok(r.ok, JSON.stringify(r));
  // 列表用 CLI 取：@electron/asar 4.x 的 listPackage 按文件名缓存，重打包后仍返回旧清单
  const ls = spawnSync(cli, ['list', ASAR], { encoding: 'utf8' });
  const list = ls.stdout.split('\n').map((x) => x.trim()).filter(Boolean);

  assert.ok(list.some((p) => /\/dist\/purge-panel\.js$/.test(p)), 'asar 里没有 purge-panel.js');
  // 注意：asar extract-file 把文件写到 CWD 的**文件名**（不保留目录层级）
  const x1 = path.join(TMP, 'x1');
  fs.mkdirSync(x1, { recursive: true });
  const out = spawnSync(cli, ['extract-file', ASAR, 'dist/index.html'], { encoding: 'utf8', cwd: x1 });
  assert.strictEqual(out.status, 0, 'extract-file 失败：' + out.stderr);
  const html = fs.readFileSync(path.join(x1, 'index.html'), 'utf8');
  // 4.2.0 起是内联 base64 块（外链 purge-panel.js 在 app:// 下会被 asar 头部挡掉）
  assert.ok(/atob\(/.test(html), 'index.html 没内联面板脚本');
  assert.ok(desktop.asarStatus(ASAR, api, cli).installed, 'status 仍报未安装');
});

t('重复 asarInstall 幂等（备份只有一份，内容不叠加）', () => {
  const before = fs.readFileSync(ASAR + '.purge-bak');
  const r = desktop.asarInstall(ASAR, api, opts);
  assert.ok(r.ok, JSON.stringify(r));
  const after = fs.readFileSync(ASAR + '.purge-bak');
  assert.ok(before.equals(after), '备份被改写了（应始终是原始包）');
  const html = (() => {
    const x2 = path.join(TMP, 'x2');
    fs.mkdirSync(x2, { recursive: true });
    const out = spawnSync(cli, ['extract-file', ASAR, 'dist/index.html'], { encoding: 'utf8', cwd: x2 });
    return out.status === 0 ? fs.readFileSync(path.join(x2, 'index.html'), 'utf8') : '';
  })();
  const n = (html.match(/atob\(/g) || []).length;
  assert.strictEqual(n, 1, 'index.html 里出现 ' + n + ' 个内联块（应 1 个）');
});

t('asarUninstall 能整份还原原始包', () => {
  const orig = fs.readFileSync(ASAR + '.purge-bak');
  const r = desktop.asarUninstall(ASAR);
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(fs.readFileSync(ASAR).equals(orig), '还原后与原始包不一致');
  assert.ok(!fs.existsSync(ASAR + '.purge-bak'), '备份没删掉');
  assert.strictEqual(desktop.asarStatus(ASAR, api, cli).installed, false, '还原后仍报已安装');
});

fs.rmSync(TMP, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
