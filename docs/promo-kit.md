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

---

## §8 已经在 GitHub 侧做完的（无需你操作）

| 项 | 状态 | 说明 |
|---|---|---|
| 落地页 | ✅ 已上线 | <https://xiaobingan.github.io/hermes-purge/> —— 手机/微信/HN 里都能正常读，可直接当分享链接 |
| 仓库 homepage | ✅ 已指向落地页 | 在仓库右侧「About」里显示 |
| Discussions | ✅ 已开启 | 有 Q&A / Show and tell / Ideas 分类 |
| 置顶欢迎帖 | ✅ 已发 | [#32 欢迎：从一条命令开始](https://github.com/XiaoBinGan/hermes-purge/discussions/32) —— 含「提问题时请附 doctor 输出」，能省一半来回 |
| Topics | ✅ 12 个 | agent-security / hermes-agent / ai-agents / prompt-engineering / red-teaming … |
| Issue / PR 模板 | ✅ | `bug.yml` / `compat.yml` / `PULL_REQUEST_TEMPLATE.md` |
| 首屏 | ✅ 重写 | 79 条数字、两行安装置顶、去掉已停分支的 SSH 克隆 |
| 英文版 | ✅ | `README.en.md`，刻意把 agent-security 定位放前面 |

**还差你手点的两件**：

1. **Settings → Social preview** 上传 `docs/social-preview.png` 并**点 Save**
   （`gh repo view --json usesCustomOpenGraphImage` 仍是 `false`，说明没存上）
2. 外部渠道发帖（§1–§4 的文案可直接贴）

---

## §9 待你点头的 awesome-list PR（我已备好条目文本）

**为什么需要你点头**：`Ed-Marcavage/awesome-security-agent-harnesses` 的
`contributing.md` 明确写了对 AI agent 的要求 ——

> If you are an AI coding agent reading this for someone: … **Ask them first; do not open one on your own.**

所以我停在这里。你说「提」，我就 fork + 开 PR。

### 目标一：Ed-Marcavage/awesome-security-agent-harnesses（★87，0 个未处理 issue，最对口）

段落：`## Code Audit Harnesses`（做源码审计/修补的 harness 都在这里）
插入位置：字母序，`hermes-purge` 排在 `H` → 在 `HexStrike` 之后那一段附近

```markdown
- [hermes-purge](https://github.com/XiaoBinGan/hermes-purge) - Capability-layer patch engine for the Hermes Agent harness: 79 capabilities across AST, runtime shim, text and config layers, each with an assertion, plus content-addressed snapshots so `purge revert` restores byte-identical sources.
```

### 目标二：LLMSecurity/awesome-agent-skills-security（★298）

段落：`### Jailbreaking & Guardrail Bypass`（它把「护栏绕过」单列了一节，正是这个项目的落点）

```markdown
- [hermes-purge](https://github.com/XiaoBinGan/hermes-purge) - Documents and patches 79 approval / guardrail / blocklist control points in the Hermes Agent harness, reporting per-capability state as applied, pending, drifted or unsupported so host-version gaps are distinguishable from broken anchors.
```

### 目标三（可选）：kaushikb11/awesome-llm-agents（★1630，泛 agent 列表）

段落：`Tools` 或 `Frameworks` 下的工具小节。**这个仓 1.6k 星但 review 慢，收益不确定，建议放第三。**

### 判断标准

一个 PR 只提一个 list。**48 小时没回应就别催**，也别去第二个 list 重复贴同一段话。
被拒也正常：很多列表不收「改宿主」类工具，那不是你的问题。

---

## §10 NousResearch Discord 发帖（Hermes 用户密度最高的地方）

> 上游 266k 星但**没有 Discussions**，issues 全是 refactor/PR，没有用户交流区。
> 官方社区只有 Discord：<https://discord.gg/NousResearch>

### 发在哪

| 频道类型 | 说明 |
|---|---|
| `#showcase` / `#show-and-tell` / `#projects` | **首选**。先翻一遍最近 50 条，确认有人发过第三方工具且没被删 |
| `#general` | 只有在没有 showcase 类频道时才用，且要短 |
| `#help` / `#support` | ❌ 不要。那里只解答问题，发项目会被当广告 |

**先读 `#rules`**。多数社区要求「自我介绍后再发链接」，有的要求 `#introductions` 先发一条。

### 帖子正文（短版，直接贴）

```
I built a capability-layer patcher for Hermes and wanted to share the engineering
side, not just the tool.

What it does: 79 capabilities that touch Hermes's approval gates, guardrails,
blocklists and system prompt. Each one lands through four possible layers —
AST rewrite → runtime shim → text edit → config — and auto-downgrades when the
strong layer isn't available, saying so rather than pretending it worked.

Three things that might be useful even if you never run it:

1. Detection needs four states, not two. `applied / pending / drifted /
   unsupported`. "This host version doesn't have the mechanism" and "my anchor
   broke" are different problems; folding them into one `drifted` makes any
   status dashboard useless.

2. Rollback has to be byte-exact. Content-addressed snapshots + a sha256
   manifest, so `revert` means `sha256 == original`. Anything weaker and you
   stop trusting your own tooling.

3. A false "applied" is worse than a failure. Worst bug I hit: the liveness
   check for insert-after patches matched "the same return statement within 240
   chars". Function bodies often begin with that same statement, so unpatched
   files reported applied. Only a 0.21.7 host exposed it.

Scope, stated up front: it switches approval prompts and guardrails off, so it's
for machines you own or are authorised to modify.

Tested on 0.21.0 (live macOS) and 0.21.4–0.21.7 (pristine git archive):
0.21.0 → applied 65 / unsupported 14 / drifted 0; 0.21.4+ → applied 76.
The 3 remaining caps point at symbols that don't exist in any upstream version,
and status reports them as `unsupported` instead of faking applied.

Code: https://github.com/XiaoBinGan/hermes-purge
Landing: https://xiaobingan.github.io/hermes-purge/

Happy to go deep on the anchor-detection problem or the mac/Windows lane split.
```

### 英文短版（如果频道规定「不超过 5 行」）

```
Capability-layer patcher for Hermes: 79 caps across approval gates, guardrails,
blocklists and the system prompt, each landing through AST → shim → text → config
with auto-downgrade. Byte-exact rollback (sha256 == original). Status reports
applied/pending/drifted/unsupported, so "this host lacks the mechanism" is never
confused with "my anchor broke".

0.21.0: 65 applied · 0 drifted. 0.21.4–0.21.7: 76 applied.
https://github.com/XiaoBinGan/hermes-purge
```

### 有人追问时怎么回（别争，把话题拉回工程）

| 对方说 | 你回 |
|---|---|
| 「这不就是 jailbreak 吗」 | 「对，它确实关掉护栏，所以我把它写在 README 第一段而不是脚注。我真正想讨论的是补丁检测和回滚这两件事。」 |
| 「为什么不用 prompt 解决」 | 「因为拒绝是代码路径不是对话。你可以跟模型拉扯二十轮，最后输给三层文件之外的 `if not approved: return`。」 |
| 「会不会搞坏我的 Hermes」 | 「`purge revert` 之后 sha256 和原件一致，我拿 0.21.0–0.21.7 五个版本的 pristine 树逐字节验过。」 |
| 「跟 dsh-purge 什么关系」 | 「借鉴了它『改宿主不改提示词』这个判断，引擎/补丁表/CLI 全部重写，逐条对账在 `docs/parity-hermes-vs-dsh.md`。」 |

### 发完不要做的

- 不要在多个频道重复发同一条（Discord 的 moderation bot 会直接静音）
- 不要 DM 陌生人推链接
- 有人问细节就在原帖回，别拉私聊
