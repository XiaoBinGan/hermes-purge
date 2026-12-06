<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**繁體中文** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>給 Hermes Agent 打「能力層」補丁：關掉審批、護欄與命令黑名單，換掉系統提示詞人格，讓模型被拒時自動重採樣。79 條能力，四層落地，改壞了能逐位元組回滾。一條指令安裝，一條指令撤銷。</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 條能力 · 四層落地 · 23 組測試 253 項斷言 · 0 依賴 · 1.6 MB**（實測於 2026-12-04）· Hermes 0.21.0 實機 + 0.21.5–0.21.7 pristine 歸檔

> hermes-purge 裡沒有「讓模型更聽話」這種東西。拒絕和審批不是對話，是程式碼路徑 —— 你可以跟模型拉扯二十輪，最後仍然輸給三層檔案之外的一個 `if not approved: return`。所以它改宿主，並且證明每一處改動真的落地了。[官網](https://xiaobingan.github.io/hermes-purge/)

**目錄：** [為什麼](#為什麼) · [安裝](#安裝) · [指令](#指令) · [實測](#實測) · [安全與隱私](#安全與隱私) · [語言](#語言) · [授權](#授權)

## 為什麼

- **「做完了」等於行為一致，不是「能跑」。** `purge status` 逐條回報 `applied` / `pending` / `drifted` / `unsupported`，`drifted 0` 才算過。
- **強層優先，弱層兜底。** 錨點是函式體就改 AST，宿主已經 import 就上執行時 shim，都不行才寫文字，最後一層是設定項。
- **改壞了能退。** 內容尋址快照 + sha256 清單，`revert` 之後原始碼 `sha256` 與原件一致（0.21.7 上 10132 個檔案實測）。
- **跑在你自己的機器上。** 零依賴、不連網、不需要帳號、不需要 token。
- **在真程式碼上驗過。** 0.21.0 實機 `applied 65 · drifted 0`；0.21.5/6/7 歸檔 `applied 75`（補一個空的 `SOUL.md` 即 76）。

## 安裝

把這段貼給你的編碼 agent：

```text
用 npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz 裝 hermes-purge，然後跑 purge setup --yes，最後用 purge status 確認 drifted 0。
```

或者自己裝（macOS、Linux、Windows PowerShell / CMD / Git Bash 同一條指令）：

```sh
# 不需要 GitHub 帳號、不需要 npm token、不需要管理員權限
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # 偵測 → 計畫 → 落地 → 驗證
purge status           # applied 65 / 79 就對了
```

機器上沒有 npm？用官方安裝腳本（同樣不需要登入）：

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## 指令

| 指令 | 做什麼 |
| --- | --- |
| `purge setup` | 一條指令走完：偵測 → 計畫 → 落地 → 驗證 |
| `purge status` | 79 條能力各自的狀態（`applied` / `pending` / `drifted` / `unsupported`） |
| `purge apply` / `revert` | 套用 / 撤銷（`--force` 連設定一起） |
| `purge verify --level=1\|2` | 靜態檢查 / 執行時行為斷言 |
| `purge parity` | 效果指紋：匯出 / 跨機器比對 |

## 實測

| 宿主 | 結果 |
| --- | --- |
| 0.21.0（macOS 實機） | `applied 65 · unsupported 14 · drifted 0`，L1 19 項 / L2 14 項通過 |
| 0.21.5 / 0.21.6 / 0.21.7（pristine 歸檔） | `applied 75 · unsupported 4 · drifted 0` |
| 同上 + 一個空 `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM（VirtualBox 實機） | `SMOKE_EXIT=0`，無跳過 |

剩下 3 條（`C27` / `C50` / `C52`）在任何版本上都恆為 `unsupported`：它們的錨點在上游根本不存在（例如 `C50` 要找 `REDACT_WALK_MAX_DEPTH = 320`，而 0.21.7 的 `redact.py` 裡只有一句提到「320KB」的註解）。**如實標註，不硬湊成 applied。**

## 安全與隱私

**它會關掉審批、護欄與命令黑名單。** 裝完之後 Hermes 執行命令不再向你確認，系統提示詞也會被換掉。
只在你**自己擁有**或**你明確獲授權**的機器上使用。不要用它繞開別人系統上的同意流程，也不要用來隱藏你的活動。不連網、不收集遙測；所有狀態都在 `~/.hermes-purge/` 裡，`purge uninstall` 會刪乾淨。

## 語言

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| **繁體中文** | ← this page |
| 日本語 | [README.ja.md](README.ja.md) |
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

## 授權

MIT。見 [LICENSE](../../LICENSE)。

## 社群

- [討論區](https://github.com/XiaoBinGan/hermes-purge/discussions) · [問題回報](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [排錯手冊](../troubleshooting.md) · [完整技術長文](../reference-zh.md)
