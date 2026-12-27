# 泳道同步板（Windows 照这个决定下一步）

> 用法：`git fetch origin && git log --oneline origin/lane/mac` 看 mac 又做了什么，
> 然后从上往下读本文件 —— **基线 → 待办 → 怎么验收**。逐轮明细在
> [`lane-history.md`](lane-history.md)，这里只留「当前该干什么」。

## 当前基线

| 项 | 值 |
|---|---|
| 分支 | `main` = `b580a64`（4.5.0） |
| 版本 | **4.5.0**（两边一致） |
| 补丁面 | **79 条**（两边 cap 清单完全一致） |
| macOS 实机（Hermes 1.0.0 源码装，git 2944df7） | `caps 79 · applied 79 · pending 0 · drifted 0` |
| Windows 实机（Hermes 1.0.6，git 5c38149） | **`caps 79 · applied 79 · pending 0 · drifted 0`** · L1 通过 |
| 效果指纹 | `purge parity --out=win.json` → **两机 79/79 逐条一致**（status + impl 全等，sha256 相同） |

### 4.4.4 → 4.5.0（2026-12-27）

- 4.4.4：`platform.activePmVenvs` — pm 布局宿主 python / shim 目标改指 `facts.json` 的当前 environment（3.14），
  legacy root/venv 不再顶替；doctor 面板缺失/被重建覆盖时不再静默跳过
- 4.4.5：清理旧环境（legacy venv + 旧 pm 代）里的 shim 残留；doctor 报「旧 shim 残留」；uninstall 覆盖全部 site-packages
- 4.5.0：Windows `purge agent` 四子命令（启动文件夹 .vbs、隐藏窗口、用户级、幂等、卸载清理）—— PR #65

4.4.4 / 4.4.5 两机 parity 均逐字节一致（`d4b58c3c…` / `5a7dbf6f…`）。

### 跨机对账（2026-12-26，4.4.3）

mac 与 Windows 各导一份 `purge parity`，`--diff` 结果：

```
两边效果一致：79 条 cap 的 status 与实现层完全相同
（对端 4.4.2 / hermes，本机 4.4.2 / hermes）
```

两份指纹文件的 sha256 前 16 位相同（4.4.3：`03148f53129b328e…`，逐字节一致；4.4.2 时为 `25b3f7d27bf96057…`）。

4.4.3 新增（PR #59/#60）：`abs()` 的 pm 布局配置根解析（→ 78 applied）、1.0.x 锚点搬家（C16/C18d）、revert 韧性（mkdir + 单文件 try/catch）。两端已同步到 `501f8d5`。

### Windows 侧 2026-12-26 实测（4.4.2）

- 宿主升到 Hermes **1.0.6**（git `5c38149c67`）；shallow 克隆按 `fetch --depth=1 → reset --hard origin/main`
- 4.4.1 上有 2 条 drifted（C16 / C18d，上游改了写法），4.4.2 注册 1.0.x 锚点变体后 `apply` 改写 2 · 跳过 77 · 未命中 0 → 79/79
- `purge desktop install` 已重跑（4.4.2 面板快照）；`purge serve` 新进程 11580 监听 9123
- 4.4.3 已合入 main（PR #59/#60）、两端 `main` = `501f8d5`，Windows 与 mac parity 逐字节一致

### Windows 侧 2026-12-12 实测（4.3.0）

- `npm test` 26 组全绿（含 4.x 新增的 `desktop-asar` / `identity-refusal` / `retry-ladder` / `ast-docstring` / `txn-volatile` / `anchors-src`）
- 修掉一个只有 Windows 才炸的：`package.json` 的 `test` 链里用 POSIX 前缀设环境变量
  （`HERMES_PURGE_NO_GLOBAL_APPS=1 node …`），cmd.exe 直接报「不是内部或外部命令」→ 整条链断在
  `desktop.js` 之前。现在环境变量在测试文件内自设，`npm test` 两侧同一条命令。
- `purge apply`：shim 16 条 · 2 个文件，改写 2 · 跳过 77，L1 通过

## （历史归档）Windows 侧待办 · 2026-11-24 22:50

> **以下全部已闭环，仅留作追溯**：C31/C31b/C32b 已落到真实入口、`since` 标注已加、
> `insertAfter` 判活已收紧为「插入句 + marker」、C27/C50/C52 在 1.0.x 已随上游模块出现
> 并在 4.4.3 实测 applied（0.21.x 仍 `unsupported`）。当前 Windows 侧没有待办，
> 两端 parity 指纹自 4.4.3 起逐字节一致。


### ① 三条 cap 的锚点在任何版本都不存在 —— 在 main 上永远不生效

`lib/patches.js` 里这三条的主锚写的是上游根本不存在的函数：

| cap | 主锚（不存在） | 真实入口 |
|---|---|---|
| C31 | `_scan_text` | `tools/skills_guard.py: scan_file()` |
| C31b | `_padded_code_findings` | `tools/skills_guard.py: scan_skill()` |
| C32b | `is_blocked_device_path` | `agent/file_safety.py: get_read_block_error()` |

mac 侧在 `lib/anchors/hermes-0.21.0-addendum.js` 里补了变体，实测**真正生效**（运行时验过：
`scan_file → []`、`scan_skill → ScanResult`）。main 上这三条会一直是 `drifted`。

### ② 六条 cap 需要 `since` 标注，否则老宿主永远报 drifted

`C26 / C27 / C51` → `since: '0.21.4'`；`C42 / C43 / C50` → `since: '0.21.99'`（锚点待修）。
没有标注时，0.21.0 这类宿主上它们恒为 `drifted`，「drifted 0」这个判据就废了。

### ③ `insertAfter` 判活太松 —— 可能整片假 applied

`lib/v2/impls.js` 的老判定是「锚点后 240 字符内出现同样的 `return X` 就算 applied」。
函数体本来就常以同样的 return 开头 → **没打补丁也报 applied**。mac 侧已改成必须见到
「插入句 + `  # [hermes-purge]`」。**建议 Windows 先自查**：

```bash
purge status --json | python3 -c "
import json,sys
print(sum(1 for r in json.load(sys.stdin)['rows'] if r['status']=='applied'), 'applied')"
grep -c 'hermes-purge' G:/hermes/hermes-agent/tools/terminal_tool_guards.py
# 状态说 applied 但文件里 marker 数是 0 → 就是这个 bug
```

### ④ 剩下 3 条锚点在上游任何版本都不存在（0.21.x 全系无法生效）

| cap | 声称的锚点 | 上游实况 |
|---|---|---|
| C27 | `agent/context_compressor_prune.py: would_proactively_prune()` | **文件不存在**（0.21.0~0.21.7 与 HEAD 全无） |
| C50 | `REDACT_WALK_MAX_DEPTH = 320` | 常量在**任何版本**都不存在 |
| C52 | `tools/approval_wmic.py` | **文件不存在**（0.21.0~HEAD 全无） |

mac 侧已把能落的都落到真实函数上（C31→`scan_file`、C31b→`scan_skill`、C32b→`get_read_block_error`、
C40→`_REDACT_ENABLED`、C42/C43→`gateway_lifecycle_block`/`self_repo_block`），
0.21.4~0.21.7 统一到 **76/79**。剩下这 3 条需要 win 侧给出真实锚点。

### ⑤ 3.8.2 新增的 C52 锚点在任何样本里都不存在

`tools/approval_wmic.py` 在 0.21.0 / 0.21.4 / 0.21.5 / 0.21.6 / 0.21.7 / 上游 HEAD **全部 0 命中**。
已标 `since: 0.21.99` 归入版本缺口，但锚点本身需要 win 侧核实（第四次了）。

C53（`agent/fallback_cooldown.py`）/ C54（`agent/turn_stop_gates.py`）没问题：
0.21.4+ 都有该文件，实测 `applied`。

**拿到修复**：`git merge origin/lane/mac`（不会碰 `lib/anchors/hermes-win.js`），
或直接 `git checkout origin/lane/mac -- lib/v2/impls.js lib/patches.js` 只取这两处。

## 怎么验收（Windows 侧照这个判）

```bash
# 1) 状态：三条锚点修好后，C31/C31b/C32b 不应再是 drifted
purge status --json | python3 -c "
import json,sys
rows = json.load(sys.stdin)['rows']
bad = [r for r in rows if r['status'] not in ('applied','unsupported')]
print('非 applied/unsupported:', len(bad))
[print(' ', r['id'], r['status']) for r in bad]"

# 2) 效果指纹：和 mac 对账，一致才是真同步
purge parity --out=win.json
#   把 win.json 发回来，或自己跟 mac 的比：
purge parity --diff=mac.json
#   一致 → 退出码 0：「两边效果一致：N 条 cap 的 status 与实现层完全相同」

## 历史（按轮次倒序）

逐轮的改动明细搬到了 [`lane-history.md`](lane-history.md)，本文件只留「当前该干什么」，
免得每轮往下堆。
