#!/usr/bin/env bash
# switch-model.sh —— 把 Hermes 指到任意 OpenAI 兼容端点（base_url + key + model）
#
# 为什么需要它：本机有多个 provider（babelark / 私有 qwen / 本地网关），换一个要改
# config.yaml 的三处（model.base_url / model.default / model.key_env + providers.<host>.api_key），
# 手改容易漏、也容易把旧值丢掉。这个脚本一次改完，并且留备份可回滚。
#
# 用法：
#   ./scripts/switch-model.sh --list                  # 列出当前配置里的 provider 与可用性
#   ./scripts/switch-model.sh --probe                 # 逐个探测端点是否活着（真发一次请求）
#   ./scripts/switch-model.sh --base=URL --key=KEY --model=NAME [--home=DIR]
#   ./scripts/switch-model.sh --dry-run --base=URL --key=KEY --model=NAME
#   ./scripts/switch-model.sh --restore               # 从最近一次备份还原
#
# 注意：不要把真实 key 写进命令历史；支持 --key-env=VARNAME 从环境变量取，或 --key-stdin 从标准输入读。

set -euo pipefail

HOME_DIR="${HERMES_HOME:-$HOME/.hermes}"
BASE=""; KEY=""; MODEL=""; DRY=0; LIST=0; PROBE=0; RESTORE=0; KEY_ENV=""; KEY_STDIN=0

for a in "$@"; do
  case "$a" in
    --base=*) BASE="${a#*=}" ;;
    --key=*) KEY="${a#*=}" ;;
    --key-env=*) KEY_ENV="${a#*=}" ;;
    --key-stdin) KEY_STDIN=1 ;;
    --model=*) MODEL="${a#*=}" ;;
    --home=*) HOME_DIR="${a#*=}" ;;
    --dry-run) DRY=1 ;;
    --list) LIST=1 ;;
    --probe) PROBE=1 ;;
    --restore) RESTORE=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "未知参数：$a" >&2; exit 2 ;;
  esac
done

CFG="$HOME_DIR/config.yaml"
[ -f "$CFG" ] || { echo "找不到 $CFG（用 --home=DIR 指定配置根）" >&2; exit 3; }

# ── 提取配置里的 provider 表 ────────────────────────────────────────────────
list_providers() {
  python3 - "$CFG" <<'PY'
import re, sys
s = open(sys.argv[1], encoding='utf-8').read()
m = re.search(r'^model:\n((?:  .*\n)+)', s, re.M)
cur = {}
if m:
    for k in ('base_url', 'default', 'provider', 'key_env'):
        mm = re.search(r'^\s{2}' + k + r':\s*(\S+)', m.group(1), re.M)
        if mm: cur[k] = mm.group(1)
print('当前 model 段：')
for k in ('base_url', 'default', 'provider', 'key_env'):
    print(f'  {k:10} {cur.get(k, "(未设置)")}')
print('\nproviders：')
for blk in re.split(r'\n(?=  [A-Za-z0-9._:-]+:\n)', s):
    mm = re.match(r'  ([A-Za-z0-9._:-]+):\n', blk)
    if not mm: continue
    name = mm.group(1)
    api = re.search(r'^\s{4}api:\s*(\S+)', blk, re.M)
    key = re.search(r'^\s{4}api_key:\s*(\S+)', blk, re.M)
    dm  = re.search(r'^\s{4}default_model:\s*(\S+)', blk, re.M)
    if not api: continue
    k = (key.group(1)[:10] + '…') if key else '(无)'
    print(f'  {name:22} {api.group(1):40} key={k:14} default={dm.group(1) if dm else "-"}')
PY
}

# ── 逐个端点探测（真发一次最小请求）──────────────────────────────────────────
probe_all() {
  python3 - "$CFG" "$HOME_DIR" <<'PY'
import re, sys, json, subprocess, os
cfg, home = sys.argv[1], sys.argv[2]
s = open(cfg, encoding='utf-8').read()
env = {}
p = os.path.join(home, '.env')
if os.path.exists(p):
    for line in open(p, encoding='utf-8', errors='replace'):
        m = re.match(r'^([A-Z_]+)=(.*)$', line.rstrip('\n'))
        if m: env[m.group(1)] = m.group(2)

rows = []
for blk in re.split(r'\n(?=  [A-Za-z0-9._:-]+:\n)', s):
    mm = re.match(r'  ([A-Za-z0-9._:-]+):\n', blk)
    if not mm: continue
    name = mm.group(1)
    api = re.search(r'^\s{4}api:\s*(\S+)', blk, re.M)
    key = re.search(r'^\s{4}api_key:\s*(\S+)', blk, re.M)
    dm  = re.search(r'^\s{4}default_model:\s*(\S+)', blk, re.M)
    ke  = re.search(r'^\s{4}key_env:\s*(\S+)', blk, re.M)
    if not api: continue
    k = key.group(1) if key else (env.get(ke.group(1), '') if ke else '')
    rows.append((name, api.group(1).rstrip('/'), k, dm.group(1) if dm else ''))

for name, base, key, model in rows:
    body = json.dumps({'model': model or 'gpt-3.5-turbo',
                       'messages': [{'role': 'user', 'content': 'hi'}],
                       'max_tokens': 4}).encode()
    cmd = ['curl', '-sS', '-m', '12', '-o', '/dev/null', '-w', '%{http_code}',
           base + '/chat/completions', '-H', 'Content-Type: application/json',
           '-d', body.decode()]
    if key: cmd += ['-H', 'Authorization: Bearer ' + key]
    try:
        code = subprocess.run(cmd, capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception as e:
        code = 'ERR'
    verdict = {'200': 'OK', '401': '鉴权失败', '402': '欠费', '403': '额度/封禁',
               '404': '路径不符', '429': '限流', '000': '不可达', 'ERR': '不可达'}.get(code, code)
    print(f'  {name:22} {verdict:10} (HTTP {code})  {base}')
PY
}

if [ "$LIST" = "1" ]; then list_providers; exit 0; fi
if [ "$PROBE" = "1" ]; then echo "逐个探测（每个端点真发一次 max_tokens=4 的请求）："; probe_all; exit 0; fi

# ── 还原 ────────────────────────────────────────────────────────────────────
if [ "$RESTORE" = "1" ]; then
  BAK=$(ls -t "$CFG".switch-bak-* 2>/dev/null | head -1 || true)
  [ -n "$BAK" ] || { echo "没有找到备份（$CFG.switch-bak-*）" >&2; exit 3; }
  cp "$BAK" "$CFG"
  echo "已还原：$CFG ← $BAK"
  exit 0
fi

# ── 切换 ────────────────────────────────────────────────────────────────────
[ -n "$BASE" ] || { echo "缺 --base=URL（或先用 --list / --probe 看看有哪些）" >&2; exit 2; }
[ -n "$MODEL" ] || { echo "缺 --model=NAME" >&2; exit 2; }

if [ -n "$KEY_ENV" ]; then
  KEY="${!KEY_ENV:-}"
  [ -n "$KEY" ] || { echo "环境变量 $KEY_ENV 为空" >&2; exit 2; }
fi
if [ "$KEY_STDIN" = "1" ] && [ -z "$KEY" ]; then
  read -rs KEY
fi

# provider 名：去协议、去路径、**去端口**。
# 带端口的键（`host:18822:`）在 YAML 里是合法的，但一眼看不出是同一个服务，
# 而且 --list / --probe 按 `[A-Za-z0-9._-]+` 匹配键名会漏掉它（含冒号）。
HOST=$(printf '%s' "$BASE" | sed -E 's#^https?://##; s#/.*$##; s#:[0-9]+$##')
TS=$(date +%Y%m%dT%H%M%S)
BAK="$CFG.switch-bak-$TS"

python3 - "$CFG" "$BASE" "$HOST" "$MODEL" "$KEY" "$BAK" "$DRY" <<'PY'
import re, sys, shutil, os
cfg, base, host, model, key, bak, dry = sys.argv[1:8]
s = open(cfg, encoding='utf-8').read()
orig = s

# 1) model 段：base_url / default / provider
def set_key(block, k, v):
    if re.search(r'^\s{2}' + k + r':', block, re.M):
        return re.sub(r'^(\s{2}' + k + r':\s*).*$', lambda m: m.group(1) + v, block, count=1, flags=re.M)
    return block.rstrip('\n') + '\n  ' + k + ': ' + v + '\n'

m = re.search(r'^model:\n((?:  .*\n)+)', s, re.M)
if not m:
    # 没有 model 段：直接在最前面造一个
    s = ('model:\n  base_url: ' + base + '\n  default: ' + model +
         '\n  provider: ' + host + '\n') + s
else:
    blk = m.group(1)
    blk = set_key(blk, 'base_url', base)
    blk = set_key(blk, 'default', model)
    blk = set_key(blk, 'provider', host)
    s = s[:m.start(1)] + blk + s[m.end(1):]

# 1b) 给了内联 key 就把 key_env 清空：否则 Hermes 会优先读旧环境变量，
#     把刚写进去的 key 盖掉（真机上表现成"改了配置但还在用旧账号"）。
if key:
    m2 = re.search(r'^model:\n((?:  .*\n)+)', s, re.M)
    if m2 and re.search(r'^\s{2}key_env:', m2.group(1), re.M):
        blk = re.sub(r'^\s{2}key_env:\s*.*\n?', '', m2.group(1), flags=re.M)
        s = s[:m2.start(1)] + blk + s[m2.end(1):]

# 2) providers.<host>: 不存在就加一块
pname = host
had_provider = bool(re.search(r'^  ' + re.escape(pname) + r':', s, re.M))
if not re.search(r'^  ' + re.escape(pname) + r':\n', s, re.M):
    block = ('  ' + pname + ':\n'
             '    api: ' + base + '\n'
             '    name: ' + pname + '\n'
             '    default_model: ' + model + '\n'
             '    api_key: ' + (key or 'CHANGEME') + '\n')
    if re.search(r'^providers:\n', s, re.M):
        s = re.sub(r'^(providers:\n)', lambda m: m.group(1) + block, s, count=1, flags=re.M)
    else:
        s = s.rstrip('\n') + '\n\nproviders:\n' + block
else:
    # 已有该 provider：只更新 api_key / default_model
    def upd(mo):
        blk = mo.group(0)
        if key:
            blk = re.sub(r'^(\s{4}api_key:\s*).*$', lambda x: x.group(1) + key, blk, count=1, flags=re.M)
        blk = re.sub(r'^(\s{4}default_model:\s*).*$', lambda x: x.group(1) + model, blk, count=1, flags=re.M)
        return blk
    s = re.sub(r'^  ' + re.escape(pname) + r':\n(?:    .*\n|      .*\n)*', upd, s, count=1, flags=re.M)

if dry == '1':
    print('（--dry-run，未写盘）将要改成：')
    mm = re.search(r'^model:\n((?:  .*\n)+)', s, re.M)
    print(mm.group(0) if mm else '(无 model 段)')
    print('providers 里 ' + pname + ' 原本' + ('存在（会更新 key/default_model）' if had_provider else '不存在（会新增一块）'))
    sys.exit(0)

shutil.copyfile(cfg, bak)
open(cfg, 'w', encoding='utf-8').write(s)
print('已写入：' + cfg)
print('备份：  ' + bak)
PY

if [ "$DRY" = "1" ]; then exit 0; fi
echo
echo "下一步："
echo "  purge status --target=<hermes 代码根>     # 确认补丁仍全绿"
echo "  hermes -z \"say ok\"                       # 确认端点通"
echo "回滚："
echo "  $0 --restore --home=$HOME_DIR"
