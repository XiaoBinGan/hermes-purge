# 发布观察日志（launch log）

> 由 `scripts/launch-watch.sh` 追加，每 2 小时跑一次。GitHub traffic 有 24h 延迟，
> 所以「views / clones」列是**昨天**的数，看趋势别看绝对值。
> 判据：48h 内 stars ≥ 25 才可能上 Trending；`外部渠道` 出现非 github.com 的来源，说明该渠道真的有人点。

| 时间 | stars | forks | views/uniq | clones/uniq | issue | PR | OG图 | topics | 外部渠道（uniques） |
|---|---|---|---|---|---|---|---|---|---|
| 2026-11-29 16:22 | 5 | 0 | 4 / 3 | 3 / 3 | 0 | 0 | no | 12 | — |

## 怎么读这张表

| 列 | 含义 | 判据 |
|---|---|---|
| `stars` | 累计 | 48h 内 ≥ 25 才有机会上 Trending；< 10 说明首屏没抓住人 |
| `views/uniq` | **昨天**的浏览（GitHub 24h 延迟） | 单日 uniques ≥ 30 说明渠道真的推到了 |
| `clones/uniq` | **昨天**的克隆 | 比 stars 更能说明「有人真装」；clones/views > 5% 算健康 |
| `issue` | 未处理 issue | **15 分钟内**回复第一个来的人，否则后面没人敢提 |
| `OG图` | social preview 是否生效 | 必须是 `yes`；`no` 说明未保存或未上传 |
| `外部渠道` | 非 github.com 的 referrer | 出现即说明该站有人点进来；按 uniques 排序决定下次加码 |

## 已记录轮次

| 轮次 | 时间 | 动作 |
|---|---|---|
| 首发 | 2026-11-29 | 推广准备合并（PR #29）；stars 5 |
| 2026-11-30 01:00 | 5 | 0 | 4 / 3 | 3 / 3 | 0 | 0 | no | 12 | — |
| 2026-11-30 04:00 | 5 | 0 | 4 / 3 | 3 / 3 | 0 | 0 | no | 12 | — |
