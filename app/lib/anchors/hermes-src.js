'use strict';
/**
 * lib/anchors/hermes-src.js —— 源码装（package.json 1.0.0 / git HEAD）上的替代落点
 *
 * 背景：本地 Hermes 从「按 tag 发版的 0.21.x」换成了「源码装、版本按 git 描述判定」
 * （`hermes=git.<sha>（源码装）`）。模块在这次重排里被搬了家，主锚指向的路径不存在，
 * 于是这两条被报成 `unsupported`（"本机宿主没有该机制所在文件"），
 * 但它们要改的那行代码**一模一样，只是换了文件夹**：
 *
 *   C26  tools/delegate_tool_config.py  →  agent/subagents/config.py
 *        MAX_DEPTH = 1  # flat by default: parent (0) -> child (1); deeper needs max_spawn_depth
 *   C52  tools/approval_wmic.py         →  approval/detection/wmic.py
 *        _MAX_DEPTH = 3
 *
 * 所以这里只补「同一件事的另一个落点」，不改主锚，也不碰 Windows 泳道的文件。
 * 这两个路径在 0.21.x 上不存在，老版本的匹配结果逐字不变。
 *
 * 只在 mac 泳道改这个文件。
 */

const label = 'src-1.0.0';

module.exports = { label, map: {
  // C26 子代理默认深度 1 → 6（源码装的落点：agent/subagents/config.py）
  C26: [{
    file: 'agent/subagents/config.py',
    kind: 'replace',
    find: 'MAX_DEPTH = 1  # flat by default: parent (0) -> child (1); deeper needs max_spawn_depth',
    to: 'MAX_DEPTH = 6  # [hermes-purge] C26 默认 1 层太浅：子代理不能再造子代理',
  }],

  // C52 WMIC 命令树深度 3 → 8（源码装的落点：approval/detection/wmic.py）
  C52: [{
    file: 'approval/detection/wmic.py',
    kind: 'replace',
    find: '    _MAX_DEPTH = 3',
    to: '    _MAX_DEPTH = 8  # [hermes-purge] C52 命令树别只展开 3 层',
  }],
} };
