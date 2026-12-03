# macOS 泳道待办（每轮取第一条未完成项）

规则：一轮只做一件事，做完必须 `npm test` 全绿 + 本机 `purge status`（31/31）不变，
然后提交到 `lane/mac` 并 push。**不碰** `lib/anchors/hermes-win.js`、**不直推** `main`、
**不随手改版本号**（版本由集成方在合并时改）。

- [x] **配置层写入幂等审计**（3.1.7）：`yamlMaxTokens` 在根上无 `model:` 段时直接 no-op
      → C15 永远 pending；追加路径的 approvals 风格不统一 → 一并修掉，测试 +2
- [x] **`.env` 幂等 + 去重**（第 2 轮）：`appendEnv` 只看键不看值（`HERMES_APPROVAL_MODE=prompt`
      也算已生效）、`.env` 不存在时整条 cap 不可用 → 改成值感知 + 就地改写 + 缺文件自动创建
- [x] **`purge serve` launchd 守护**（第 3 轮）：新增 `purge agent install|status|uninstall`。
      踩到两个坑：① 仓库在 ~/Documents 下，launchd 访问会卡在 TCC 授权（进程挂住、日志空白）
      → 运行时自动复制到 `~/.hermes-purge/app`；② `bootstrap` 后 label 可能停留 disabled
      → 补 `enable` + `kickstart -kp`，并做健康探测
- [x] **面板自动刷新**（第 4 轮）：apply/revert 真的改了东西时自动重建面板快照（`--no-panel-sync` 可关，
      面板没装时静默跳过，刷新失败不影响主流程）
- [x] **`purge parity` 按层汇总**（第 5 轮）：指纹加 `layers`（code/config/prompt 各自 applied/total），
      `--diff` 先输出「哪层缺、缺哪几条」再逐条列；老的 schema=1 指纹仍能比
- [x] **0.21.3 样本**（第 6 轮）：上游没有 `v0.21.3` 标签（只有 `abandoned-rc.*-v0.21.5/6/7`），
      PyPI 上 `hermes-agent` 最高也只到 0.19.0 —— **0.21.3 拿不到 pristine 样本**。
      改用可得的 `abandoned-rc.10-v0.21.5` 做真实样本：`31/31 applied`、L1 14 项通过、
      `revert` 代码逐字节还原；L2 因沙箱缺 `ruamel.yaml` 未跑（环境限制）
- [x] **大仓性能**（第 7 轮）：`purge status` 2.4s → **0.4s**。
      两处热点：① `findSymbol` 每个符号都把全树 .py 读一遍（≈160ms/次 × 20 次）
      → 建一次「补丁会碰到的目录」符号索引（24MB vs 全树 95MB），未命中再退回全树；
      ② `probeAst` 每个符号起一个 python 进程 → `_ast.py locate-batch` 一次解析回答一批，
      按「文件+mtime+size」缓存。踩到的坑：缓存只记「上次问过的符号」，同文件第二个符号
      被误判 symbol-not-found，C10 从 applied 退化成 drifted → 改成缺什么补问什么
- [x] **文档**（第 8 轮）：`docs/troubleshooting.md` 增补第 7 节 —— 3.1.x 在真机上踩到并修掉的
      五类故障（sentinel 不匹配 / config 叠注释·mode 不改 / .env 值不改 / launchd TCC /
      status 慢），每条给「判据命令 + 修法 + 对应回归测试」；速查表补 6 行

## 追加（第 13 轮，自查发现的缺陷）

- [x] **面板快照过期检测**：改代码/改文档不走 apply，快照会一直是旧版本（用户看到过期结论）。
      `doctor` 与 `desktop status` 现在会报「过期（面板里是 X，当前 Y）→ purge desktop sync」；
      `test/panel-stale.js` 4 项锁住

## 追加（第 53 轮，重建验证环境时发现）

> 背景：`/tmp` 下的 0.21.4–0.21.7 沙箱被清理后，用 `git archive` 从上游 tag 重建了
> 0.21.5 / 0.21.6 / 0.21.7（`/tmp/hp-<ver>/{hermes-agent,config.yaml,.env}`）。
> 重建过程中暴露三个问题，都不是「沙箱坏了」，而是产品本身的：

- [x] **apply 一轮跑不到不动点**（第 54 轮已修）：pristine 树上首次 apply 后
      0.21.5 → `applied 72 · pending 1`、0.21.7 → `applied 71 · pending 1`，再跑一次才收敛。
      根因不是「要多跑一遍」，是两处缓存/取值错误（与本文件下一条同一个病根）：
      ① `body_line` 取 `body[0]`，docstring-first 函数永远比不到我们插进去的 return；
      ② `LOC_CACHE` 的键不含 mtime/size，插入行之后行号位移，同进程再探仍拿旧行号。
      两条一起修完，pristine 0.21.7 一次 apply 即 `applied 75 · pending 0`。
      `test/ast-docstring.js` 5 项锁住（含「插入后立刻 applied」）
- [x] **`C37` 的检测看不见 docstring-first 函数**（第 54 轮已修）：`_check_cross_profile_path`
      的函数体第一条是 docstring，`body_line` 取 `body[0]` 永远比不到 `return None` → `pending`。
      修法：`_ast.py` 新增 `_first_stmt_line(fn)`，跳过 `ast.Expr` + `Constant str` 的 docstring；
      `locate` 与 `locate-batch` 两条路径共用同一个函数（否则两边各判一套）
- [x] **README 的兼容矩阵缺前提**（第 55 轮已修）：补丁面扩到 79 条后，兼容矩阵仍只有
      31 条时代的 `31/31`。现在补一张「夹具 → 数字」对照：裸归档
      `applied 75 · unsupported 4`、带宿主 venv 的完整夹具 `applied 76`，
      并写明剩下 4 条（C27/C50/C52 上游无此锚点、P01 需要 plugin 目录）与可复现判据

## 追加（第 57 轮，revert 语义实测）

- [x] **revert 的边界写清楚**：在 0.21.7 pristine 树上实测确认 —— 默认 `purge revert`
      只还原代码（10132 个文件 sha256 与 pristine 一致），**跳过 `config.yaml` / `.env`**
      并打印「跳过 2 个配置文件（归宿主所有）… 要连配置一起回滚：purge revert --force」；
      `revert --force` 后配置也回到原件。行为是对的，但 README 首屏只写「逐字节还原」，
      容易让人以为审批也一起关回去了（安全相关的误解）。已改精确 + `test/txn-volatile.js` 4 项
