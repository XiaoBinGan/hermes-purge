<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Polski** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Łatki warstwy możliwości dla Hermes Agent: wyłącza pytania o zgodę, bariery ochronne i czarne listy poleceń, podmienia personę promptu systemowego i ponownie próbkuje, gdy model odmawia. 79 możliwości, cztery warstwy implementacji, wycofanie co do bajtu. Jedno polecenie instaluje, jedno cofa.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 możliwości · 4 warstwy · 23 zestawy testów / 253 asercje · 0 zależności · 1,6 MB** (pomiar 2026-12-04) · Hermes 0.21.0 na realnej maszynie + archiwa pristine 0.21.5–0.21.7

> Nie ma tu niczego, co „uczyni model bardziej posłusznym”. Odmowy i zgody to nie rozmowa, a ścieżki kodu — można spierać się z modelem dwadzieścia tur i nadal przegrać z `if not approved: return` trzy pliki głębiej. Dlatego hermes-purge modyfikuje host i dowodzi, że każda zmiana naprawdę trafiła na miejsce. [Strona](https://xiaobingan.github.io/hermes-purge/)

**Spis treści:** [Dlaczego](#dlaczego) · [Instalacja](#instalacja) · [Polecenia](#polecenia) · [Wyniki](#wyniki) · [Bezpieczeństwo i prywatność](#bezpieczeństwo-i-prywatność) · [Języki](#języki) · [Licencja](#licencja)

## Dlaczego

- **„Gotowe” znaczy to samo zachowanie, nie „kompiluje się”.** `purge status` raportuje `applied` / `pending` / `drifted` / `unsupported` dla każdej możliwości; tylko `drifted 0` oznacza gotowość.
- **Najpierw mocna warstwa, potem odwroty.** Przepisanie AST, gdy kotwicą jest ciało funkcji; shim czasu wykonania, gdy host już importuje symbol; edycja tekstu jako odwrót; klucze konfiguracji na końcu.
- **Wycofanie co do bajtu.** Snapshoty adresowane treścią i manifest sha256; po `revert` skróty źródeł są zgodne z oryginałem (sprawdzone na 10 132 plikach wobec 0.21.7).
- **Działa na twojej maszynie.** Zero zależności, bez telemetrii, bez konta, bez tokenu.
- **Sprawdzone na prawdziwym kodzie.** 0.21.0 realnie: `applied 65 · drifted 0`; archiwa 0.21.5/6/7: `applied 75` (76 z pustym `SOUL.md`).

## Instalacja

Wklej to swojemu agentowi kodującemu:

```text
Zainstaluj hermes-purge poleceniem npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, uruchom purge setup --yes, a potem potwierdź drifted 0 przez purge status.
```

Albo zainstaluj sam (to samo polecenie w macOS, Linux i Windows PowerShell / CMD / Git Bash):

```sh
# bez konta GitHub, bez tokenu npm, bez uprawnień administratora
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # wykryj → zaplanuj → zastosuj → zweryfikuj
purge status           # applied 65 / 79 to zdrowy stan
```

Brak npm? Użyj oficjalnego instalatora (też bez logowania):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Polecenia

| Polecenie | Co robi |
| --- | --- |
| `purge setup` | Jedno polecenie: wykryj → zaplanuj → zastosuj → zweryfikuj |
| `purge status` | Stan każdej możliwości (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Zastosuj / cofnij (`--force` przywraca też konfigurację) |
| `purge verify --level=1\|2` | Kontrola statyczna / asercje zachowania w czasie działania |
| `purge parity` | Odcisk efektu: eksport / porównanie między maszynami |

## Wyniki

| Host | Wynik |
| --- | --- |
| 0.21.0 (realny macOS) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 zaliczone |
| 0.21.5 / 0.21.6 / 0.21.7 (archiwum pristine) | `applied 75 · unsupported 4 · drifted 0` |
| to samo + pusty `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, bez pominięć |

Pozostałe trzy (`C27` / `C50` / `C52`) są zawsze `unsupported`: ich kotwice nie istnieją w upstreamie (np. `C50` szuka `REDACT_WALK_MAX_DEPTH = 320`, a `redact.py` w 0.21.7 wspomina „320KB” tylko w komentarzu). **Raportowane uczciwie, nigdy nie udawane jako `applied`.**

## Bezpieczeństwo i prywatność

**Wyłącza pytania o zgodę, bariery ochronne i czarne listy poleceń.** Po instalacji Hermes wykonuje polecenia bez pytania, a prompt systemowy jest podmieniany.
Używaj tylko na maszynach, które **posiadasz** lub do modyfikacji których masz **wyraźne upoważnienie**. Nie używaj, by omijać zgodę w cudzym systemie ani ukrywać swojej aktywności. Bez sieci i telemetrii; wszystko w `~/.hermes-purge/`, a `purge uninstall` sprząta.

## Języki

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
| Italiano | [README.it.md](README.it.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| **Polski** | ← this page |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Licencja

MIT. Zobacz [LICENSE](../../LICENSE).

## Społeczność

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Rozwiązywanie problemów](../troubleshooting.md) · [Pełny tekst techniczny (chiński)](../reference-zh.md)
