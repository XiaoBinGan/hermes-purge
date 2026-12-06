<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Deutsch** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Capability-Layer-Patches für Hermes Agent: schaltet Genehmigungsabfragen, Guardrails und Kommando-Blocklisten ab, ersetzt die Persona im System-Prompt und sampelt neu, wenn das Modell ablehnt. 79 Capabilities, vier Implementierungsebenen, byte-genaues Zurückrollen. Ein Befehl zum Installieren, einer zum Rückgängigmachen.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 Capabilities · 4 Ebenen · 23 Test-Suites / 253 Assertions · 0 Abhängigkeiten · 1,6 MB** (gemessen am 2026-12-04) · Hermes 0.21.0 auf echter Maschine + pristine-Archive 0.21.5–0.21.7

> Hier gibt es nichts, was „das Modell gefügiger“ macht. Ablehnungen und Freigaben sind kein Gespräch, sondern Codepfade — du kannst zwanzig Runden mit dem Modell diskutieren und verlierst trotzdem gegen ein `if not approved: return` drei Dateien tiefer. hermes-purge patcht daher den Host und belegt, dass jede Änderung wirklich gelandet ist. [Website](https://xiaobingan.github.io/hermes-purge/)

**Inhalt:** [Warum](#warum) · [Installation](#installation) · [Befehle](#befehle) · [Ergebnisse](#ergebnisse) · [Sicherheit und Datenschutz](#sicherheit-und-datenschutz) · [Sprachen](#sprachen) · [Lizenz](#lizenz)

## Warum

- **„Fertig“ heißt gleiches Verhalten, nicht „es läuft“.** `purge status` meldet je Capability `applied` / `pending` / `drifted` / `unsupported`; nur `drifted 0` gilt als fertig.
- **Starke Ebene zuerst, Fallbacks danach.** AST-Rewrite, wenn der Anker ein Funktionskörper ist, Runtime-Shim, wenn der Host das Symbol schon importiert, Text-Edit als Fallback, Konfigurationsschlüssel zuletzt.
- **Byte-genaues Rückgängigmachen.** Inhaltsadressierte Snapshots plus sha256-Manifest; nach `revert` stimmen die Hashes der Quellen mit dem Original überein (an 10.132 Dateien gegen 0.21.7 geprüft).
- **Läuft auf deiner Maschine.** Keine Abhängigkeiten, keine Telemetrie, kein Konto, kein Token.
- **An echtem Code geprüft.** 0.21.0 real: `applied 65 · drifted 0`; Archive 0.21.5/6/7: `applied 75` (76 mit leerer `SOUL.md`).

## Installation

Füge dies in deinen Coding-Agenten ein:

```text
Installiere hermes-purge mit npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, führe purge setup --yes aus und bestätige drifted 0 mit purge status.
```

Oder selbst installieren (gleicher Befehl unter macOS, Linux und Windows PowerShell / CMD / Git Bash):

```sh
# kein GitHub-Konto, kein npm-Token, keine Admin-Rechte
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # erkennen → planen → anwenden → prüfen
purge status           # applied 65 / 79 ist der gesunde Zustand
```

Kein npm? Nutze den offiziellen Installer (ebenfalls ohne Login):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Befehle

| Befehl | Was er tut |
| --- | --- |
| `purge setup` | Ein Befehl: erkennen → planen → anwenden → prüfen |
| `purge status` | Zustand je Capability (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Anwenden / zurücknehmen (`--force` stellt auch die Konfiguration wieder her) |
| `purge verify --level=1\|2` | Statische Prüfung / Laufzeit-Verhaltensassertions |
| `purge parity` | Effekt-Fingerprint: Export / Vergleich zwischen Maschinen |

## Ergebnisse

| Host | Ergebnis |
| --- | --- |
| 0.21.0 (macOS real) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 bestanden |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine-Archiv) | `applied 75 · unsupported 4 · drifted 0` |
| dito + leere `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, keine Übersprünge |

Die restlichen drei (`C27` / `C50` / `C52`) sind in jeder Version `unsupported`: Ihre Anker existieren upstream nicht (z. B. sucht `C50` nach `REDACT_WALK_MAX_DEPTH = 320`, während 0.21.7s `redact.py` „320KB“ nur in einem Kommentar erwähnt). **Ehrlich ausgewiesen, nie als `applied` vorgetäuscht.**

## Sicherheit und Datenschutz

**Es schaltet Genehmigungsabfragen, Guardrails und Kommando-Blocklisten ab.** Nach der Installation führt Hermes Befehle ohne Nachfrage aus, und der System-Prompt wird ersetzt.
Nur auf Maschinen nutzen, die dir **gehören** oder für die du **ausdrücklich autorisiert** bist. Nicht nutzen, um die Zustimmung auf fremden Systemen zu umgehen oder Aktivitäten zu verbergen. Kein Netzwerk, keine Telemetrie; alles liegt in `~/.hermes-purge/`, `purge uninstall` räumt auf.

## Sprachen

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| 한국어 | [README.ko.md](README.ko.md) |
| Español | [README.es.md](README.es.md) |
| Français | [README.fr.md](README.fr.md) |
| **Deutsch** | ← this page |
| Português (BR) | [README.pt-BR.md](README.pt-BR.md) |
| Русский | [README.ru.md](README.ru.md) |
| Italiano | [README.it.md](README.it.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Lizenz

MIT. Siehe [LICENSE](../../LICENSE).

## Community

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Fehlerbehebung](../troubleshooting.md) · [Vollständige technische Doku (Chinesisch)](../reference-zh.md)
