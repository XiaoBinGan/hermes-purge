## 改了什么

<!-- 一句话说清用户可见的后果 -->

## 为什么

<!-- 触发场景；如果是修 bug，贴 status/doctor 的原始输出 -->

## 怎么验的

- [ ] `npm test` 全绿
- [ ] 本机 `purge status` 仍 `applied 65 · drifted 0`（或 0.21.4+ 的 `applied 76`）
- [ ] 涉及补丁逻辑：`purge verify --level=1` / `--level=2` 通过
- [ ] 新测试放新文件（不改编既有测试）
- [ ] 没碰 `lib/anchors/hermes-win.js`（Windows 泳道专属）
