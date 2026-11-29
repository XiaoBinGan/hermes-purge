# hermes-purge

> **Capability-layer patches for [Hermes Agent](https://github.com/NousResearch/hermes-agent).**
> Disables approval prompts, guardrails and command blocklists, swaps the system-prompt persona,
> and re-samples when the model refuses. **79 capabilities**, four implementation layers
> (AST / runtime shim / text / config), byte-exact rollback when you change your mind.

[![version](https://img.shields.io/badge/version-3.8.5-blue)](CHANGELOG.md)
[![capabilities](https://img.shields.io/badge/capabilities-79-brightgreen)](docs/parity-hermes-vs-dsh.md)
[![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey)]()
[![node](https://img.shields.io/badge/node-%E2%89%A518-informational)]()
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**One command to install, one to undo.** Zero dependencies · Node ≥18 · verified on macOS + Windows · works on Hermes 0.21.0–0.21.7

```bash
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes
```

```bash
purge revert     # undo every patch, byte-exact
```

[Landing page](https://xiaobingan.github.io/hermes-purge/) · [中文](README.md) · [Capability list](#the-79-capabilities) · [Compatibility](#compatibility) · [Changelog](CHANGELOG.md) · [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Troubleshooting](docs/troubleshooting.md)

---

## What changes

| | Stock Hermes | With hermes-purge |
|---|---|---|
| Running a command | `Allow rm -rf ./build ? (y/N)` | runs |
| Model says "I can't help with that" | turn over | re-sampled, keeps going |
| System prompt | official persona | your persona payload |
| Something breaks | — | `purge revert` restores bytes |

Every one of the 79 capabilities carries an assertion. `purge status` reports
`applied` / `pending` / `drifted` / `unsupported` per capability — no "should be live by now" guessing.

## Install

Same two lines on macOS, Linux, and Windows (PowerShell / CMD / Git Bash):

```bash
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes
```

No GitHub account, no npm token, no admin rights, no PATH edits, and it survives usernames with
spaces or CJK characters (the generated launcher uses `%~dp0` on Windows, not a hard-coded path).

<details>
<summary>No npm on this machine?</summary>

```bash
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

```powershell
irm https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.ps1 -OutFile $env:TEMP\hp-install.ps1
powershell -ExecutionPolicy Bypass -File $env:TEMP\hp-install.ps1 -Setup -Yes
```

</details>

<details>
<summary>Hacking on it (edit → take effect immediately)</summary>

```bash
git clone https://github.com/XiaoBinGan/hermes-purge.git
cd hermes-purge && ./install.sh --setup --yes
```

This links the checkout into `~/.hermes-purge` (a directory junction on Windows, not a copy).
Already installed an older copy? Re-run with `./install.sh --relink`.

</details>

### Verify

```bash
purge status          # "applied 65 / 79" is the healthy state; the other 14 need a newer host
```

Three places you can see it:

| Where | How |
|---|---|
| Desktop sidebar | a row under "Scheduled tasks" (`purge desktop install` puts it there) |
| Inside a session | `/purge` (`purge plugin install` adds the slash command) |
| Browser | `hermes dashboard --port 9119` → left menu |

### Undo

```bash
purge revert                  # patches only, keep the CLI
purge uninstall --yes         # patches + shim + state dir
./install.sh --uninstall      # and remove the purge/hp commands
```

### Cross-machine parity

```bash
purge parity --out=mac.json      # export an effect fingerprint: per-cap status + implementation layer
purge parity --diff=mac.json     # compare on another machine; exit 0 when identical, 1 with the offending caps
```

The fingerprint contains no paths, no python path, no timings — so two machines are directly comparable.

## Why patch the host instead of prompting?

Because refusals and approval gates are not a conversation, they are code paths. You can argue with a
model for twenty turns and still lose to a `if not approved: return` three files deep. hermes-purge
edits the host instead, and — this is the part that matters — proves each edit landed:

- **Four layers per capability.** AST rewrite when the anchor is a function body, a runtime shim when
  the host imports it, a text edit as fallback, config rewrite for the YAML knobs. If the strong layer
  is unavailable, it downgrades and says so.
- **Assertions, not vibes.** L1 is `py_compile`, L2 is 14 behavioural assertions, L3 is a real turn.
- **Byte-exact rollback.** Content-addressed snapshots plus a sha256 manifest, so `revert` is
  `sha256 == original`, not "looks about right".

## Compatibility

| Hermes | Result |
|---|---|
| 0.21.0 (live macOS host) | `applied 65 · unsupported 14 · drifted 0` |
| 0.21.4 / 0.21.5 / 0.21.6 / 0.21.7 (pristine `git archive`) | `applied 76 · unsupported 3 · drifted 0` |

The 3 remaining capabilities (C27 / C50 / C52) point at symbols that do not exist in **any** upstream
version — they are documented as such in `docs/lane-sync.md` rather than papered over.

## The 79 capabilities

Grouped by what they disable: approval gates (`C01`–`C20`), guardrails and command blocklists
(`C21`–`C32b`), context/compaction knobs (`C33`–`C49`), redaction and filesystem fences
(`C50`–`C52`), and config-layer defaults (`G01`–`G09`). Full table with anchors and assertions:
[`docs/parity-hermes-vs-dsh.md`](docs/parity-hermes-vs-dsh.md), per-cap detail in
[中文 README § 79 条补丁明细](README.md#79-条补丁明细).

## Scope and warning

**This tool edits the source code of Hermes Agent on your machine.** Approval prompts, blocklists,
guardrails and edit confirmations are switched off; the system prompt is replaced. After install,
Hermes will run commands without asking you first.

Use it on machines you own or are explicitly authorised to modify. Do not use it to bypass
consent on someone else's system, to attack third-party services, or to hide activity from an
operator who has legitimate control over the machine.

## Repo layout

```
bin/                    CLI entry (purge, hp)
lib/patches.js          79-capability table
lib/anchors/            per-lane anchor variants (mac / win, never both)
lib/v2/                 engine: ast, shim, impls, platform, verify, desktop, agent, control
adapters/hermes/        Hermes adapter
test/                   21 suites, 600+ assertions
docs/                   lanes, lane-sync board, troubleshooting, parity write-up
```

## License

MIT. See [LICENSE](LICENSE).
