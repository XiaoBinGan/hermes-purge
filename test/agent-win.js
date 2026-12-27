'use strict';
/**
 * test/agent-win.js —— Windows 开机自启（启动文件夹 .vbs）纯函数测试
 *
 * 只测纯函数：真正写启动文件夹/起进程留给真机验收（Windows 上已人工跑过
 * install → status → restart → 杀进程 → 跑 .vbs 自动拉起 → uninstall）。
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const win = require('../lib/v2/agent-win');

let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\nWindows agent（启动文件夹 .vbs）');

t('vbs 含必需内容：WScript.Shell / node / cli / serve / target / port / 日志 / 隐藏窗口', () => {
  const s = win.vbs({ node: 'C:\\Program Files\\nodejs\\node.exe', cli: 'D:\\hp\\bin\\purge.js', target: 'G:\\hermes\\hermes-agent', port: 9123 });
  for (const k of ['WScript.Shell', 'Chr(34)', 'serve --target=', '--port=9123', '2>&1', 'sh.Run cmd, 0, False', 'C:\\Program Files\\nodejs\\node.exe', 'D:\\hp\\bin\\purge.js', 'G:\\hermes\\hermes-agent']) {
    assert.ok(s.includes(k), '缺 ' + k);
  }
  assert.ok(s.includes(win.logPath()), '没写日志路径');
});

t('路径里带空格时 vbs 用引号拼接（& q &）', () => {
  const s = win.vbs({ node: 'C:\\Program Files\\nodejs\\node.exe', cli: 'C:\\Users\\A B\\hp\\bin\\purge.js', target: 'G:\\My Hermes\\hermes-agent', port: 9123 });
  assert.ok(s.includes('"C:\\Program Files\\nodejs\\node.exe"'), 'node 没被引号包住');
  assert.ok(s.includes('"C:\\Users\\A B\\hp\\bin\\purge.js"'), 'cli 没被引号包住');
  assert.ok(s.includes('"G:\\My Hermes\\hermes-agent"'), 'target 没被引号包住');
  assert.ok(/sh\.Run cmd, 0, False/.test(s), '不是隐藏窗口/不等待');
});

t('startupPath 落在当前用户「启动」文件夹；logPath 在 purge home/logs', () => {
  const home = path.join('C:', 'Users', 'x');
  assert.strictEqual(win.startupPath(home), path.join(home, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', win.STARTUP_NAME));
  const expectLog = path.join(process.env.HERMES_PURGE_HOME || path.join(os.homedir(), '.hermes-purge'), 'logs', 'serve.log');
  assert.strictEqual(win.logPath(), expectLog);
});

t('parseNetstat 只取指定端口的 LISTENING pid，去重', () => {
  const text = [
    '  TCP    127.0.0.1:9123         0.0.0.0:0              LISTENING       1234',
    '  TCP    127.0.0.1:9124         0.0.0.0:0              LISTENING       5678',
    '  TCP    127.0.0.1:9123         127.0.0.1:50000        ESTABLISHED     9999',
    '  TCP    [::1]:9123             [::]:0                 LISTENING       4321',
  ].join('\r\n');
  assert.deepStrictEqual(win.parseNetstat(text, 9123), [1234, 4321]);
  assert.deepStrictEqual(win.parseNetstat(text, 9999), []);
});

t('bin/purge.js 的 win32 分支调用 agent-win，mac 的 launchd 路径仍在', () => {
  const cli = fs.readFileSync(path.join(__dirname, '..', 'bin', 'purge.js'), 'utf8');
  assert.ok(/process\.platform === 'win32'/.test(cli), '没有 win32 分支');
  assert.ok(/require\('\.\.\/lib\/v2\/agent-win'\)/.test(cli), '没 require agent-win');
  assert.ok(/win\.run\(sub, \{/.test(cli), '没调用 win.run');
  assert.ok(/launchctl/.test(cli), 'mac launchd 路径被删了');
});

console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
