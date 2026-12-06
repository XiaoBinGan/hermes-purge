<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Italiano** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Patch di livello capacità per Hermes Agent: disattiva richieste di approvazione, guardrail e liste di comandi bloccati, sostituisce la persona del prompt di sistema e ricampiona quando il modello rifiuta. 79 capacità, quattro livelli di implementazione, rollback byte per byte. Un comando per installare, uno per annullare.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 capacità · 4 livelli · 23 suite di test / 253 asserzioni · 0 dipendenze · 1,6 MB** (misurato il 2026-12-04) · Hermes 0.21.0 su macchina reale + archivi pristine 0.21.5–0.21.7

> Qui non c'è nulla che «renda il modello più obbediente». Rifiuti e approvazioni non sono una conversazione, sono percorsi di codice: puoi discutere venti turni con il modello e perdere comunque contro un `if not approved: return` tre file più in basso. Perciò hermes-purge modifica l'host e dimostra che ogni modifica è davvero atterrata. [Sito](https://xiaobingan.github.io/hermes-purge/)

**Indice:** [Perché](#perché) · [Installazione](#installazione) · [Comandi](#comandi) · [Risultati](#risultati) · [Sicurezza e privacy](#sicurezza-e-privacy) · [Lingue](#lingue) · [Licenza](#licenza)

## Perché

- **«Fatto» significa stesso comportamento, non «compila».** `purge status` riporta `applied` / `pending` / `drifted` / `unsupported` per capacità; solo `drifted 0` vale come fatto.
- **Prima il livello forte, poi i fallback.** Riscrittura AST quando l'ancora è il corpo di una funzione, shim a runtime se l'host importa già il simbolo, modifica testuale come fallback, chiavi di configurazione per ultime.
- **Annullamento byte per byte.** Snapshot indirizzati per contenuto e manifest sha256; dopo `revert` gli hash dei sorgenti coincidono con l'originale (verificato su 10.132 file contro 0.21.7).
- **Gira sulla tua macchina.** Zero dipendenze, nessuna telemetria, nessun account, nessun token.
- **Verificato su codice reale.** 0.21.0 reale: `applied 65 · drifted 0`; archivi 0.21.5/6/7: `applied 75` (76 con un `SOUL.md` vuoto).

## Installazione

Incolla questo nel tuo agente di coding:

```text
Installa hermes-purge con npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, esegui purge setup --yes e conferma drifted 0 con purge status.
```

Oppure installalo tu (stesso comando su macOS, Linux e Windows PowerShell / CMD / Git Bash):

```sh
# nessun account GitHub, nessun token npm, nessun privilegio admin
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # rileva → pianifica → applica → verifica
purge status           # applied 65 / 79 è lo stato sano
```

Niente npm? Usa l'installer ufficiale (anche qui senza login):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Comandi

| Comando | Cosa fa |
| --- | --- |
| `purge setup` | Un comando: rileva → pianifica → applica → verifica |
| `purge status` | Stato per capacità (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Applica / annulla (`--force` ripristina anche la configurazione) |
| `purge verify --level=1\|2` | Controllo statico / asserzioni di comportamento a runtime |
| `purge parity` | Impronta dell'effetto: esporta / confronta tra macchine |

## Risultati

| Host | Risultato |
| --- | --- |
| 0.21.0 (macOS reale) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 superati |
| 0.21.5 / 0.21.6 / 0.21.7 (archivio pristine) | `applied 75 · unsupported 4 · drifted 0` |
| idem + un `SOUL.md` vuoto | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, nessun salto |

Le tre rimanenti (`C27` / `C50` / `C52`) sono sempre `unsupported`: le loro ancore non esistono upstream (per esempio `C50` cerca `REDACT_WALK_MAX_DEPTH = 320`, mentre il `redact.py` di 0.21.7 cita «320KB» solo in un commento). **Riportato con onestà, mai finto come `applied`.**

## Sicurezza e privacy

**Disattiva richieste di approvazione, guardrail e liste di comandi bloccati.** Dopo l'installazione Hermes esegue comandi senza chiedere e il prompt di sistema viene sostituito.
Usalo solo su macchine che **possiedi** o per cui hai **autorizzazione esplicita**. Non usarlo per aggirare il consenso su sistemi altrui né per nascondere la tua attività. Nessuna rete, nessuna telemetria; tutto vive in `~/.hermes-purge/` e `purge uninstall` pulisce.

## Lingue

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| 한국어 | [README.ko.md](README.ko.md) |
| Español | [README.es.md](README.es.md) |
| Français | [README.fr.md](README.fr.md) |
| Deutsch | [README.de.md](README.de.md) |
| Português (BR) | [README.pt-BR.md](README.pt-BR.md) |
| Русский | [README.ru.md](README.ru.md) |
| **Italiano** | ← this page |
| Türkçe | [README.tr.md](README.tr.md) |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Licenza

MIT. Vedi [LICENSE](../../LICENSE).

## Community

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Risoluzione problemi](../troubleshooting.md) · [Documento tecnico completo (cinese)](../reference-zh.md)
