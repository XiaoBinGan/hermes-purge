'use strict';
/**
 * lib/v2/desktop.js —— 把状态面板挂进 Hermes 桌面端（Electron）的侧边栏
 *
 * 为什么这么做：Hermes 桌面端是打包好的 React SPA（app.asar.unpacked/dist），
 * 没有 UI 扩展点，插件系统也只能注册工具/命令。要做到「和原生一样、排在大定时任务
 * 后面」，只有两条路：
 *   a) 改源码重新构建 —— 本机缺 @rolldown/plugin-babel，构建不通；且每次升级要重做
 *   b) 往 index.html 里加一行 <script>，用 DOM 注入把入口插进侧边栏（本文件的方案）
 * 选 b：只动一个文件的一行 + 自带两个文件，卸载 = 还原 + 删文件，升级后重跑 install 即可。
 *
 * 边界（如实写）：
 *   - 是 DOM 注入，不是编译进 bundle：命令面板/键盘导航里不会出现这个入口
 *   - Hermes 升级会替换 dist，需要重跑 `purge desktop install`
 *   - 面板内容是一份内联快照（srcdoc），不会自己刷新；`purge desktop sync` 重新生成
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const PANEL_FILE = 'purge-panel.js';
const BAK_SUFFIX = '.purge-bak';
/**
 * 面板注入方式：**内联**，不是外链 <script src>。
 *
 * 原因（2026-12-11 真机定位）：renderer 走 Electron 的 app:// 协议，路径解析是查
 * app.asar 的**头部清单**，不是文件系统。往 app.asar.unpacked/dist/ 里新加一个
 * purge-panel.js，头部里没有这条 → 请求 404 → 脚本根本不执行 → 菜单不出现，
 * 而页面本身正常（index.html 在头部里）。
 *
 * 所以把脚本内联进 index.html：index.html 本身在头部里，改动它只是内容变化
 * （真机验证过：integrity 不匹配不会让页面加载失败）。
 */
function inlineScript(src) {
  // 用 base64 + eval 内联，而不是把 JS 直接塞进 <script> 里。
  //
  // 直接内联踩过两个坑（都是真机上「页面正常、菜单不出现」）：
  //   1. 源码里的 </script、<!-- 序列会被 HTML 解析器当成结构标记，提前结束脚本
  //   2. String.replace 的字符串替换会把 $& / $` / $' 当特殊模式展开，
  //      注入内容被替换成页面片段 —— 表现是 SyntaxError: Unexpected string
  // base64 只有 [A-Za-z0-9+/=]，两种坑都碰不到；UTF-8 用 TextDecoder 还原。
  const b64 = Buffer.from(String(src), 'utf8').toString('base64');
  return '<script>(function(){var b=atob("' + b64 + '");' +
    'var a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);' +
    'var code=new TextDecoder("utf-8").decode(a);(0,eval)(code);})();</script>';
}

// 兼容旧签名（外部调用方可能还在用）
function scriptTag(fingerprint) {
  return '<script defer src="./purge-panel.js?v=' + fingerprint + '"></script>';
}

/** 找出所有可能的 renderer dist（打包版优先，其次开发构建） */
function findDists(target) {
  const out = [];
  const push = (dir) => {
    const idx = path.join(dir, 'index.html');
    if (fs.existsSync(idx) && !out.includes(dir)) out.push(dir);
  };
  const rel = path.join(target, 'apps', 'desktop');
  push(path.join(rel, 'dist')); // 开发构建

  const relDir = path.join(rel, 'release');
  if (fs.existsSync(relDir)) {
    for (const name of fs.readdirSync(relDir)) {
      const base = path.join(relDir, name);
      push(path.join(base, 'Hermes.app', 'Contents', 'Resources', 'app.asar.unpacked', 'dist')); // mac
      push(path.join(base, 'resources', 'app.asar.unpacked', 'dist'));                            // win/linux
      push(path.join(base, 'resources', 'app', 'dist'));
    }
  }

  // 安装版桌面端（Electron 装到 Programs / Applications，dist 不在代码根下）：
  // 真实反馈「apply 全绿但菜单没出来」就是这种 —— 代码根是 pm 的 hermes-agent，
  // 桌面端却是单独装的 Electron 应用，findDists 原来只看 <target>/apps/desktop。
  // 只认名字里带 hermes 的目录：别的 Electron 应用也有 resources/app.asar.unpacked/dist，
  // 往里写面板等于污染别人的安装。
  // 测试里要能关掉：这台机器上真的装了 Hermes.app，全局扫描会把
  // /Users/<you>/Applications/Hermes.app 也算进来，让「假宿主只找到 2 个 dist」
  // 这类断言随环境漂移。HERMES_PURGE_NO_GLOBAL_APPS=1 时只扫 target 自己。
  const NO_GLOBAL = process.env.HERMES_PURGE_NO_GLOBAL_APPS === '1';
  const bases = NO_GLOBAL ? [] : [
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'hermes'),
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    '/Applications',
    path.join(os.homedir(), 'Applications'),
    path.join(os.homedir(), '.local', 'share'),
  ].filter(Boolean);
  for (const base of bases) {
    let names = [];
    try {
      names = fs.readdirSync(base, { withFileTypes: true })
        .filter((e) => e.isDirectory() && /hermes/i.test(e.name)).map((e) => e.name);
    } catch (e) { names = []; }
    for (const n of names) {
      const app = path.join(base, n);
      push(path.join(app, 'Contents', 'Resources', 'app.asar.unpacked', 'dist')); // mac 安装版
      push(path.join(app, 'resources', 'app.asar.unpacked', 'dist'));            // win/linux 安装版
      push(path.join(app, 'resources', 'app', 'dist'));
    }
  }
  return out;
}

/**
 * 生成注入脚本：在侧边栏最后一个导航项（源码顺序是 skills→messaging→artifacts→cron）
 * 后面插一个入口，点开是一个覆盖层，里面用 srcdoc 渲染状态报告。
 */
function panelSource(reportHtml, meta) {
  const payload = JSON.stringify({
    report: reportHtml,
    version: (meta && meta.version) || '',
    generatedAt: (meta && meta.generatedAt) || '',
    // 本地控制服务（purge serve）：面板上的「启用/停用/体检/刷新」靠它执行
    control: { port: (meta && meta.controlPort) || 9123, token: (meta && meta.controlToken) || '' },
  });
  return `/* hermes-purge 桌面面板（由 purge desktop install 生成，别手改） */
(function () {
  if (window.__HERMES_PURGE_PANEL__) return;
  window.__HERMES_PURGE_PANEL__ = true;
  var DATA = ${payload};
  var MARK = 'data-purge-nav';
  var NL = String.fromCharCode(10);
  // 飞镖：镖身 + 镖尖 + 尾翼
  var ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 14l3.2-3.2"/><path d="M5.2 10.8L12 4"/><path d="M12 4l2.2.6-.6 2.2z"/><path d="M8.4 3.2L10 1.6l1.4 1.4-1.6 1.6"/><path d="M3.2 8.4L1.6 10l1.4 1.4 1.6-1.6"/></svg>';

  // 侧边栏导航是 shadcn 的 SidebarMenu：<ul class="… gap-px"><li><button>…
  // 关键：**不读布局**（不调 getBoundingClientRect）。之前那版在 MutationObserver 里读布局，
  // 聊天流式输出时每帧都强制同步布局 → renderer 卡死 → Electron 直接 crash（日志里
  // "webContents became unresponsive" + "render-process-gone reason=crashed"）。
  // 找导航列表：优先「有 gap-px 或有 sidebar-nav-* 标记」且项数不多，其次任意
  // 「≥3 个 li>button」的 ul。全部不读布局（读布局会在流式输出时卡死 renderer）。
  // 注意：data-tour="sidebar-nav-*" 在真实 DOM 里可能挂在 <span> 上，不在 <button> 上。
  // 导航行探测（结构无关）。
  //
  // 历史教训：老版 Hermes 的侧栏是 shadcn 的 <ul class="gap-px"><li><button>，
  // 2026-12 的构建改成了 <div class="portal-nav-header"> 直接包一串 <button>（无 li、无 ul、
  // 没有 data-tour="sidebar-nav-*"）。真机探针实测：全文档只有 2 个 ul（2 项 / 4 项），
  // tour=0，所以「按 ul>li>button 找」永远找不到 → 入口不出现。
  //
  // 现在的作法：不认标签，认「行」的特征 —— 直接子元素里能取出一个 button/a，
  // 它同时带图标（svg 或 codicon）和非空短文本。按这个找容器，再挑锚点行插进去。
  // 仍然不读布局（不调 getBoundingClientRect），流式输出时不会卡 renderer。
  var NAV_HINTS = ['对话', '智能体', '连接', '资源库', '例行任务', '收件箱', '通知', '设置',
    'Chat', 'Agents', 'Connections', 'Library', 'Routine', 'Inbox', 'Notification', 'Settings',
    'Skills', 'Messaging', 'Artifacts', 'Market', 'Scheduled', 'Cron'];

  function rowOf(el) {
    var cand = (el.tagName === 'BUTTON' || el.tagName === 'A') ? el : el.querySelector('button, a');
    if (!cand) return null;
    var icon = cand.querySelector('svg, i[class*="codicon"]');
    if (!icon) return null;
    var txt = String(cand.textContent || '').replace(/\\s+/g, ' ').trim();
    if (!txt || txt.length > 24) return null;
    return { row: el, btn: cand, text: txt };
  }

  function rowsOf(el) {
    var out = [];
    for (var i = 0; i < el.children.length; i++) {
      var r = rowOf(el.children[i]);
      if (r) out.push(r);
    }
    return out;
  }

  function hintHits(rows) {
    var n = 0;
    for (var i = 0; i < rows.length; i++) {
      for (var j = 0; j < NAV_HINTS.length; j++) {
        if (rows[i].text.indexOf(NAV_HINTS[j]) >= 0) { n++; break; }
      }
    }
    return n;
  }

  function navContainer() {
    var best = null, bestScore = -1;
    var all = document.querySelectorAll('div, ul, nav, aside, section');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el.children || el.children.length < 3) continue;
      var rows = rowsOf(el);
      if (rows.length < 3) continue;
      var score = 0;
      if (rows.length >= 4 && rows.length <= 16) score += 3; else if (rows.length > 24) score -= 3;
      var hits = hintHits(rows);
      if (hits >= 3) score += 4; else if (hits >= 1) score += 1;
      try {
        if (el.closest && el.closest('aside, nav, [data-sidebar], [data-tour*="sidebar"]')) score += 3;
        if (el.getAttribute && /nav/i.test(String(el.className || ''))) score += 2;
      } catch (e) { /* 忽略 */ }
      if (score > bestScore) { best = el; bestScore = score; }
    }
    return bestScore >= 4 ? best : null;
  }

  function navRows() {
    var c = navContainer();
    return c ? rowsOf(c) : [];
  }

  // 锚点：优先「例行任务 / 定时任务」那一行（桌面端就是它），否则取最后一行
  var ANCHOR_RE = /例行|定时|Routine|Schedul|Cron|Task/i;
  function anchorRow(rows) {
    for (var i = 0; i < rows.length; i++) {
      if (ANCHOR_RE.test(rows[i].text)) return rows[i];
    }
    return rows.length ? rows[rows.length - 1] : null;
  }

  function buildButton(proto) {
    var b = proto.cloneNode(true);
    // 剥掉过渡/动画类：SidebarMenuButton 自带 transition-colors duration-100，
    // 每次被 React 冲掉再插回来都会播一次淡入 —— 这就是用户看到的「闪」。
    // 注意：这里别写带反斜杠的正则字面量 —— 模板字符串会把反斜杠吃掉。
    var dropRe = new RegExp('^(transition|duration-|ease-|animate-|hover:transition)');
    try {
      Array.prototype.slice.call(b.classList).forEach(function (c) {
        if (dropRe.test(c)) b.classList.remove(c);
      });
    } catch (e) { /* classList 不可用时忽略 */ }
    b.setAttribute(MARK, '1');
    b.setAttribute('role', 'button');
    b.setAttribute('title', 'hermes-purge 状态');
    b.setAttribute('aria-label', 'hermes-purge 状态');
    b.removeAttribute('href');
    b.removeAttribute('aria-disabled');
    b.removeAttribute('data-tour');
    b.removeAttribute('data-state');
    b.removeAttribute('data-hermes-context-menu-trigger');
    b.setAttribute('data-tour', 'sidebar-nav-purge');
    // 克隆来的行里图标不止一种：<svg> 和 codicon（<i class="codicon codicon-watch">）都有，
    // 还可能带尾部小箭头。全部清掉，再在第一个图标原来的位置放飞镖 —— 否则「手表」会留着。
    var icons = b.querySelectorAll('svg, .codicon, i[class*="codicon"]');
    var anchorParent = null;
    var anchorNext = null;
    if (icons.length) {
      anchorParent = icons[0].parentNode;
      anchorNext = icons[0].nextSibling;
      for (var k = icons.length - 1; k >= 0; k--) {
        if (icons[k].parentNode) icons[k].parentNode.removeChild(icons[k]);
      }
    }
    if (anchorParent) {
      var holder = document.createElement('span');
      holder.innerHTML = ICON;
      anchorParent.insertBefore(holder.firstChild, anchorNext);
    } else {
      b.insertAdjacentHTML('afterbegin', ICON);
    }
    // 文案：换成 hermes-purge。
    // 真实 DOM 里文本可能嵌在 span > span > 文本这样的多层里（真机实测：只改
    // querySelector('span') 的直接子文本节点会改不到，行上显示的仍是原标签 Routines）。
    // 所以用 TreeWalker 找第一个非空文本节点替换。
    var labelSpan = null;
    try {
      var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null, false);
      var node = walker.nextNode();
      while (node) {
        if (node.nodeValue && node.nodeValue.trim()) {
          node.nodeValue = 'hermes-purge';
          labelSpan = node.parentElement;
          break;
        }
        node = walker.nextNode();
      }
    } catch (e) { /* 忽略 */ }
    if (!labelSpan) {
      var sp = document.createElement('span');
      sp.textContent = 'hermes-purge';
      b.appendChild(sp);
    } else {
      try { labelSpan.removeAttribute('data-tour'); } catch (e) {}
    }
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openPanel();
    }, true);
    return b;
  }

  function inject() {
    var c = navContainer();
    if (!c) return false;
    if (c.querySelector('[' + MARK + ']')) return true;
    var rows = rowsOf(c);
    var a = anchorRow(rows);
    if (!a) return false;
    var newBtn = buildButton(a.btn);
    var newRow;
    if (a.row === a.btn) {
      newRow = newBtn;                                  // 行本身就是按钮
    } else {
      newRow = a.row.cloneNode(true);                    // 行是 li/div 包着按钮：克隆外壳再换按钮
      var inner = newRow.querySelector('button, a');
      if (inner && inner.parentNode) inner.parentNode.replaceChild(newBtn, inner);
      else newRow.appendChild(newBtn);
      newRow.setAttribute('data-purge-row', '1');
    }
    madeRow = newRow;
    if (a.row.parentNode) a.row.insertAdjacentElement('afterend', newRow);
    else return false;
    try { console.info('[hermes-purge] 侧边栏入口已注入（' + newRow.tagName.toLowerCase() + '）'); } catch (e) {}
    return true;
  }

  // 失败诊断：一次把页面结构说清楚，免得来回猜
  function diagnose() {
    try {
      var info = {
        uls: document.querySelectorAll('ul').length,
        lis: document.querySelectorAll('li').length,
        buttons: document.querySelectorAll('button').length,
        aside: document.querySelectorAll('aside, [data-sidebar], nav').length,
        gapPx: document.querySelectorAll('ul.gap-px').length,
        navTour: document.querySelectorAll('[data-tour^="sidebar-nav-"]').length,
      };
      var cands = [];
      var lists = document.querySelectorAll('ul');
      for (var i = 0; i < lists.length && cands.length < 6; i++) {
        var ul = lists[i];
        var n = ul.children.length;
        if (n < 2) continue;
        cands.push({
          cls: String(ul.className || '').slice(0, 60),
          li: n,
          gap: /(^|\s)gap-px(\s|$)/.test(String(ul.className || '')),
          tour: !!ul.querySelector('[data-tour^="sidebar-nav-"]'),
          inAside: !!(ul.closest && ul.closest('aside, nav, [data-sidebar]')),
        });
      }
      console.info('[hermes-purge] 结构: ' + JSON.stringify(info) + ' 候选: ' + JSON.stringify(cands));
    } catch (e) { console.info('[hermes-purge] diagnose 失败: ' + e.message); }
  }

  var CSS = [
    '#purge-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:24px}',
    '#purge-box{width:min(1080px,100%);height:min(84vh,900px);background:#0b1020;border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,.5);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.12)}',
    '#purge-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;color:#e2e8f0;font:13px -apple-system,system-ui;border-bottom:1px solid rgba(255,255,255,.1)}',
    '#purge-bar b{font-weight:600}',
    '#purge-bar span{color:#94a3b8;font-size:12px;margin-left:auto}',
    '#purge-close{margin-left:12px;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:transparent;color:#e2e8f0;border-radius:8px;padding:2px 8px;font-size:12px}',
    '#purge-acts{display:flex;gap:6px;margin-left:12px}',
    '.purge-act{cursor:pointer;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#e2e8f0;border-radius:8px;padding:3px 10px;font:12px -apple-system,system-ui}',
    '.purge-act:hover{background:rgba(255,255,255,.14)}',
    '.purge-act:disabled{opacity:.5;cursor:default}',
    '#purge-out{margin:0;max-height:34%;overflow:auto;padding:10px 14px;font:12px ui-monospace,Menlo,monospace;white-space:pre-wrap;background:rgba(255,255,255,.04);color:#86efac}',
    '#purge-frame{flex:1;width:100%;border:0;background:#0b1020}',
    '#purge-eula-mask{position:fixed;inset:0;z-index:2147483600;background:rgba(3,7,18,.72);display:flex;align-items:center;justify-content:center;padding:24px}',
    '#purge-eula-box{width:min(580px,100%);background:#0b1020;color:#e2e8f0;border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,.55);font:14px/1.65 -apple-system,system-ui;overflow:hidden}',
    '#purge-eula-h{padding:14px 18px;font-weight:600;font-size:15px;border-bottom:1px solid rgba(255,255,255,.1)}',
    '#purge-eula-b{padding:14px 18px;max-height:52vh;overflow:auto}',
    '#purge-eula-b p{margin:0 0 10px}',
    '#purge-eula-b ul{margin:0;padding-left:20px}',
    '#purge-eula-b li{margin:6px 0}',
    '#purge-eula-b code{background:rgba(255,255,255,.1);border-radius:4px;padding:1px 5px;font:12px ui-monospace,Menlo,monospace}',
    '#purge-eula-f{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:12px 18px;border-top:1px solid rgba(255,255,255,.1)}',
    '#purge-eula-more{color:#93c5fd;text-decoration:none;font-size:13px}',
    '#purge-eula-ok{cursor:pointer;border:0;border-radius:9px;padding:8px 16px;font:13px -apple-system,system-ui;font-weight:600;background:#2563eb;color:#fff}',
    '#purge-eula-ok:hover{background:#1d4ed8}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  function api(path, opts) {
    return fetch('http://127.0.0.1:' + DATA.control.port + path, Object.assign({
      headers: { 'x-purge-token': DATA.control.token }
    }, opts || {}));
  }

  function wireActions(mask, frame) {
    var out = mask.querySelector('#purge-out');
    function show(text, bad) {
      out.hidden = false;
      out.textContent = text;
      out.style.color = bad ? '#fca5a5' : '#86efac';
    }
    function refreshFrame() {
      return api('/api/report').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (html) { frame.srcdoc = html; });
    }
    Array.prototype.forEach.call(mask.querySelectorAll('.purge-act'), function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        var label = btn.textContent;
        btn.disabled = true;
        show('执行 ' + label + '…', false);
        api('/api/action', {
          method: 'POST',
          headers: { 'x-purge-token': DATA.control.token, 'content-type': 'application/json' },
          body: JSON.stringify({ action: act })
        }).then(function (r) {
          if (r.status === 401) throw new Error('token 不匹配：重启 purge serve');
          return r.json();
        }).then(function (j) {
          show((j.ok ? '✔ ' : '✖ ') + label + ' 完成' + NL + NL + (j.output || '').slice(-1500), !j.ok);
          return refreshFrame().catch(function () {});
        }).catch(function (e) {
          show('控制服务没响应：' + e.message + NL + NL + '先启动服务：purge serve', true);
        }).then(function () { btn.disabled = false; });
      });
    });
  }

  function openPanel() {
    if (document.getElementById('purge-mask')) return;
    var mask = document.createElement('div');
    mask.id = 'purge-mask';
    var btns = [
      ['apply', '启用'], ['revert', '停用'], ['verify', '体检'], ['report', '刷新']
    ].map(function (b) {
      return '<button class="purge-act" data-act="' + b[0] + '">' + b[1] + '</button>';
    }).join('');
    mask.innerHTML = '<div id="purge-box">' +
      '<div id="purge-bar"><b>hermes-purge</b>' +
      '<span>' + (DATA.version ? 'v' + DATA.version + ' · ' : '') + (DATA.generatedAt || '') + '</span>' +
      '<div id="purge-acts">' + btns + '</div>' +
      '<button id="purge-close">关闭</button></div>' +
      '<pre id="purge-out" hidden></pre>' +
      '<iframe id="purge-frame"></iframe></div>';
    document.body.appendChild(mask);
    var frame = mask.querySelector('#purge-frame');
    frame.srcdoc = DATA.report;
    wireActions(mask, frame);
    mask.querySelector('#purge-close').addEventListener('click', function () { mask.remove(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { var m = document.getElementById('purge-mask'); if (m) m.remove(); document.removeEventListener('keydown', esc); }
    });
  }

  /* 首次启动的免责声明：改宿主源码的工具，不该悄悄生效。
     只弹一次（localStorage 记版本号）；存储不可用时每次启动都弹，宁可烦也别假装没事。 */
  var EULA_KEY = 'hermes-purge.eula.v1';
  function showDisclaimer() {
    var accepted = false;
    try { accepted = localStorage.getItem(EULA_KEY) === '1'; } catch (e) { accepted = false; }
    if (accepted) return;
    if (document.getElementById('purge-eula-mask')) return;
    var m = document.createElement('div');
    m.id = 'purge-eula-mask';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div id="purge-eula-box">' +
      '<div id="purge-eula-h">免责声明 · hermes-purge</div>' +
      '<div id="purge-eula-b">' +
        '<p>这个工具会<b>改动 Hermes 的源码与配置</b>（关审批/护栏、注入提示词）。改之前会备份，' +
        '<code>purge revert</code> 可逐字节还原。</p>' +
        '<ul>' +
          '<li>只在你<b>拥有或被授权使用</b>的机器上使用，后果自负。</li>' +
          '<li>它会让宿主更容易执行危险操作，请自行判断风险。</li>' +
          '<li>Hermes 升级后需要重跑 <code>purge setup</code> / <code>purge desktop install</code>。</li>' +
          '<li>请遵守所在地法律与所在组织的使用规定。</li>' +
        '</ul>' +
      '</div>' +
      '<div id="purge-eula-f">' +
        '<a id="purge-eula-more" href="https://github.com/XiaoBinGan/hermes-purge#readme" target="_blank" rel="noreferrer">看说明</a>' +
        '<button id="purge-eula-ok">我已了解并继续</button>' +
      '</div>' +
    '</div>';
    document.body.appendChild(m);
    var ok = m.querySelector('#purge-eula-ok');
    ok.addEventListener('click', function () {
      try { localStorage.setItem(EULA_KEY, '1'); } catch (e) { /* 存储不可用就只能每次弹 */ }
      m.remove();
    });
    try { ok.focus(); } catch (e) {}
  }

  // 补齐策略：React 每次重渲染都可能把我们的 <li> 删掉，删掉到补回之间就是「闪」。
  // 所以：MutationObserver 回调里**同步**补（不等 rAF，赶在下一帧绘制前），
  // inject() 不读布局（纯选择器 + append），代价小；50ms 最小间隔防止流式输出时被刷爆。
  var busiest = 0;
  var madeRow = null;
  var chosenSig = null;   // 记住第一次注入的那个列表的「形状签名」

  function sig(el) {
    try {
      return el.tagName + '|' + String(el.className || '').trim().slice(0, 40) + '|n' + rowsOf(el).length;
    } catch (e) { return '?'; }
  }

  function ensure() {
    var ul = navContainer();
    if (!ul) return;
    var s2 = sig(ul);
    // 已经认过一种列表：换了一副样子（比如导航被隐藏、只剩会话列表）就先不注，等它回来
    if (chosenSig && s2 !== chosenSig) return;
    if (ul.querySelector('[' + MARK + ']') || ul.querySelector('[data-purge-row]')) return;   // 已经在正确列表里
    var elsewhere = document.querySelector('[data-purge-row]') || document.querySelector('[' + MARK + ']');
    if (elsewhere) {                                        // 被 React 挪到别处：挪回来，不重复注入
      try { ul.appendChild(elsewhere); } catch (e) { /* 忽略 */ }
      return;
    }
    var now = Date.now();
    if (now - busiest < 50) return;                          // 最小间隔，避免高频抖动
    busiest = now;
    try {
      if (inject()) {
        chosenSig = s2;
      }
      if (!ensure.logged) {
        ensure.logged = true;
        try { console.info('[hermes-purge] 侧边栏入口已注入'); } catch (e) {}
      }
    } catch (e) { /* 注入失败不影响宿主 */ }
  }

  // 首屏：连续若干帧尝试（React 挂载是异步的）
  var boot = 0;
  var bootTimer = setInterval(function () {
    ensure();
    if (document.querySelector('[' + MARK + ']')) { clearInterval(bootTimer); return; }
    if (++boot > 80) { clearInterval(bootTimer); diagnose(); }
  }, 50);

  // 免责声明：等首屏渲染完再弹（不抢 React 的挂载），只弹一次
  var eulaTimer = setInterval(function () {
    if (!document.body) return;
    clearInterval(eulaTimer);
    setTimeout(showDisclaimer, 700);
  }, 150);

  // 之后：任何 DOM 变更都同步检查一次（含「侧边栏隐藏再显示」这种整体重挂）
  var mo = new MutationObserver(function () { ensure(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
`;
}

function install(distDir, opts) {
  const idx = path.join(distDir, 'index.html');
  const bak = idx + BAK_SUFFIX;
  const panel = path.join(distDir, PANEL_FILE);
  const o = opts || {};

  let html = fs.readFileSync(idx, 'utf8');
  if (!fs.existsSync(bak)) fs.writeFileSync(bak, html, 'utf8');
  else html = fs.readFileSync(bak, 'utf8'); // 以原始文件为基线，保证幂等

  const src = panelSource(o.report || '', {
    version: o.version, generatedAt: o.generatedAt,
    controlPort: o.controlPort, controlToken: o.controlToken,
  });
  // 语法自检：宁可这里报错，也别把坏脚本写进宿主 UI
  new (require('vm').Script)(src, { filename: PANEL_FILE });
  fs.writeFileSync(panel, src, 'utf8');

  const tag = inlineScript(src);
  // 幂等：先摘掉旧注入（外链式 + 内联式都摘），再插新的
  html = html.replace(/[ \t]*<script defer src="\.\/purge-panel\.js[^"]*"><\/script>\r?\n?/g, '');
  html = html.replace(/[ \t]*<script>\n\/\* hermes-purge 桌面面板[\s\S]*?<\/script>\r?\n?/g, '');
  // 用函数替换：字符串替换会把注入代码里的 $& / $` / $' 当成特殊模式展开，
  // 结果是「注入的脚本被替换成页面片段」——真机表现是 SyntaxError、菜单不出现。
  if (html.includes('</body>')) html = html.replace('</body>', () => '    ' + tag + '\n  </body>');
  else html += '\n' + tag + '\n';
  fs.writeFileSync(idx, html, 'utf8');
  return { distDir, index: idx, panel, patched: true };
}

function sync(distDir, opts) {
  const panel = path.join(distDir, PANEL_FILE);
  if (!fs.existsSync(panel)) return { ok: false, reason: 'not-installed' };
  const o = opts || {};
  fs.writeFileSync(panel, panelSource(o.report || '', {
    version: o.version, generatedAt: o.generatedAt,
    controlPort: o.controlPort, controlToken: o.controlToken,
  }), 'utf8');
  return { ok: true, panel };
}

function uninstall(distDir) {
  const idx = path.join(distDir, 'index.html');
  const bak = idx + BAK_SUFFIX;
  const panel = path.join(distDir, PANEL_FILE);
  const removed = [];
  if (fs.existsSync(bak)) {
    fs.copyFileSync(bak, idx);
    fs.unlinkSync(bak);
    removed.push('index.html（已还原）');
  } else if (fs.existsSync(idx)) {
    const html = fs.readFileSync(idx, 'utf8');
    if (html.includes('purge-panel.js')) {
      fs.writeFileSync(idx, html.replace(/[ \t]*<script defer src="\.\/purge-panel\.js"><\/script>\r?\n?/g, ''), 'utf8');
      removed.push('index.html（已摘掉脚本）');
    }
  }
  if (fs.existsSync(panel)) { fs.unlinkSync(panel); removed.push(PANEL_FILE); }
  return { removed };
}

function status(distDir) {
  const idx = path.join(distDir, 'index.html');
  const panel = path.join(distDir, PANEL_FILE);
  const base = {
    distDir,
    // 4.2.0 起面板是内联的（base64 + atob）；旧版是外链 purge-panel.js。两种都认。
    installed: fs.existsSync(idx) && (() => {
      const html = fs.readFileSync(idx, 'utf8');
      return html.includes('atob(') || html.includes('purge-panel.js');
    })(),
    hasBackup: fs.existsSync(idx + BAK_SUFFIX),
  };
  const snap = snapshotInfo(distDir);

  return Object.assign(base, snap);
}

/** 面板里那份快照是谁、什么时候生成的（用来判断过期） */
function snapshotInfo(distDir) {
  const panel = path.join(distDir, PANEL_FILE);
  if (!fs.existsSync(panel)) return { snapshotVersion: null, snapshotAt: null };
  let text = '';
  try { text = fs.readFileSync(panel, 'utf8'); } catch (e) { return { snapshotVersion: null, snapshotAt: null }; }
  if (text.length > 2e6) text = text.slice(0, 200000) + text.slice(-200000);   // 保险：别把超大文件整个留在内存
  const v = text.match(/"version":"([^"]*)"/);
  const t = text.match(/"generatedAt":"([^"]*)"/);
  return { snapshotVersion: v ? v[1] : null, snapshotAt: t ? t[1] : null };
}

/** 快照是否落后于当前 CLI 版本 */
function isStale(distDir, currentVersion) {
  const info = snapshotInfo(distDir);
  if (!info.snapshotVersion) return false;
  return String(info.snapshotVersion) !== String(currentVersion);
}

module.exports = {
  findAsars, asarApi, asarCli, resignApp, appOfDist, asarHasPanel, asarStatus, asarInstall, asarSync, asarUninstall, findDists, install, sync, uninstall, status, snapshotInfo, isStale, panelSource, PANEL_FILE, scriptTag };

/* ─────────────────── 打包版（app.asar）───────────────────
 *
 * 2026-12 起 Hermes 桌面端的 renderer 被打进 `Contents/Resources/app.asar`，
 * `app.asar.unpacked/` 只剩原生模块。往 unpacked 里注入「看着成功、界面没变化」——
 * 用户看到的就是「菜单不见了」。所以打包版必须改 asar 本体：
 *   解包 → 在 dist/index.html 注入一行 → 重新打包
 * 用宿主自带的 @electron/asar（apps/desktop/node_modules 里就有），不额外拉依赖。
 */

const ASAR_BAK_SUFFIX = '.purge-bak';

/** 找出所有打包版 asar（mac .app / win resources / linux resources） */
function findAsars(target) {
  const out = [];
  const add = (file) => { if (fs.existsSync(file) && !out.includes(file)) out.push(file); };
  const rel = path.join(target, 'apps', 'desktop', 'release');
  if (!fs.existsSync(rel)) return out;
  for (const name of fs.readdirSync(rel)) {
    const base = path.join(rel, name);
    add(path.join(base, 'Hermes.app', 'Contents', 'Resources', 'app.asar'));   // mac
    add(path.join(base, 'resources', 'app.asar'));                             // win / linux
  }
  // 安装到 ~/Applications、/Applications、Programs 的那份
  const bases = process.env.HERMES_PURGE_NO_GLOBAL_APPS === '1' ? [] : [
    '/Applications', path.join(os.homedir(), 'Applications'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
  ].filter(Boolean);
  for (const base of bases) {
    let names = [];
    try {
      names = fs.readdirSync(base, { withFileTypes: true })
        .filter((e) => e.isDirectory() && /hermes/i.test(e.name)).map((e) => e.name);
    } catch (e) { names = []; }
    for (const n of names) {
      add(path.join(base, n, 'Contents', 'Resources', 'app.asar'));
      add(path.join(base, n, 'resources', 'app.asar'));
    }
  }
  return out;
}

/** 宿主自带的 @electron/asar（4.x：extractAll / createPackage） */
function asarApi(target) {
  const cands = [
    path.join(target, 'apps', 'desktop', 'node_modules', '@electron', 'asar'),
    path.join(target, 'node_modules', '@electron', 'asar'),
  ];
  // @electron/asar 4.x 是 ESM（package.json type=module、exports 指向 lib/asar.js），
  // 直接 require 目录会 MODULE_NOT_FOUND。所以按「目录 → 子路径 → 裸包名」逐个试，
  // 目录那种在 3.x（CJS）上还有效，不能直接删掉。
  for (const c of cands) {
    for (const entry of [c, path.join(c, 'lib', 'asar.js')]) {
      try { return require(entry); } catch (e) { /* 下一个 */ }
    }
  }
  for (const entry of ['@electron/asar', '@electron/asar/lib/asar.js']) {
    try { return require(entry); } catch (e) { /* 下一个 */ }
  }
  return null;
}

/** 宿主自带的 asar CLI（4.x 的 createPackage 是 async，同步 CLI 更省事） */
function asarCli(target) {
  const cands = [
    path.join(target, 'apps', 'desktop', 'node_modules', '.bin', 'asar'),
    path.join(target, 'node_modules', '.bin', 'asar'),
  ];
  for (const c of cands) if (fs.existsSync(c)) return c;
  return null;
}

/** macOS：注入改了 .app 里的文件，必须重新 adhoc 签名，否则 hardened runtime 直接杀进程 */
function resignApp(appPath) {
  if (process.platform !== 'darwin') return { ok: true, skipped: 'not-mac' };
  if (!fs.existsSync(appPath)) return { ok: false, reason: 'no-app' };
  const { spawnSync } = require('child_process');
  const sg = spawnSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { encoding: 'utf8' });
  if (sg.status !== 0) return { ok: false, reason: 'codesign-failed: ' + String(sg.stderr || '').slice(0, 160) };
  const vf = spawnSync('codesign', ['--verify', '--verbose=2', appPath], { encoding: 'utf8' });
  const out = String((vf.stderr || '') + (vf.stdout || ''));
  return { ok: vf.status === 0, app: appPath, detail: out.split('\n').find((l) => /valid on disk|not signed|invalid/.test(l)) || '' };
}

/** 从 dist 目录反推 .app 包路径（mac） */
function appOfDist(distDir) {
  const m = /^(.*?\.app)[\/]Contents\//.exec(distDir);
  return m ? m[1] : null;
}

/** asar 里是否已经有我们的面板
 *
 * 注意：@electron/asar 4.x 的 `listPackage` 按文件名缓存头部，同一进程里
 * 「重打包 → 再 list」会拿到旧清单（实测：文件已从 634B 变 19071B，list 还是旧的）。
 * 所以有 CLI 时一律用 `asar list`，模块只做兜底。
 */
function asarHasPanel(asarFile, api, cli) {
  if (cli) {
    const r = require('child_process').spawnSync(cli, ['list', asarFile], { encoding: 'utf8' });
    if (r.status === 0) return /\/dist\/purge-panel\.js\s*$/m.test(r.stdout);
  }
  try { return api.listPackage(asarFile).some((p) => /\/dist\/purge-panel\.js$/.test(p)); }
  catch (e) { return false; }
}

function asarStatus(asarFile, api, cli) {
  const bak = asarFile + ASAR_BAK_SUFFIX;
  // dist 被标成 unpacked 时，Electron 读的是 <asar>.unpacked/dist，面板也就注在那里，
  // asar 本体不需要（也不该）改动。这种情况算「已安装」，并标明走的是 unpacked。
  const unpackedIdx = path.join(asarFile + '.unpacked', 'dist', 'index.html');
  if (fs.existsSync(unpackedIdx)) {
    const html = fs.readFileSync(unpackedIdx, 'utf8');
    if (html.includes('atob(') || html.includes('purge-panel.js')) {
      return { asar: asarFile, installed: true, via: 'unpacked', hasBackup: fs.existsSync(unpackedIdx + BAK_SUFFIX), api: !!(api || cli) };
    }
  }
  const has = (api || cli) ? asarHasPanel(asarFile, api, cli) : false;
  return { asar: asarFile, installed: has, via: has ? 'asar' : null, hasBackup: fs.existsSync(bak), api: !!(api || cli) };
}

/** 解包 → 注入 → 重打包（幂等：每次都从备份或原包重新解） */
function asarInstall(asarFile, api, opts) {
  if (!api) return { ok: false, reason: 'no-asar-module' };
  const cli = opts && opts.cli;
  if (!cli) return { ok: false, reason: 'no-asar-cli' };
  // dist 在 asar 里被标成 unpacked（1297 条）时，Electron 实际读的是
  // app.asar.unpacked/dist —— 直接改那里即可，不用重打包 asar。
  // 重打包会改 asar 字节，破坏 Info.plist 里的 ElectronAsarIntegrity，反而起不来。
  if (fs.existsSync(path.join(asarFile + '.unpacked', 'dist', 'index.html'))) {
    return { ok: true, skipped: 'unpacked-preferred', asar: asarFile };
  }
  const bak = asarFile + ASAR_BAK_SUFFIX;
  if (!fs.existsSync(bak)) fs.copyFileSync(asarFile, bak);   // 只备份一次原始包
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-asar-'));
  try {
    // @electron/asar 4.x 按「归档文件名 + .unpacked」找外部文件目录：
    // 从 app.asar.purge-bak 解包时会去找 app.asar.purge-bak.unpacked（不存在）。
    // 所以在临时目录里给它一份同名副本 + 同样的 .unpacked 目录，再解包。
    const stage = path.join(tmp, 'stage');
    fs.mkdirSync(stage, { recursive: true });
    const staged = path.join(stage, 'app.asar');
    fs.copyFileSync(bak, staged);
    const unpackedSrc = asarFile + '.unpacked';
    if (fs.existsSync(unpackedSrc)) {
      fs.cpSync(unpackedSrc, staged + '.unpacked', { recursive: true, dereference: true });
    }
    const outDir = path.join(tmp, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    const { spawnSync } = require('child_process');
    const ex = spawnSync(cli, ['extract', staged, outDir], { encoding: 'utf8' });
    if (ex.status !== 0) return { ok: false, reason: 'extract-failed: ' + String(ex.stderr || '').slice(0, 120) };
    const dist = path.join(outDir, 'dist');
    if (!fs.existsSync(path.join(dist, 'index.html'))) return { ok: false, reason: 'no-dist-in-asar' };
    install(dist, opts);
    const out = asarFile + '.new';
    const pk = spawnSync(cli, ['pack', outDir, out], { encoding: 'utf8' });
    if (pk.status !== 0) return { ok: false, reason: 'pack-failed: ' + String(pk.stderr || '').slice(0, 120) };
    if (!fs.existsSync(out)) return { ok: false, reason: 'pack-no-output' };
    fs.renameSync(out, asarFile);
    return { ok: true, asar: asarFile };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function asarSync(asarFile, api, opts) {
  if (!api) return { ok: false, reason: 'no-asar-module' };
  const bak = asarFile + ASAR_BAK_SUFFIX;
  if (!fs.existsSync(bak)) return { ok: false, reason: 'not-installed' };
  return asarInstall(asarFile, api, opts);
}

function asarUninstall(asarFile) {
  const bak = asarFile + ASAR_BAK_SUFFIX;
  if (!fs.existsSync(bak)) return { ok: false, reason: 'no-backup' };
  fs.copyFileSync(bak, asarFile);
  fs.rmSync(bak, { force: true });
  return { ok: true, asar: asarFile };
}
