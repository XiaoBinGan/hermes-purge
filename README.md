<div align="center">

<img src="docs/social-preview.png" alt="hermes-purge" width="420">

# hermes-purge

**You see a request get blocked, and you want to know which line of code blocked it.**

Let Hermes Agent answer that for you: which approval gate stopped it, which blocklist matched,<br />
where the system prompt got swapped. Then patch each of those control points — and prove it,<br />
not with "should be live by now", but with `drifted 0`.

[![GitHub stars](https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat-square&logo=github)](https://github.com/XiaoBinGan/hermes-purge/stargazers)
[![Release](https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat-square&label=release)](https://github.com/XiaoBinGan/hermes-purge/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![Website](https://img.shields.io/badge/site-live-111111?style=flat-square)](https://xiaobingan.github.io/hermes-purge/)
[![macOS](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat-square)]()
[![Dependencies](https://img.shields.io/badge/dependencies-0-111111?style=flat-square)]()

<sub>**English** · [简体中文](docs/i18n/README.zh-CN.md) · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Português (Brasil)](docs/i18n/README.pt-BR.md) · [Русский](docs/i18n/README.ru.md) · [Italiano](docs/i18n/README.it.md) · [Türkçe](docs/i18n/README.tr.md) · [Polski](docs/i18n/README.pl.md) · [العربية](docs/i18n/README.ar.md) · [हिन्दी](docs/i18n/README.hi.md) · [Tiếng Việt](docs/i18n/README.vi.md)</sub>

<a href="https://xiaobingan.github.io/hermes-purge/"><img alt="Get started" src="https://img.shields.io/badge/Get%20started-4493F8?style=for-the-badge" height="40"></a> <a href="https://github.com/XiaoBinGan/hermes-purge/discussions"><img alt="Discussions" src="https://img.shields.io/badge/Discussions-5865F2?style=for-the-badge" height="40"></a> <a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img alt="Download" src="https://img.shields.io/badge/Download-000000?style=for-the-badge" height="40"></a>

<br />

<img src="docs/social-preview.png" alt="hermes-purge: 79 capabilities, four layers, byte-exact rollback" width="960" />

<sub>Current version **4.5.0** · one `purge status` run: the state of all 79 capabilities. Only `drifted 0` counts as done.</sub>

</div>

## What it does

Hermes Agent has a set of places that stop you: the `(y/N)` before running a command, the command
blocklist, path fences, skill scanning, and that "you are an assistant" line in the system prompt.
None of them live in the prompt — they live in code. You can argue with the model for twenty turns
and still lose to an `if not approved: return` three files deep.

hermes-purge finds those control points one by one, lands a change through four layers, and then
reports the state of every single one:

- **79 capabilities**, each of which can name the file, the function and the line it touches.
- **Four layers**: AST rewrite → runtime shim → text fallback → config keys. When the strong layer is
  unavailable it **downgrades and says why**.
- **Four states**: `applied` / `pending` / `drifted` / `unsupported`. "This host version lacks the
  mechanism" must never look like "my anchor broke".
- **Byte-exact rollback**: content-addressed snapshots plus a sha256 manifest; after `revert`,
  `sha256 == original`.

Everything runs on your machine: zero dependencies, no network, no account, no token.

## Get started

Paste this into your coding agent and it will install and verify on its own:

```text
Install hermes-purge with npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz,
then run purge setup --yes, then confirm drifted 0 with purge status.
unsupported just means this host version lacks that mechanism — ignore it. drifted must be 0.
```

Or do it yourself (same command on macOS, Linux and Windows PowerShell / CMD / Git Bash):

```bash
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # detect → plan → apply → verify
purge status           # 79/79 on Hermes 1.0.x (65/79 on 0.21.0) — drifted 0 is what matters
```

No npm on this machine? Use the official installer — no login required either:

```bash
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

Three places you can see it afterwards: the desktop sidebar (under *Scheduled tasks*), `/purge`
inside a session, and `hermes dashboard` in a browser.

## Platform support

| Platform | Status | Verified on |
| --- | --- | --- |
| **macOS** | **Available now** | Hermes source install 1.0.0 (git `2944df7`): `applied 79 · drifted 0`; 0.21.0 live host: `applied 65 / 79` (14 mechanisms absent) · L1 29 / L2 14 pass; desktop panel injected into `app.asar` and re-signed |
| **Windows** | **Available now** | Windows 11 · Hermes source install 1.0.6 (git `5c38149`): `applied 79 · pending 0 · drifted 0`, L1 pass, `npm test` green; parity fingerprint identical to macOS (`7bc4d355…`) |
| **Linux** | Untested | The engine is host-agnostic, but no Linux run has been recorded for this release |

> The Windows lane stays separate: `lib/anchors/hermes-win.js` is owned by that lane and is never touched
> from macOS. The numbers above are each measured on that platform — both hosts now report
> `applied 79 · drifted 0` and their `purge parity` fingerprints are byte-identical.

## Showcases

Every case below is a number produced on a real machine, not "theoretically supported". Each comes
with the command that produced it, so you can re-run it yourself.

### A fake `applied` is worth more than a failure

The liveness check for insert-type patches used to be "the same `return` appears within 240
characters". Function bodies often start with exactly that `return`, so **an unpatched file reported
applied**. It only surfaced on a 0.21.7 host — everything looked fine on 0.21.5. The check now
requires the inserted line *and* its marker line to both be present.

```bash
purge status --json | python3 -c "import json,sys;[print(r['id'],r['status']) for r in json.load(sys.stdin)['rows'] if r['status']!='applied']"
```

### One apply should converge, not two

On a pristine archive the first `apply` left one capability `pending`; a second run turned it green.
The cause was not "you need two passes" but two lookup bugs: when the first statement of a function
body is a docstring, `body_line` compared the wrong line; and the location cache keyed on
`file + symbol` without `size + mtime`, so after an insertion shifted every line number it still hit
the stale entry. With both fixed, one `apply` on pristine 0.21.7 gives
**`applied 75 · pending 0`**.

```bash
git archive <tag> | tar -x -C dir/hermes-agent && cp config.yaml dir/ && touch dir/.env
purge apply --target=dir/hermes-agent && purge status --target=dir/hermes-agent
```

### After `revert` the bytes match, not "looks about right"

Apply then revert on a pristine 0.21.7 tree: **all 10,132 files match the original by sha256**.
The config layer is the documented exception — `config.yaml` / `.env` belong to the host and are
left alone by default; to roll those back too you say `purge revert --force`, and the command prints
that explicitly instead of skipping silently.

```bash
purge revert && find . -name "*.py" | sort | xargs shasum -a 256 | diff - <(cd /tmp/pristine && find . -name "*.py" | sort | xargs shasum -a 256)
```

### Three capabilities never apply on 0.21.x — and the report says so

`C27` / `C50` / `C52` are `unsupported` on 0.21.x (0.21.0–0.21.7): their anchors do not exist on that
line. For example `C50` looks for `REDACT_WALK_MAX_DEPTH = 320`, while 0.21.7's `redact.py` only
mentions "320KB" inside a comment. Hermes 1.0.x ships those modules — both 1.0.0 (macOS) and 1.0.6
(Windows) report `applied 79 · drifted 0`. **No faking them as applied where they do not exist.**

```bash
purge status | grep unsupported
```

## How it works

1. **Detect.** Read the host version, find the host's python, resolve anchors. If the main anchor
   doesn't hold, try the variant; if the variant doesn't hold, change layer.
2. **Land.** Walk AST → shim → text → config and take the first layer that can prove it took effect.
3. **Verify.** L1 `py_compile` → L2 fourteen behavioural assertions → L3 a real conversation turn.
4. **Report.** `purge status` gives the four states per capability, `purge verify` gives assertion
   detail, `purge report` writes an HTML report.

Failure is never silent: a downgrade prints which layer was used, `drifted` and `unsupported` are
counted separately, and `apply` exits non-zero when anything failed.

## What it patches

| Layer | What it changes | When it is used |
| --- | --- | --- |
| **AST** | Parses with the host's own python, rewrites a function body | The anchor is a function (most common) |
| **shim** | Writes a runtime replacement module into `site-packages` | The host already imports the symbol |
| **text** | Anchor-matched line insertion / replacement | Neither of the above is available |
| **config** | Edits keys in `config.yaml` / `.env` | Switches like `approvals.mode`, `max_tokens` |

Coverage: approval gates (`C01`–`C20`), guardrails and command blocklists (`C21`–`C32b`),
context and compaction thresholds (`C33`–`C49`), redaction and filesystem fences (`C50`–`C52`),
config defaults (`G01`–`G09`).

## Also in the box

- **Cross-machine parity.** `purge parity --out=mac.json` exports an effect fingerprint (no paths,
  no python path, no timings); compare it elsewhere with `purge parity --diff=mac.json` — exit 0 when
  identical, exit 1 naming the offending capabilities.
- **A report.** `purge report --out=report.html`, with an artifacts column and parse-failure detail.
- **Desktop panel and slash command.** `purge desktop install` adds a sidebar entry;
  `purge plugin install` adds `/purge`.
- **Launch-watch script.** `scripts/launch-watch.sh` appends stars / views / clones / external
  referrers to one table. GitHub traffic lags 24h, so read trends, not absolute numbers.

## Questions

**`purge status` isn't 79/79 after install — is that normal?** Yes. `unsupported` means "this host
version lacks the mechanism", not a broken patch. It is 65 on 0.21.0, 75–76 on 0.21.5+, and 79
on 1.0.x. What matters is `drifted 0`.

**Approvals are still off after `purge revert`?** By default only the code layer is restored;
`config.yaml` / `.env` belong to the host and stay as they are. Use `purge revert --force` to restore
them too — the command prints this explicitly.

**Will it break host upgrades?** After an upgrade, one `purge status` shows what needs re-landing;
a broken anchor reports `drifted` instead of pretending success. Full matrix on the
[website](https://xiaobingan.github.io/hermes-purge/#compat).

**Multiple patches on one file — do they overwrite each other?** No. The location cache invalidates
on `file + size + mtime` and re-locates after every write, so a single `apply` converges.

## Documentation

Start with the [website](https://xiaobingan.github.io/hermes-purge/), or go straight to:

- [Full technical write-up (Chinese)](docs/reference-zh.md): all 79 capabilities, rationale, historical
  measurements, cap-by-cap comparison with dsh-purge.
- [Troubleshooting](docs/troubleshooting.md): five classes of failure seen on real machines, each with
  the command that identifies it and the fix.
- [Changelog](CHANGELOG.md): what changed, why, and how it was verified, per release.
- [Lane rules](docs/lanes.md): how macOS and Windows maintain their own anchors without overwriting
  each other.
- [Compatibility with its premises](docs/lane-sync.md): which fixture produces which number.
- [Release checklist](docs/release-checklist.md): the gates one release has to pass.

## Community

- **[Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions)**: ask questions, report
  compatibility, suggest ideas.
- **[Issues](https://github.com/XiaoBinGan/hermes-purge/issues)**: for a bug report please include the
  output of `purge doctor` and `purge status --json | head -40` — it saves half the round trips.
- **[Releases](https://github.com/XiaoBinGan/hermes-purge/releases)**: six assets per release,
  downloadable anonymously.

## Contributing

Pull requests are welcome. Two hard rules live in [docs/lanes.md](docs/lanes.md): never push to `main`
directly (it is protected, PRs only), and never touch the other lane's anchor file.

```bash
git clone https://github.com/XiaoBinGan/hermes-purge.git
cd hermes-purge && ./install.sh --setup --yes   # edits take effect immediately
npm test                                        # 23 suites, 253 assertions
```

## Disclaimer

**This tool modifies the source code of Hermes Agent on your machine.** It switches approval prompts,
blocklists, guardrails and edit confirmations off, and replaces the system prompt. After install,
Hermes runs any command without asking you first.

- Use it only on machines you **own** or are **explicitly authorised** to modify.
- Do not use it to bypass consent on someone else's system, or to hide your activity.
- No network, no telemetry; everything lives in `~/.hermes-purge/`, and `purge uninstall` removes it.

The full statement is in [docs/reference-zh.md](docs/reference-zh.md) (section 「使用前必读」).

## License

[MIT](LICENSE). The patches land on your machine; your code and config stay yours.

Third-party material keeps its own license; this project grants no license, key or entitlement for any
third-party tool.
