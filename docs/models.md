# 模型与端点清单（2026-12-14 实测记录）

> 这份表是**当时的状态快照**，不是长期结论。端点会欠费、会被限流、会被关掉；换模型用
> `scripts/switch-model.sh`，换完用 `--probe` 确认它真的活着。

## 一、Hermes 侧已配置的 provider

`~/.hermes/config.yaml` 里现存两个 provider（`switch-model.sh --list` 的输出）：

| provider | base_url | key 前缀 | 默认模型 | 探测结果 |
|---|---|---|---|---|
| `api.babelark.ai` | `https://api.babelark.ai/v1` | `sk-Ke8tiJB…` | `glm-5.2` | **HTTP 503 / 403** —— 额度用尽（`used $101.16 of $100.00 today`） |
| `qwen-flash-8899` | `http://100.100.152.243:8899/v1` | `083a3d319c…` | `qwen3.8-flash-next-q2_0` | **HTTP 000** —— 私有地址不可达 |

当前生效（`model:` 段）：`base_url=https://api.babelark.ai/v1` · `default=deepseek-flash` ·
`provider=api-babelark-ai` · `key_env=HERMES_CUSTOM_API_BABELARK_AI_API_KEY`

> 结论：**两个都不能用**。babelark 是账单问题（当天额度耗尽），qwen 是网络不可达。

## 二、DeepSeek Harness 侧可用的模型目录（仅记录，未接入 Hermes）

Harness 自己通过「免费模型目录」取模型（`~/.dsh/our-free-model/catalog.json`），
**这套凭据不落在可读位置**（不在环境变量、不在 `~/.dsh` 配置文件、不在 keychain），
所以无法直接搬给 Hermes 用。以下仅作记录，后续接入再看。

### 目录 entries（11 个）

```
mimo-v2.6-flash-free      deepseek-v4.1-flash-free   glm-5.3-flash-free
longcat-2.5-free          iceman-free                inkling-2-small-free
beam-free                 flint-40b-free             nemotron-3.5-super-vl-free
nemotron-3.5-lightning-free                          minimax-m3.1-flash-free
```

### kilo 通道（11 行，均为 `wire=chat`）

| 模型 id | 上下文 |
|---|---|
| `kilo-auto/free` | 256k |
| `nvidia/nemotron-3.5-super-vl:free` | 1M |
| `stealth/glyph-cluster` | 256k |
| `thinkingmachines/inkling-2-small:free` | 1M |
| `liquid/lfm-3-1.7b:free` | 262k |
| `dots-studio/dots-3-note-preview:free` | 512k |
| `nvidia/nemotron-3.5-lightning:free` | 1M |
| `cohere/north-mini-code:free` | 256k |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | 1M |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | 256k |
| `openrouter/free` | 200k |

## 三、本机其它端口（探测过，都不是 LLM 入口）

| 端口 | 结果 | 说明 |
|---|---|---|
| 18100 / 18299 | `/v1/models` 404，`/api/ready` 404 | Harness 辅助服务，非 OpenAI 兼容 |
| 18300 | `/v1/models` → `{"data":[{"id":"stub-1"}]}` | 桩服务，不能对话 |
| 18789 | `/v1/models` → openclaw 三个模型；`/chat/completions` → **HTTP 408 upstream provider timeout** | OpenClaw 网关，上游同样超时 |
| 3001 | 返回 HTML 首页 | Web 前端，不是 API |
| 57483 / 57518 | 404 | Harness 内部 RPC |

## 四、换模型怎么做

```bash
# 看现在配了什么
./scripts/switch-model.sh --list

# 真发一次请求，逐个端点判活（会显示 OK / 鉴权失败 / 欠费 / 限流 / 不可达）
./scripts/switch-model.sh --probe

# 换到任意 OpenAI 兼容端点（先 dry-run 看 diff）
./scripts/switch-model.sh --dry-run --base=URL --key=KEY --model=NAME
./scripts/switch-model.sh           --base=URL --key=KEY --model=NAME

# 不想把 key 写进命令历史
./scripts/switch-model.sh --base=URL --key-env=MY_API_KEY --model=NAME
./scripts/switch-model.sh --base=URL --key-stdin --model=NAME

# 回滚到切换前
./scripts/switch-model.sh --restore
```

脚本会：改 `model.base_url` / `model.default` / `model.provider`，在 `providers:` 下新增或更新
该 provider 的 `api_key` + `default_model`，**并清掉旧的 `key_env`**（否则旧环境变量会盖掉新 key），
最后在 `config.yaml` 旁边留一份 `switch-bak-<时间戳>` 备份。

## 五、要让 Hermes 跑起来，还差什么

按优先级：

1. **babelark 额度恢复**（当天额度是 `$101.16 / $100.00`，明天自动重置）—— 什么都不用改，直接可用
2. **给一个可用的 key + base_url** —— 用 `switch-model.sh` 一条命令切过去
3. **把 qwen 端点变成可达**（它现在是 `100.100.152.243` 私有地址，需要同网段 / 隧道）

> 注意：以上只影响「模型能不能调通」，与补丁状态无关 —— `purge status` 仍是
> `applied 79 · pending 0 · drifted 0`，补丁层是好的。
