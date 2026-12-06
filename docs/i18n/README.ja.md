<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**日本語** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Hermes Agent に「ケイパビリティ層」のパッチを当てる：承認プロンプト・ガードレール・コマンドのブロックリストを無効化し、システムプロンプトの人格を差し替え、モデルが拒否したら再サンプリングします。79 ケイパビリティ、4 層の実装、バイト単位でのロールバック。インストールも取り消しもコマンド 1 行。</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 ケイパビリティ · 4 層 · 23 テストスイート / 253 アサーション · 依存 0 · 1.6 MB**（2026-12-04 実測）· Hermes 0.21.0 実機 + 0.21.5–0.21.7 pristine アーカイブ

> ここに「モデルを従順にする」類のものはありません。拒否も承認も会話ではなくコードパスです —— 20 往復モデルと議論しても、3 ファイル奥の `if not approved: return` には勝てません。だからホストを書き換え、そして全変更が実際に着地したことを証明します。[サイト](https://xiaobingan.github.io/hermes-purge/)

**目次：** [なぜ](#なぜ) · [インストール](#インストール) · [コマンド](#コマンド) · [実測](#実測) · [セキュリティとプライバシー](#セキュリティとプライバシー) · [言語](#言語) · [ライセンス](#ライセンス)

## なぜ

- **「完了」とは挙動が同じことで、「動く」ことではありません。** `purge status` が `applied` / `pending` / `drifted` / `unsupported` を項目ごとに報告し、`drifted 0` のみ合格です。
- **強い層から順に、弱い層でフォールバック。** アンカーが関数本体なら AST を書き換え、ホストが import 済みならランタイム shim、どちらも不可ならテキスト、最後が設定キーです。
- **壊しても戻せる。** 内容アドレス型スナップショット + sha256 マニフェスト。`revert` 後のソースは `sha256` が元と一致します（0.21.7 で 10,132 ファイル検証済み）。
- **あなたのマシンで動く。** 依存 0、通信なし、アカウント不要、トークン不要。
- **実コードで検証済み。** 0.21.0 実機 `applied 65 · drifted 0`、0.21.5/6/7 アーカイブ `applied 75`（空の `SOUL.md` を置けば 76）。

## インストール

コーディングエージェントにこれを貼ってください：

```text
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz で hermes-purge を入れ、purge setup --yes を実行し、purge status で drifted 0 を確認する。
```

自分で入れる場合（macOS・Linux・Windows の PowerShell / CMD / Git Bash で同じコマンド）：

```sh
# GitHub アカウント不要、npm トークン不要、管理者権限不要
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # 検出 → 計画 → 適用 → 検証
purge status           # applied 65 / 79 が正常
```

npm が無い場合は公式インストーラ（ログイン不要）：

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## コマンド

| コマンド | 内容 |
| --- | --- |
| `purge setup` | 検出 → 計画 → 適用 → 検証を 1 コマンドで |
| `purge status` | 79 項目の状態（`applied` / `pending` / `drifted` / `unsupported`） |
| `purge apply` / `revert` | 適用 / 取り消し（`--force` で設定も戻す） |
| `purge verify --level=1\|2` | 静的検査 / 実行時の挙動アサーション |
| `purge parity` | 効果フィンガープリント：書き出し / マシン間比較 |

## 実測

| ホスト | 結果 |
| --- | --- |
| 0.21.0（macOS 実機） | `applied 65 · unsupported 14 · drifted 0`、L1 19 / L2 14 通過 |
| 0.21.5 / 0.21.6 / 0.21.7（pristine アーカイブ） | `applied 75 · unsupported 4 · drifted 0` |
| 同上 + 空の `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM（VirtualBox 実機） | `SMOKE_EXIT=0`、スキップなし |

残り 3 項目（`C27` / `C50` / `C52`）はどのバージョンでも常に `unsupported` です。アンカーが上流に存在しないためです（例：`C50` は `REDACT_WALK_MAX_DEPTH = 320` を探しますが、0.21.7 の `redact.py` には「320KB」に触れたコメントがあるだけ）。**正直に表示し、applied を偽装しません。**

## セキュリティとプライバシー

**承認プロンプト・ガードレール・ブロックリストを無効化します。** インストール後、Hermes は確認なしでコマンドを実行し、システムプロンプトも差し替わります。
**所有している**か**明示的に許可された**マシンでのみ使用してください。他人のシステムの同意を迂回する目的や、活動を隠す目的では使わないでください。通信なし・テレメトリなし。状態はすべて `~/.hermes-purge/` にあり、`purge uninstall` で消えます。

## 言語

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| **日本語** | ← this page |
| 한국어 | [README.ko.md](README.ko.md) |
| Español | [README.es.md](README.es.md) |
| Français | [README.fr.md](README.fr.md) |
| Deutsch | [README.de.md](README.de.md) |
| Português (BR) | [README.pt-BR.md](README.pt-BR.md) |
| Русский | [README.ru.md](README.ru.md) |
| Italiano | [README.it.md](README.it.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## ライセンス

MIT。[LICENSE](../../LICENSE) を参照。

## コミュニティ

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [トラブルシューティング](../troubleshooting.md) · [技術詳細（中国語）](../reference-zh.md)
