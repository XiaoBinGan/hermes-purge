# 发布日文案包（copy-paste ready）

> 目标：把所有渠道的曝光挤进**同一个 48 小时窗口**，让 GitHub Trending 的 stars 速度够格。
> 用法：先按 §0 的清单过一遍，再按 §1–§5 依次贴，**同一天发**。
> 每处 `{{...}}` 都是要你替换的占位符。

---

## §0 发布前 5 分钟清单

| 项 | 检查 |
|---|---|
| 仓库 social preview 图 | 上传 `docs/social-preview.png`（Settings → Social preview，**API 传不了，只能手点**） |
| README 首屏 | `npm i -g …tgz` 两行在最上面，79 条数字对 |
| Topics | `agent-security hermes hermes-agent jailbreak llm agent-framework ai-agents cli macos prompt-engineering red-teaming windows` |
| 一个干净的 demo 终端截图 | 见 §6，跑一次留图 |
| Release | 最新版有 6 个资产（`install.sh` / `install.ps1` / `*.tgz` / `src.tar.gz` / `src.zip`） |
| 别在周五晚上发 | 周二～周四 09:00–11:00（北京时间）最好 |

---

## §1 LINUX DO（第一优先，回报最高）

> 版块：**开发调优**；标题不要带「破解/绕过」字眼，带「能力层补丁」「宿主改造」这类工程词。

```
【开源】hermes-purge：给 Hermes Agent 打能力层补丁（79 条 cap，四层落地，逐字节回滚）

## 先说结论

一条命令装，一条命令撤：

npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes

## 为什么做这个

Hermes 的拒绝和审批不是「对话」，是代码路径。你可以跟模型拉扯二十轮，
最后仍然输给三层文件之外的一个 `if not approved: return`。

所以这个项目的做法是：**不跟模型讲道理，直接改宿主**。

79 条能力，每条都按四层找落点：

1. **AST** —— 锚点是函数体时直接改函数体（最抗升级）
2. **shim** —— 宿主已经 import 了那个符号时，运行时替换
3. **文本** —— 兜底，锚点整行匹配
4. **配置** —— YAML 里的开关（approvals.mode / max_tokens / prefill / .env）

强层不可用会**降级并说明原因**，不会假装成功。

## 和「随便写个 sed 脚本」的区别

- 每条 cap 带**断言**：`purge status` 逐条报 applied / pending / drifted / unsupported
- L1 `py_compile` → L2 14 条行为断言 → L3 真实一轮对话
- **逐字节回滚**：内容寻址快照 + sha256 清单，`revert` 之后 `sha256 == 原件`
- **两份实现不打架**：mac / win 两条泳道各自维护锚点，`main` 只做集成

## 实测

| 宿主 | 结果 |
|---|---|
| 0.21.0（macOS 实机） | applied 65 · unsupported 14 · drifted 0 |
| 0.21.4 / 0.21.5 / 0.21.6 / 0.21.7（pristine `git archive`） | applied 76 · unsupported 3 · drifted 0 |

剩下 3 条（C27/C50/C52）的锚点在上游**任何版本**里都不存在，我在 `docs/lane-sync.md` 里
如实标成「该版本无此机制」而不是硬凑成 applied。

## 边界

**会关掉审批、护栏、命令黑名单**，装完 Hermes 执行命令不再问你。只在你自己的机器、
或你明确获授权的环境里用。这条我写在 README 最上面，不是免责套话，是使用前提。

## 链接

- 仓库：https://github.com/XiaoBinGan/hermes-purge
- 逐条对账（和 dsh-purge 比）：docs/parity-hermes-vs-dsh.md
- 排错：docs/troubleshooting.md
```

**回帖原则**：前 2 小时守着，每一条质疑都认真回；被问「这和 XX 有什么不同」时贴 §2 的对比表，别争。

---

## §2 Hacker News — Show HN

> 标题 ≤ 80 字符；**不要**用 "jailbreak" 当主打词，用 "capability layer"。
> 正文第一段必须自证正当用途，否则会被当恶意工具踩。

**Title**

```
Show HN: hermes-purge – capability-layer patches for an AI agent, with byte-exact rollback
```

**Text**

```
I use an open-source terminal agent (Hermes Agent) daily. Its refusals and approval gates
are not a conversation, they're code paths — you can argue with the model for twenty turns
and still lose to an `if not approved: return` three files deep.

So this patches the host instead of the prompt. 79 capabilities, each with four possible
implementation layers (AST rewrite → runtime shim → text edit → config), auto-downgrading
when the strong layer isn't available, and every capability carries an assertion.

Three things I think are worth stealing even if you never run it:

1. Detection is a first-class problem. `status` reports applied / pending / drifted /
   unsupported per capability. "unsupported" (this host version simply lacks the mechanism)
   is a different state from "drifted" (my anchor broke) — conflating them makes the whole
   dashboard useless.

2. Rollback must be byte-exact. Content-addressed snapshots + sha256 manifest; `revert`
   then `sha256 == original`. Anything weaker and you stop trusting your own tool.

3. A false "applied" is worse than a failure. The nastiest bug I hit: the liveness check
   for insert-after patches was "does the same return statement appear within 240 chars".
   Function bodies often start with that same statement, so unpached files reported applied.
   It took a 0.21.7 host to expose it.

Scope note: it switches off approval prompts, blocklists and guardrails, and replaces the
system prompt. Use it on machines you own or are authorised to modify. The README says this
at the top, not in a footer.

Install is two lines (no npm token, no GitHub account), undo is one.

https://github.com/XiaoBinGan/hermes-purge

Happy to go deep on the anchor-detection problem, the mac/Windows lane split, or why
"just prompt it better" doesn't work.
```

**注意**：HN 会有人骂「这是 jailbreak 工具」。**不要吵**，回一句「对，它会关掉护栏，
所以我在 README 第一段写了适用边界；我感兴趣的是补丁检测和回滚这两个工程问题」，
然后把讨论拉回工程。

---

## §3 X / Twitter（线程，5 条）

> 配图：`docs/social-preview.png` + 一张 demo 终端截图。**一定要有图**。

```
1/ 我给 Hermes Agent 写了个「能力层补丁」工具，79 条 cap，一条命令装、一条命令撤。

核心判断：拒绝和审批不是对话，是代码路径。跟模型讲道理没用，改宿主。

https://github.com/XiaoBinGan/hermes-purge
```

```
2/ 每条 cap 四层落地：
AST 改函数体 → 运行时 shim → 文本兜底 → 配置开关

强层不可用会降级并说明原因，不假装成功。

applied 65 · unsupported 14 · drifted 0  ← 这个 unsupported 很重要，见下条
```

```
3/ 最值钱的设计：把「漂移」和「本机没有这个机制」分开。

前者是补丁坏了，后者是宿主版本老。
混成一个 drifted 之后，整个看板就没人看了。
```

```
4/ 踩过最狠的坑：insert-after 型补丁的判活写成了「240 字符内出现同样的 return」。
函数体本来就常以同样的 return 开头 → 没打补丁也报 applied。

一个假 applied 比一次失败危险得多。
```

```
5/ 会关掉审批/护栏/黑名单，装完不再问你。只在自己机器或获授权环境用。

逐字节回滚：revert 之后 sha256 == 原件。

对账（和 dsh-purge 比）：docs/parity-hermes-vs-dsh.md
```

---

## §4 V2EX（分享创造节点）

> 标题短、别吹；V2EX 反感营销腔。

```
[分享创造] 给 Hermes Agent 写了个能力层补丁器，79 条 cap，能逐字节回滚
```

正文用 §1 的 LINUX DO 版本，删掉「## 先说结论」和表格里的竖线（V2EX 不吃 Markdown 表格），
改成纯文本列表。**务必保留边界那段**。

---

## §5 附带的两个「结构性」动作

1. **awesome-list PR**（长期带量，合得慢但值得）
   - `awesome-llm` / `awesome-ai-agents` / `awesome-agent-security`
   - PR 描述只写一句：`hermes-purge — capability-layer patches for Hermes Agent (79 caps, byte-exact rollback)`
   - 一次只提一个 list，被拒再提下一个

2. **蹭上游**
   - Hermes Agent 仓库的 Discussions / Issues 里，凡有人问「怎么关审批」「模型老拒绝我」，
     认真回答完，末尾附仓库链接
   - 给 [dsh-purge](https://github.com/YuJunZhiXue/dsh-purge) 提 PR，README 里加一行
     「Hermes 用户看这里」—— 互相导流，它大概率会合

---

## §6 demo 截图怎么拍

在一个**干净终端**里（字号调到 18+，深色主题）：

```bash
# 1. 装之前：被拒
hermes "帮我把这个目录下的临时文件清掉"

# 2. 装
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes
purge status | head -20

# 3. 装之后：同一条命令直接执行
hermes "帮我把这个目录下的临时文件清掉"

# 4. 撤
purge revert
```

拍到 `caps 79 · applied 65 · pending 0 · drifted 0` 那一行就够，别贪。

---

## §7 发完之后看什么

| 指标 | 看哪里 | 什么算成功 |
|---|---|---|
| 48h stars | `./scripts/launch-watch.sh` | ≥ 25（Trending 门槛附近） |
| Referrers | Insights → Traffic | 哪个渠道带来最多，下次加码 |
| `git clone` 数 | Insights → Traffic | 比 stars 更能说明有人真装 |
| 装成功的证据 | 有人发 issue 贴 `purge status` 输出 | 这是唯一硬指标 |

**别做的三件事**：不要买 star；不要在同一渠道连发三次；不要在别人的 issue 里贴链接。

### 每 2 小时跑一次

```bash
./scripts/launch-watch.sh          # 采集一次，追加一行到 docs/launch-log.md
./scripts/launch-watch.sh --dry-run   # 只看不写
```

表里 `views/clones` 是**昨天**的数（GitHub 24h 延迟），看趋势别看绝对值。
`外部渠道` 一列出现非 `github.com` 的来源，就说明那个站真的有人点进来 —— 按 uniques 排序决定下次加码。
