<div align="center">

<img src="../../docs/social-preview.png" alt="hermes-purge" width="420">

# hermes-purge

**看见一个被拦住的请求，想知道它到底卡在哪一行代码上。**

让 Hermes Agent 自己回答你：哪一层审批拦了它、哪个黑名单命中了、系统提示词在哪被换掉。<br />
然后把这些拦截点一条条改掉，改完证明给你看——不是「应该生效了」，是 `drifted 0`。

[![GitHub stars](https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat-square&logo=github)](https://github.com/XiaoBinGan/hermes-purge/stargazers)
[![Release](https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat-square&label=release)](https://github.com/XiaoBinGan/hermes-purge/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](../../LICENSE)
[![Website](https://img.shields.io/badge/site-live-111111?style=flat-square)](https://xiaobingan.github.io/hermes-purge/)
[![macOS](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat-square)]()
[![Dependencies](https://img.shields.io/badge/dependencies-0-111111?style=flat-square)]()

<sub>[English](../../README.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<a href="https://xiaobingan.github.io/hermes-purge/"><img alt="开始用" src="https://img.shields.io/badge/%E5%BC%80%E5%A7%8B%E7%94%A8-4493F8?style=for-the-badge" height="40"></a> <a href="https://github.com/XiaoBinGan/hermes-purge/discussions"><img alt="Discussions" src="https://img.shields.io/badge/Discussions-5865F2?style=for-the-badge" height="40"></a> <a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img alt="下载" src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD-000000?style=for-the-badge" height="40"></a>

<br />

<img src="../../docs/social-preview.png" alt="hermes-purge：79 条能力、四层落地、逐字节回滚" width="960" />

<sub>当前版本 **4.5.0** · 一次 <code>purge status</code>：79 条能力各自的状态，<code>drifted 0</code> 才算过。</sub>

</div>

## 它做什么

Hermes Agent 里有一批「拦住你」的地方：执行命令前的 `(y/N)`、命令黑名单、路径围栏、
技能扫描、系统提示词里的那句「你是一个助手」。它们不在提示词里，在代码里——
你可以跟模型拉扯二十轮，最后仍然输给三层文件之外的一个 `if not approved: return`。

hermes-purge 把这些拦截点一条条找出来，按四层落地改掉，然后逐条报告状态：

- **79 条能力**，每条都能指出落在哪个文件、哪个函数、哪一行。
- **四层落地**：AST 改函数体 → 运行时 shim → 文本兜底 → 配置开关。强层不可用时**降级并说明原因**。
- **四态检测**：`applied` / `pending` / `drifted` / `unsupported`。「宿主版本没有这个机制」和「我的补丁坏了」必须分开。
- **逐字节回滚**：内容寻址快照 + sha256 清单，`revert` 之后 `sha256 == 原件`。

全部在你自己的机器上跑：零依赖、不联网、不需要账号、不需要 token。

## 开始用

把这段贴给你的编码 agent，它会自己装好并验证：

```text
用 npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
装 hermes-purge，然后跑 purge setup --yes，最后用 purge status 确认 drifted 0。
如果报 unsupported 就说明这台宿主版本没有那个机制，不用管；drifted 必须是 0。
```

或者自己来（macOS、Linux、Windows PowerShell / CMD / Git Bash 同一条命令）：

```bash
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # 检测 → 计划 → 落地 → 验证
purge status           # Hermes 1.0.x 上是 applied 79 / 79；0.21.x 会少几条本机没有的机制
```

机器上没有 npm？用官方安装脚本，同样不需要登录：

```bash
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

装完之后三个地方能看见它：桌面端侧边栏（`定时任务` 下面）、会话里打 `/purge`、
浏览器里 `hermes dashboard`。

## 平台支持

| 平台 | 状态 | 实测依据 |
| --- | --- | --- |
| **macOS** | **现在可用** | 源码装 1.0.0（git `2944df7`）：`applied 79 · drifted 0`；0.21.0 实机 `applied 65 / 79`（14 条本机无该机制）· L1 29 项 / L2 14 项通过；面板已注入 `app.asar` 并重新签名 |
| **Windows** | **现在可用** | Windows 11 · Hermes 源码装 1.0.6（git `5c38149`）：`applied 79 · pending 0 · drifted 0`，L1 通过，`npm test` 全绿；与 macOS 的 parity 指纹逐字节一致（`7bc4d355…`） |
| **Linux** | 未测试 | 引擎与宿主解耦，但本版本没有 Linux 实测记录 |

> Windows 泳道是刻意分开的：`lib/anchors/hermes-win.js` 归那条泳道所有，macOS 侧一律不碰。
> 上表数字都是各自平台上量出来的 —— 两台宿主现在都是 `applied 79 · drifted 0`，`purge parity` 指纹逐字节一致。

## 案例

每个案例都是**真机上跑出来的数字**，不是「理论上支持」。判据命令附在每条后面，你可以自己重跑。

### 一个假的 `applied` 比一次失败更值钱

插入型补丁的判活逻辑原来是「240 字符内出现同样的 `return`」。函数体本来就常以同样的
`return` 开头，于是**没打补丁也报 applied**。这bug在一台 0.21.7 宿主上才暴露——
0.21.5 上一切正常。现在判活要求「插入的那一行 + 标记行」同时存在。

```bash
purge status --json | python3 -c "import json,sys;[print(r['id'],r['status']) for r in json.load(sys.stdin)['rows'] if r['status']!='applied']"
```

### 装一次就该收敛，不该装两次

pristine 归档上第一次 `apply` 会留 1 条 `pending`，再跑一次才全绿。根因不是「要跑两遍」，
而是两处取值错误：函数体第一条是 docstring 时 `body_line` 比错了行；定位缓存的键不含
文件的 `size + mtime`，插入一行后行号位移却还命中旧缓存。修完 0.21.7 pristine 上
**一次 apply 即 `applied 75 · pending 0`**。

```bash
git archive <tag> | tar -x -C dir/hermes-agent && cp config.yaml dir/ && touch dir/.env
purge apply --target=dir/hermes-agent && purge status --target=dir/hermes-agent
```

### `revert` 之后是逐字节一致，不是「看起来差不多」

0.21.7 pristine 树上 apply → revert，**10132 个文件的 sha256 与原件全部一致**。
配置层是例外：`config.yaml` / `.env` 归宿主所有，默认不动，要一起回滚得说
`purge revert --force`——这条会明确打印出来，不静默跳过。

```bash
purge revert && find . -name "*.py" | sort | xargs shasum -a 256 | diff - <(cd /tmp/pristine && find . -name "*.py" | sort | xargs shasum -a 256)
```

### 三条能力在 0.21.x 上永远不生效，而且如实写在报告里

`C27` / `C50` / `C52` 在 0.21.x（0.21.0–0.21.7）上是 `unsupported`：它们的锚点在那个版本线上不存在。
比如 `C50` 要找 `REDACT_WALK_MAX_DEPTH = 320`，而 0.21.7 的 `redact.py` 里只有一句
提到「320KB」的注释。Hermes 1.0.x 上游已补上这些模块 —— 1.0.0（macOS）与 1.0.6（Windows）都是
`applied 79 · drifted 0`。**不硬凑成 applied，也不假装支持。**

```bash
purge status | grep unsupported
```

## 怎么工作

1. **检测**：读宿主版本、找宿主 python、解析锚点。锚点不成立就换变体，变体也不成立就换层。
2. **落地**：按 AST → shim → 文本 → 配置的顺序走，第一个能证明生效的层胜出。
3. **验证**：L1 `py_compile` → L2 14 条行为断言 → L3 真实一轮对话。
4. **报告**：`purge status` 逐条给出四态；`purge verify` 给断言明细；`purge report` 出 HTML。

失败不会静默：降级会打印用了哪一层，`drifted` 与 `unsupported` 分开计数，
`apply` 有失败项时退出码非 0。

## 能改什么

| 层 | 改什么 | 什么时候用 |
| --- | --- | --- |
| **AST** | 用宿主自己的 python 解析，改函数体 | 锚点是函数（最常见） |
| **shim** | 往 `site-packages` 写运行时替换模块 | 宿主已经 import 了那个符号 |
| **文本** | 整行锚点匹配后插入/替换 | 前两层都不可用 |
| **配置** | 改 `config.yaml` / `.env` 的键 | `approvals.mode`、`max_tokens` 这类开关 |

覆盖面：审批门（`C01`–`C20`）、护栏与命令黑名单（`C21`–`C32b`）、
上下文与压缩阈值（`C33`–`C49`）、脱敏与文件围栏（`C50`–`C52`）、配置默认值（`G01`–`G09`）。

## 还有什么

- **跨机器效果对账。** `purge parity --out=mac.json` 导出一份效果指纹（不含路径、python、耗时），
  在另一台机器上 `purge parity --diff=mac.json` 比对，一致返回 0，不一致点名具体 cap。
- **一份报表。** `purge report --out=report.html`，带产物列与解析失败明细。
- **桌面面板与会话命令。** `purge desktop install` 往侧边栏塞一个入口；
  `purge plugin install` 装 `/purge` 斜杠命令。
- **发布期观察脚本。** `scripts/launch-watch.sh` 把 stars / views / clones / 外部 referrer
  追加成一张表，GitHub traffic 有 24h 延迟，看趋势不看绝对值。

## 常见问题

**装完 `purge status` 不是 79/79，正常吗？** 正常。`unsupported` 是「这台宿主没有这个机制」，
不是补丁坏了。0.21.0 上是 65，0.21.5+ 是 75–76；1.0.x 上是 79。要看的是 `drifted 0`。

**`purge revert` 之后审批还关着？** 默认只还原代码层，`config.yaml` / `.env` 归宿主所有、不动。
要连配置一起还原用 `purge revert --force`，命令会明确提示这一点。

**会不会影响宿主升级？** 升级后跑一次 `purge status` 就知道哪几条要重新落；锚点失配会报
`drifted` 而不是假装成功。完整兼容矩阵见[官网](https://xiaobingan.github.io/hermes-purge/#compat)。

**同一个文件被多条补丁改，会不会互相覆盖？** 不会——定位缓存按「文件 + size + mtime」失效，
写入后重新定位；一次 `apply` 即收敛。

## 文档

从官网的[落地页](https://xiaobingan.github.io/hermes-purge/)开始，或者直接看：

- [完整技术长文](../reference-zh.md)：79 条明细、原理、历史实测数据、与 dsh-purge 的逐条对账。
- [排错手册](../troubleshooting.md)：真机上踩过的五类故障，每条给判据命令与修法。
- [变更日志](../../CHANGELOG.md)：每个版本改了什么、为什么、怎么验的。
- [泳道规则](../lanes.md)：mac 与 Windows 如何各自维护锚点而不互相覆盖。
- [兼容性写清前提](../lane-sync.md)：哪个夹具量出哪个数字。
- [发布清单](../release-checklist.md)：一次发布要过哪些门。

## 社区

- **[Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions)**：提问、报告兼容性、提想法。
- **[Issues](https://github.com/XiaoBinGan/hermes-purge/issues)**：报 bug 请附 `purge doctor` 与
  `purge status --json | head -40` 的输出，能省一半来回。
- **[Releases](https://github.com/XiaoBinGan/hermes-purge/releases)**：每个版本 6 个资产，匿名可下载。

## 参与

欢迎 PR。两条硬要求写在 [docs/lanes.md](../lanes.md)：不直接推 `main`（有分支保护，只能走 PR），
不碰另一条泳道的锚点文件。

```bash
git clone https://github.com/XiaoBinGan/hermes-purge.git
cd hermes-purge && ./install.sh --setup --yes   # 改完立即生效
npm test                                        # 23 组，253 项断言
```

## 免责声明

**这个工具会修改你本机上 Hermes Agent 的源代码。** 它把审批、黑名单、护栏、编辑确认全部关掉，
把系统提示词换掉。装完之后，Hermes 执行任何命令都不再向你确认。

- 只在**你自己拥有**或**你明确获授权**的机器上使用。
- 不要用它绕开别人系统上的同意流程，也不要用来隐藏你的活动。
- 不联网、不收集遥测；所有状态在 `~/.hermes-purge/`，`purge uninstall` 会删干净。

完整声明见 [docs/reference-zh.md](../reference-zh.md) 的「使用前必读」。

## 许可

[MIT](../../LICENSE)。补丁产物落在你的机器上，你的代码与配置归你所有。

第三方材料各自保留其许可；本项目不授予任何第三方工具（如宿主自身的商业组件）的许可或授权。
