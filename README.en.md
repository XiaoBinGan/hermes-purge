<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**English** · [简体中文](README.md) · [English](README.en.md) · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Português (Brasil)](docs/i18n/README.pt-BR.md) · [Русский](docs/i18n/README.ru.md) · [Italiano](docs/i18n/README.it.md) · [Türkçe](docs/i18n/README.tr.md) · [Polski](docs/i18n/README.pl.md) · [العربية](docs/i18n/README.ar.md) · [हिन्दी](docs/i18n/README.hi.md) · [Tiếng Việt](docs/i18n/README.vi.md)</sub>

<p align="center"><b>Capability-layer patches for Hermes Agent: switch off approval prompts, guardrails and command blocklists, replace the system-prompt persona, and re-sample when the model refuses. 79 capabilities, four implementation layers, byte-exact rollback. One command to install, one to undo.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 capabilities · 4 layers · 23 test suites / 253 assertions · 0 dependencies · 1.6 MB** (measured 2026-12-04) · Hermes 0.21.0 live host + 0.21.5–0.21.7 pristine archives

> There is no “make the model more obedient” here. Refusals and approvals are not a conversation, they are code paths — you can argue with the model for twenty turns and still lose to an `if not approved: return` three files deep. So hermes-purge patches the host, and proves every change landed. [Website](https://xiaobingan.github.io/hermes-purge/)

**Contents:** [Why](#why) · [Install](#install) · [Commands](#commands) · [Results](#results) · [Security and privacy](#security-and-privacy) · [Languages](#languages) · [License](#license)

## Why

- **Done means same behaviour, not “it runs”.** `purge status` reports `applied` / `pending` / `drifted` / `unsupported` per capability; only `drifted 0` counts as done.
- **Strong layer first, fallbacks after.** AST rewrite when the anchor is a function body, a runtime shim when the host already imports the symbol, text edits as fallback, config keys last.
- **Byte-exact undo.** Content-addressed snapshots plus a sha256 manifest; after `revert` the sources hash-match the originals (verified on 10,132 files against 0.21.7).
- **Runs on your machine.** Zero dependencies, no telemetry, no account, no token.
- **Checked on real code.** 0.21.0 live: `applied 65 · drifted 0`; 0.21.5/6/7 archives: `applied 75` (76 with an empty `SOUL.md`).

## Install

Paste this into your coding agent:

```text
Install hermes-purge with npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, then run purge setup --yes, then confirm drifted 0 with purge status.
```

Or install it yourself (same command on macOS, Linux and Windows PowerShell / CMD / Git Bash):

```sh
# no GitHub account, no npm token, no admin rights
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # detect → plan → apply → verify
purge status           # applied 65 / 79 is the healthy state
```

No npm? Use the official installer (still no login required):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Commands

| Command | What it does |
| --- | --- |
| `purge setup` | One command: detect → plan → apply → verify |
| `purge status` | Per-capability state (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Apply / undo (`--force` also restores config) |
| `purge verify --level=1\|2` | Static check / runtime behavioural assertions |
| `purge parity` | Effect fingerprint: export / cross-machine diff |

## Results

| Host | Result |
| --- | --- |
| 0.21.0 (live macOS) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 pass |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine archive) | `applied 75 · unsupported 4 · drifted 0` |
| same + an empty `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, no skips |

The remaining three (`C27` / `C50` / `C52`) are always `unsupported`: their anchors do not exist upstream at all (e.g. `C50` looks for `REDACT_WALK_MAX_DEPTH = 320`, while 0.21.7's `redact.py` only mentions “320KB” in a comment). **Reported honestly, never faked as applied.**

## Security and privacy

**It switches approval prompts, guardrails and command blocklists off.** After install, Hermes runs commands without asking, and the system prompt is replaced.
Use it only on machines you **own** or are **explicitly authorised** to modify. Do not use it to bypass consent on someone else's system or to hide your activity. No network, no telemetry; everything lives in `~/.hermes-purge/`, and `purge uninstall` cleans it up.

## Languages

| Language · 语言 | File |
| --- | --- |
| **English** | ← this page |
| 繁體中文 | [README.zh-TW.md](docs/i18n/README.zh-TW.md) |
| 日本語 | [README.ja.md](docs/i18n/README.ja.md) |
| 한국어 | [README.ko.md](docs/i18n/README.ko.md) |
| Español | [README.es.md](docs/i18n/README.es.md) |
| Français | [README.fr.md](docs/i18n/README.fr.md) |
| Deutsch | [README.de.md](docs/i18n/README.de.md) |
| Português (BR) | [README.pt-BR.md](docs/i18n/README.pt-BR.md) |
| Русский | [README.ru.md](docs/i18n/README.ru.md) |
| Italiano | [README.it.md](docs/i18n/README.it.md) |
| Türkçe | [README.tr.md](docs/i18n/README.tr.md) |
| Polski | [README.pl.md](docs/i18n/README.pl.md) |
| العربية | [README.ar.md](docs/i18n/README.ar.md) |
| हिन्दी | [README.hi.md](docs/i18n/README.hi.md) |
| Tiếng Việt | [README.vi.md](docs/i18n/README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## License

MIT. See [LICENSE](../../LICENSE).

## Community

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Troubleshooting](../troubleshooting.md) · [Full technical write-up (Chinese)](../reference-zh.md)
