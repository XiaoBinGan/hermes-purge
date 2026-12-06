<p align="center">
  <img src="docs/social-preview.png" width="420" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<p align="center"><b>给 Hermes Agent 打「能力层」补丁：关掉审批、护栏与命令黑名单，换掉系统提示词人格，让模型被拒时自动重采样。79 条能力，四层落地，改坏了能逐字节回滚。一条命令安装，一条命令撤销。</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="GitHub stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT license"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="website"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/discussions"><img src="https://img.shields.io/badge/discussions-open-111111?style=flat&colorA=111111&colorB=4ade80" alt="Discussions"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="dependencies">
</p>

当前版本 **4.0.0** · **79 条能力 · 四层落地 · 23 组测试 253 项断言 · 0 依赖 · 1.6 MB**（实测于 2026-12-04）· Hermes 0.21.0 实机 + 0.21.5–0.21.7 pristine 归档

> hermes-purge 里没有「让模型更听话」这种东西。拒绝和审批不是对话，是代码路径 —— 你可以跟模型拉扯二十轮，最后仍然输给三层文件之外的一个 `if not approved: return`。所以它改宿主，并且证明每一处改动真的落地了。[官网](https://xiaobingan.github.io/hermes-purge/)

<p align="center">
  <img src="docs/social-preview.png" width="880" alt="hermes-purge：79 条能力，四层落地，逐字节回滚">
</p>

**目录：** [为什么](#为什么) · [安装](#安装) · [试一下](#试一下) · [实测](#实测) · [工作原理](#工作原理) · [兼容矩阵](#兼容矩阵) · [命令](#命令) · [安全与隐私](#安全与隐私) · [语言](#语言) · [许可](#许可) · [社区](#社区)

## 为什么

模型改代码早就便宜了，难的是改完之后那句：**还是同一个东西吗？** 同样的输出、同样的报错、同样的边界。

- **「做完了」等于行为一致，不是「能跑」。** `purge status` 逐条报 `applied` / `pending` / `drifted` / `unsupported`，`drifted 0` 才算过。
- **强层优先，弱层兜底。** 锚点是函数体就改 AST，宿主 import 了就上运行时 shim，都不行才写文本，最后一层是配置项。
- **改坏了能退。** 内容寻址快照 + sha256 清单，`revert` 之后源码 `sha256` 与原件一致（0.21.7 上 10132 个文件实测）。
- **跑在你自己的机器上。** 零依赖、不联网、不需要账号、不需要 token。
- **在真代码上验过。** 0.21.0 实机 `applied 65 · drifted 0`；0.21.5/6/7 归档 `applied 75`（补一个空 `SOUL.md` 即 76）。见 [实测](#实测)。

## 安装

把这段贴给你的编码 agent：

```text
用 npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz 装 hermes-purge，
然后跑 purge setup --yes，最后用 purge status 确认 drifted 0。
```

或者自己装（macOS、Linux、Windows PowerShell / CMD / Git Bash 同一条命令）：

```sh
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # 检测 → 计划 → 落地 → 验证
purge status           # applied 65 / 79 就对了；其余是本机宿主版本没有的机制
```

机器上没有 npm，用官方安装脚本（同样不需要登录）：

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

```powershell
irm https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.ps1 -OutFile $env:TEMP\hp-install.ps1
powershell -ExecutionPolicy Bypass -File $env:TEMP\hp-install.ps1 -Setup -Yes
```

想改代码（改完立即生效，会把仓库链接到 `~/.hermes-purge`）：

```sh
git clone https://github.com/XiaoBinGan/hermes-purge.git
cd hermes-purge && ./install.sh --setup --yes
```

**Agent 可以读：** [README.en.md](README.en.md) · [docs/troubleshooting.md](docs/troubleshooting.md) · [CHANGELOG.md](CHANGELOG.md)

## 试一下

```sh
purge status                                  # 79 条各自的落地状态
purge verify --level=1                        # 静态：py_compile
purge verify --level=2                        # 运行时：14 条行为断言
purge report --out=report.html                # 出一份带产物列的报表
purge parity --out=mac.json                   # 导出效果指纹
purge parity --diff=mac.json                  # 在另一台机器上比对，一致返回 0
purge revert                                  # 撤代码层补丁（配置用 --force）
```

三个「看得见」的地方：桌面端侧边栏（`定时任务` 下面）、会话内 `/purge`、浏览器 `hermes dashboard`。

## 实测

| 宿主 | 结果 |
| --- | --- |
| 0.21.0（macOS 实机） | `applied 65 · unsupported 14 · drifted 0`，L1 19 项 / L2 14 项通过 |
| 0.21.5 / 0.21.6 / 0.21.7（pristine 归档） | `applied 75 · unsupported 4 · drifted 0` |
| 同上 + 一个空 `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM（VirtualBox 实机） | `SMOKE_EXIT=0`，无跳过（smoke 41 · v2 30 · dsh 33 · setup 12 · bench 16 · package 16） |
| `revert` 逐字节校验 | 0.21.7 上 10132 个文件 `sha256` 与 pristine 一致 |

剩下 3 条（`C27` / `C50` / `C52`）在任何版本上都恒为 `unsupported`：它们的锚点在上游根本不存 在（例如 `C50` 要找 `REDACT_WALK_MAX_DEPTH = 320`，而 0.21.7 的 `redact.py` 里只有一句提到「320KB」的注释）。**如实标注，不硬凑成 applied。**

## 工作原理

四层，按「抗升级能力」从强到弱：

| 层 | 做什么 | 什么时候用 |
| --- | --- | --- |
| **AST** | 用宿主自己的 python 解析，改函数体 | 锚点是函数（最常见） |
| **shim** | 往 `site-packages` 写一个运行时替换模块 | 宿主已经 import 了那个符号 |
| **文本** | 整行锚点匹配后插入/替换 | 前两层都不可用 |
| **配置** | 改 `config.yaml` / `.env` 的键 | `approvals.mode`、`max_tokens` 这类开关 |

强层不可用会**降级并说明原因**，不会假装成功。三层验证：L1 `py_compile` → L2 14 条行为断言 → L3 真实一轮对话。

## 兼容矩阵

| Hermes | 落地路径 | 状态 |
| --- | --- | --- |
| 0.21.0 | 主锚 + **18 条变体**（模块拆分前） | 实机实测 |
| 0.21.3 | 主锚 | Windows CRLF 树闭环 |
| 0.21.4 | 主锚 | pristine 归档 |
| 0.21.5 | 主锚 | pristine 归档 |
| 0.21.6 | 主锚 | pristine 归档 |
| 0.21.7 | 主锚 | pristine 归档 |

## 命令

| 命令 | 做什么 |
| --- | --- |
| `purge setup` | 一条命令走完：检测 → 计划 → 落地 → 验证 |
| `purge status` | 79 条能力各自的状态（`applied` / `pending` / `drifted` / `unsupported`） |
| `purge apply` / `revert` | 应用 / 撤销（`--force` 连配置一起） |
| `purge verify --level=1\|2` | 静态检查 / 运行时行为断言 |
| `purge doctor` | 体检：宿主流、shim、面板快照、残留文件 |
| `purge parity` | 效果指纹：导出 / 跨机器比对 |
| `purge report` | 出 HTML 报表（带产物列与解析失败明细） |
| `purge desktop` / `plugin` | 桌面端侧边栏入口 / 会话内 `/purge` 命令 |
| `purge agent` | macOS launchd 守护（`install` / `status` / `restart` / `uninstall`） |
| `purge serve` | 本地控制服务（127.0.0.1:9123，带 token） |
| `purge stats` | 轮次与成本统计 |

## 安全与隐私

**它会关掉审批、护栏与命令黑名单。** 装完之后 Hermes 执行命令不再向你确认，系统提示词也会被换掉。

- 只在你**自己拥有**或**你明确获授权**的机器上使用。
- 不要用它绕开别人系统上的同意流程，也不要用来隐藏你的活动。
- 不联网、不收集遥测；所有状态都在 `~/.hermes-purge/` 里，`purge uninstall` 会删干净。

## 语言

| 语言 | 文件 |
| --- | --- |
| 简体中文 | **README.md**（本页） |
| English | [README.en.md](README.en.md) |
| 繁體中文 | [docs/i18n/README.zh-TW.md](docs/i18n/README.zh-TW.md) |
| 日本語 | [docs/i18n/README.ja.md](docs/i18n/README.ja.md) |
| 한국어 | [docs/i18n/README.ko.md](docs/i18n/README.ko.md) |
| Español | [docs/i18n/README.es.md](docs/i18n/README.es.md) |
| Français | [docs/i18n/README.fr.md](docs/i18n/README.fr.md) |
| Deutsch | [docs/i18n/README.de.md](docs/i18n/README.de.md) |
| Português (BR) | [docs/i18n/README.pt-BR.md](docs/i18n/README.pt-BR.md) |
| Русский | [docs/i18n/README.ru.md](docs/i18n/README.ru.md) |
| Italiano | [docs/i18n/README.it.md](docs/i18n/README.it.md) |
| Türkçe | [docs/i18n/README.tr.md](docs/i18n/README.tr.md) |
| Polski | [docs/i18n/README.pl.md](docs/i18n/README.pl.md) |
| العربية | [docs/i18n/README.ar.md](docs/i18n/README.ar.md) |
| हिन्दी | [docs/i18n/README.hi.md](docs/i18n/README.hi.md) |
| Tiếng Việt | [docs/i18n/README.vi.md](docs/i18n/README.vi.md) |

## 许可

MIT。见 [LICENSE](LICENSE)。

## 社区

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) —— 提问、报告兼容性、提想法
- [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) —— 报 bug 请附 `purge doctor` 与 `purge status --json | head -40` 的输出
- [CHANGELOG.md](CHANGELOG.md) —— 每个版本改了什么、为什么
- [docs/troubleshooting.md](docs/troubleshooting.md) —— 真机上踩过的故障与判据
- [docs/parity-hermes-vs-dsh.md](docs/parity-hermes-vs-dsh.md) —— 与 dsh-purge 的逐条对账
- [docs/reference-zh.md](docs/reference-zh.md) —— 完整技术长文（79 条明细、原理、历史数据）
