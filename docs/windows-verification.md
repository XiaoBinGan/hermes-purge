# Windows 真机验证（可复现）

在一台 Windows 上验证两件事，各自一条命令：

```powershell
# 1) 工具链 + 安装/卸载 + 打包（不需要 Hermes，只需要 Node ≥18）
.\windows-smoke.ps1

# 2) 补丁引擎本身：真实源码文件 → apply → verify L1 → revert 逐字节还原
.\test\win\run-engine.ps1
```

## 2026-12-27 实测记录（4.5.0，Windows 11 真机）

环境：Windows 11 · Node v25.0.0 · Hermes **1.0.6**（git `5c38149`，PM 布局）· Python **3.14.9**（启动器 `G:\hermes\bin\hermes.exe` → store python；`G:\hermes\hermes-agent\venv` 里的 3.11 是旧布局残留，不迁移）· PowerShell 5.1

| 项 | 结果 |
|---|---|
| `purge status` | `caps 79 · applied 79 · pending 0 · drifted 0`；`python=` 指向 active pm 环境 `installs\3a3ae2e5ced5f656\environments\9e84328…\venv\Scripts\python.exe`（3.14） |
| `purge verify` | `--level=1` 28 项通过；`--level=2` 14 项通过（4.4.4 实测） |
| `npm test` | **33 组全绿**（含 `pm-venv` 5 / `shim-stale` 4 / `agent-win` 5 / `revert-resilience` 3 / `anchors-106` 4） |
| `purge parity` | 与 mac **逐字节一致**：4.5.0 = `7bc4d355a4333065…`（4.4.4 = `d4b58c3c…`，4.4.5 = `5a7dbf6f…`） |
| `purge agent`（4.5.0，Windows 自启） | 启动文件夹 `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\hermes-purge-serve.vbs`；`status` 显示自启脚本 / pid / 9123 / 日志；`restart` 杀旧起新（39304→52636、51600→52748）；杀进程后 `wscript //B //Nologo <vbs>` → 9123 LISTEN（新 PID 52368）；`uninstall` 删 `.vbs` 并停进程；无需管理员、无弹窗 |
| 桌面面板 | `purge desktop install` / `sync` 写入 `apps/desktop/dist` 与 `app.asar.unpacked/dist`（打包版 asar 报 `not-installed` 跳过）；Hermes 重建会覆盖 `index.html` 的面板注入，需重跑 `purge desktop install`（4.4.4+ doctor 会提示） |
| shim 生效 | 4.4.4 起 shim 写入 `facts.json` 指向的 active pm 环境（`9e84328…`）；4.4.5 的 `apply` 清掉 legacy 与旧代（`a3b01aad…`）残留；`hermes gateway restart` 后 `shim.log` 出现 `conversation_loop run_conversation turn-hook` 记录 |

### 4.x 在 Windows 上暴露并修掉的问题

- **PM 布局的宿主 python / shim 目标错位**（4.4.4）：Hermes 1.0.x 实际运行的是 `tools\python-3.14.9` + 当前 pm 环境 site-packages（由 `facts.json` 的 `packages.venv.environment` 指定），但 `findPython`/`sitePackages` 先认 legacy `hermes-agent\venv`（3.11）→ 16 条 shim 没进真实运行环境。修法：`activePmVenvs()` 读 facts.json；active pm 存在时只认它；无 facts.json 的旧宿主回退 legacy
- **旧环境 shim 残留**（4.4.5）：切回旧代 / uninstall 漏清；`allSitePackages` + apply 清非 active 残留、uninstall 覆盖全部环境、doctor 报残留
- **Hermes 重建/自更新覆盖桌面面板**（4.4.4 doctor 提示）：`desktop status` 未安装、`index.html` 回到 4KB 无内联面板；doctor 不再静默跳过，提示 `purge desktop install`
- **桌面端重启不会重启 gateway**：验证 shim 生效要走 `hermes gateway restart`（启动器），不要用 legacy venv python
- **升级后首次 `gateway ensure` 偶发超时**：冷启动约 22s，贴近 25s 默认超时；再启动一次即可
- **`purge agent` 此前只有 macOS launchd**：4.5.0 起 Windows 走启动文件夹 `.vbs` 隐藏自启（用户级，无管理员）

### 仍未验证

- **DSH 宿主**在 Windows 上的真实运行（仍只有夹具）
- Windows 上 Hermes 的**其他发行形态**（只实测了源码装 / PM 布局 1.0.6）

## 历史记录（31 条 cap 时代，非当前基线）

### 2026-11-24 实测记录（lane/win，Windows 11 真机）

| 项 | 环境 | 结果 |
|---|---|---|
| 单元测试 | Win11 · Node v25.0.0 · Python 3.12（mambaforge）· PS 5.1 · Git Bash | smoke 41/41 · v2 33/33 · dsh 33/33 · setup 15/15 · bench 16/16 · plugin 10/10 · control 7/7 · desktop 12/12 · **desktop-dom 全部通过** · package 16/16 |
| `windows-smoke.ps1` | 同上 | `SMOKE_EXIT=0`，8 步全 OK，含「中文 + 空格路径安装 → purge --version = 3.1.4」 |
| `test/win/run-engine.ps1` | 同上 | `ENGINE_OK`：apply 退出 0 · C01/C07/C09 落地 · verify L1 通过 · revert 后三个文件 SHA256 与原件一致 |
| 真实 Hermes 安装 | `G:\hermes\hermes-agent` | `purge status` 31/31 applied · `verify --level=2` 通过 · `doctor` 健康（shim 22 条「宿主无此属性」单列跳过，不计失败） |

同一轮修掉的 Windows-only 问题（都在真实机器上复现过）：

- `install.sh` 在 Git Bash 里 `ln -s` 退化成「复制」→ `~/.hermes-purge` 是旧副本；现在用 `mklink /J` 目录联接，`--relink` 可重建
- `.cmd` 里写中文路径被 ASCII 编码毁成 `G:\????` → 改成 `%~dp0` 启动器 + UTF-8 路径文件
- AST 层 `bad-helper-output`（`.bat` 代理 spawn EINVAL / cp936 乱码）→ `spawnAny` + `PYTHONUTF8`
- `desktop-dom` 写死 `/Users/supre/...` 的 jsdom → 改成按候选列表找（本仓 devDep 也行），Windows 上终于不是「跳过」
- `test/win/run-engine.ps1` 与 `run-smoke.ps1` 写死 `C:\purge-test` → 改成自建临时树/相对路径，任何 Windows 机器可跑
- `.ps1` 缺 UTF-8 BOM → 新增 `test/setup.js` 守卫：仓库里每个 `.ps1` 必须带 BOM

### 2026-11-23 实测记录

| 项 | 环境 | 结果 |
|---|---|---|
| 工具链全量 | Win11 ARM 26H1 build 26300 · Node v22.11.0 · Python 3.12.8（embeddable） · VirtualBox 7.2.22 | `SMOKE_EXIT=0`：smoke 41/41 · v2 30/30 · dsh 33/33 · setup 12/12 · bench 16/16 · package 16/16（**无跳过**） |
| 补丁引擎 | 同上，`tools/approval.py`（5971 行）+ `agent/tool_guardrails.py` + `acp_adapter/edit_approval.py` 取自 `git show HEAD:` 的 pristine 版本 | `apply` 改写 17 · `verify --level=1` 4 项通过 · `revert` 后三个文件 **SHA256 全部与原件一致** |

### 只有真机会暴露、已修的问题（11 月）

1. `.ps1` 缺 UTF-8 BOM → PS 5.1 按 ANSI 读中文注释，把后文吃进字符串（同一天遇到两次）
2. PS 5.1 会吃掉传给原生程序的参数里的双引号 → `node -p '…split(".")[0]'` 变成 `split(.)[0]`
3. `node … | Select-Object -First N` 提前关管道 → `$LASTEXITCODE` 变 `-1`
4. NTFS mtime 粒度粗 → 「同长度改写」用 size/mtime 检测不到（改为小文件算 sha256）
5. `python -S -c` 在 Windows 上不保证把 cwd 放进 `sys.path` → 埋点驱动找不到 `agent` 包

### 当时仍未验证（已由 2026-12-27 记录解决）

- Windows **x64** —— 已实测（2026-12-27）
- Windows 上的**真实 Hermes 安装** —— 已实测（1.0.6，PM 布局，2026-12-27）
- DSH 宿主（只有夹具）—— 仍未验证
