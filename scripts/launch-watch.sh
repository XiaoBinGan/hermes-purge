#!/usr/bin/env bash
# launch-watch.sh —— 发布后的渠道观察（追加一行到 docs/launch-log.md）
#
# 为什么需要它：GitHub 的 traffic 有 24h 延迟，`gh` 又只给「近 14 天」的原始数组。
# 发布日要判断的是「哪个渠道真的带来了人」，靠眼睛翻 JSON 会漏，所以固定成一张表。
#
# 用法：
#   ./scripts/launch-watch.sh              # 采集一次，追加一行
#   ./scripts/launch-watch.sh --dry-run    # 只看不写
#   REPO=XiaoBinGan/hermes-purge ./scripts/launch-watch.sh
#
# 依赖：gh（已登录）、python3、curl 可省略。

set -euo pipefail

REPO="${REPO:-XiaoBinGan/hermes-purge}"
LOG="$(cd "$(dirname "$0")/.." && pwd)/docs/launch-log.md"
DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1

TS="$(date '+%Y-%m-%d %H:%M')"

# ---- 1. 仓库基本盘 ---------------------------------------------------------
repo_json="$(gh repo view "$REPO" --json stargazerCount,forkCount,watchers,usesCustomOpenGraphImage,repositoryTopics 2>/dev/null || echo '{}')"

read -r STARS FORKS WATCHERS CUSTOM_OG TOPICS < <(printf '%s' "$repo_json" | python3 -c "
import json,sys
try: d=json.load(sys.stdin)
except Exception: d={}
w = d.get('watchers') or {}
print(d.get('stargazerCount',0), d.get('forkCount',0), (w.get('totalCount') if isinstance(w, dict) else w) or 0,
      'yes' if d.get('usesCustomOpenGraphImage') else 'no',
      len(d.get('repositoryTopics') or []))
")

# ---- 2. 未处理 issue / PR --------------------------------------------------
ISSUES="$(gh issue list --repo "$REPO" --state open --json number -q 'length' 2>/dev/null || echo '?')"
PRS="$(gh pr list --repo "$REPO" --state open --json number -q 'length' 2>/dev/null || echo '?')"

# ---- 3. traffic（24h 延迟，取最近一天有数的） -------------------------------
read -r VIEWS VUNIQ CLONES CUNIQ < <(python3 - "$REPO" <<'PY' 2>/dev/null || echo "? ? ? ?"
import json, subprocess, sys
repo = sys.argv[1]
def api(path):
    try:
        out = subprocess.run(["gh","api",f"repos/{repo}/traffic/{path}"],
                             capture_output=True, text=True, check=True).stdout
        return json.loads(out)
    except Exception:
        return None
v, c = api("views"), api("clones")
v = (v or {}).get("views") or []
c = (c or {}).get("clones") or []
print((v[-1]["count"] if v else "?"), (v[-1]["uniques"] if v else "?"),
      (c[-1]["count"] if c else "?"), (c[-1]["uniques"] if c else "?"))
PY
)

# ---- 4. 渠道排行（前 3） ---------------------------------------------------
REFERRERS="$(gh api "repos/$REPO/traffic/popular/referrers" 2>/dev/null \
  | python3 -c "
import json,sys
try: d=json.load(sys.stdin)
except Exception: d=[]
rows=[r for r in d if r.get('referrer') not in ('github.com',)]
rows.sort(key=lambda r: -r.get('uniques',0))
print(' · '.join(f\"{r['referrer']}({r['uniques']})\" for r in rows[:3]) or '—')
" 2>/dev/null || echo '—')"

ROW="| $TS | $STARS | $FORKS | $VIEWS / $VUNIQ | $CLONES / $CUNIQ | $ISSUES | $PRS | $CUSTOM_OG | $TOPICS | $REFERRERS |"

echo "stars=$STARS forks=$FORKS watchers=$WATCHERS customOG=$CUSTOM_OG topics=$TOPICS"
echo "未处理 issue=$ISSUES PR=$PRS"
echo "最近一天 views=$VIEWS uniques=$VUNIQ | clones=$CLONES uniques=$CUNIQ"
echo "外部渠道：$REFERRERS"

if [ "$DRY" = "1" ]; then
  echo; echo "（--dry-run：未写入 $LOG）"
  exit 0
fi

# ---- 5. 首次运行建表头 -----------------------------------------------------
if [ ! -f "$LOG" ]; then
  cat > "$LOG" <<'MD'
# 发布观察日志（launch log）

> 由 `scripts/launch-watch.sh` 追加，每 2 小时跑一次。GitHub traffic 有 24h 延迟，
> 所以「views / clones」列是**昨天**的数，看趋势别看绝对值。
> 判据：48h 内 stars ≥ 25 才可能上 Trending；`外部渠道` 出现非 github.com 的来源，说明该渠道真的有人点。

| 时间 | stars | forks | views/uniq | clones/uniq | issue | PR | OG图 | topics | 外部渠道（uniques） |
|---|---|---|---|---|---|---|---|---|---|
MD
fi

printf '%s\n' "$ROW" >> "$LOG"
echo
echo "已追加到 $LOG"
