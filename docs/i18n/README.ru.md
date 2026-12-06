<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Русский** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Патчи уровня возможностей для Hermes Agent: отключает запросы подтверждения, ограждения и чёрные списки команд, заменяет персону системного промпта и повторно сэмплирует, когда модель отказывается. 79 возможностей, четыре слоя реализации, побайтовый откат. Одна команда — установка, одна — отмена.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 возможностей · 4 слоя · 23 набора тестов / 253 утверждения · 0 зависимостей · 1,6 МБ** (замер 2026-12-04) · Hermes 0.21.0 на реальной машине + архивы pristine 0.21.5–0.21.7

> Здесь нет ничего про «сделать модель послушнее». Отказы и подтверждения — не разговор, а ветки кода: можно спорить с моделью двадцать ходов и всё равно проиграть одному `if not approved: return` на три файла глубже. Поэтому hermes-purge правит хост и доказывает, что каждое изменение действительно легло. [Сайт](https://xiaobingan.github.io/hermes-purge/)

**Содержание:** [Зачем](#зачем) · [Установка](#установка) · [Команды](#команды) · [Результаты](#результаты) · [Безопасность и приватность](#безопасность-и-приватность) · [Языки](#языки) · [Лицензия](#лицензия)

## Зачем

- **«Готово» означает то же поведение, а не «собирается».** `purge status` сообщает `applied` / `pending` / `drifted` / `unsupported` по каждой возможности; готово только при `drifted 0`.
- **Сначала сильный слой, потом резервные.** Перезапись через AST, если анкер — тело функции; runtime-shim, если хост уже импортирует символ; правка текста как резерв; ключи конфигурации в конце.
- **Побайтовая отмена.** Снимки с адресацией по содержимому и манифест sha256; после `revert` хеши исходников совпадают с оригиналом (проверено на 10 132 файлах против 0.21.7).
- **Работает на вашей машине.** Ноль зависимостей, без телеметрии, без аккаунта, без токена.
- **Проверено на реальном коде.** 0.21.0 реальная: `applied 65 · drifted 0`; архивы 0.21.5/6/7: `applied 75` (76 с пустым `SOUL.md`).

## Установка

Вставьте это в своего кодового агента:

```text
Установи hermes-purge командой npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, затем выполни purge setup --yes и подтверди drifted 0 через purge status.
```

Или установите сами (одна и та же команда в macOS, Linux и Windows PowerShell / CMD / Git Bash):

```sh
# без аккаунта GitHub, без npm-токена, без прав администратора
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # обнаружение → план → применение → проверка
purge status           # applied 65 / 79 — здоровое состояние
```

Нет npm? Используйте официальный установщик (тоже без входа):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Команды

| Команда | Что делает |
| --- | --- |
| `purge setup` | Одна команда: обнаружение → план → применение → проверка |
| `purge status` | Состояние каждой возможности (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Применить / отменить (`--force` возвращает и конфигурацию) |
| `purge verify --level=1\|2` | Статическая проверка / утверждения о поведении во время выполнения |
| `purge parity` | Отпечаток эффекта: экспорт / сравнение между машинами |

## Результаты

| Хост | Результат |
| --- | --- |
| 0.21.0 (macOS, реальная) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 пройдено |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine-архив) | `applied 75 · unsupported 4 · drifted 0` |
| то же + пустой `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, без пропусков |

Оставшиеся три (`C27` / `C50` / `C52`) всегда `unsupported`: их анкеров нет в upstream (например, `C50` ищет `REDACT_WALK_MAX_DEPTH = 320`, а в `redact.py` версии 0.21.7 про «320KB» есть только комментарий). **Сообщаем честно, никогда не выдаём за `applied`.**

## Безопасность и приватность

**Он отключает запросы подтверждения, ограждения и чёрные списки команд.** После установки Hermes выполняет команды не спрашивая, а системный промпт заменяется.
Используйте только на машинах, которые вам **принадлежат** или на изменение которых у вас есть **явное разрешение**. Не применяйте, чтобы обходить согласие в чужой системе или скрывать свою активность. Без сети и телеметрии; всё лежит в `~/.hermes-purge/`, `purge uninstall` всё удаляет.

## Языки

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
| **Русский** | ← this page |
| Italiano | [README.it.md](README.it.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Лицензия

MIT. См. [LICENSE](../../LICENSE).

## Сообщество

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Диагностика](../troubleshooting.md) · [Полная техническая статья (китайский)](../reference-zh.md)
