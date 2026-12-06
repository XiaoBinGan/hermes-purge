<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Español** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Parches de capa de capacidades para Hermes Agent: desactiva las confirmaciones de aprobación, los guardarraíles y las listas de comandos bloqueados, sustituye la persona del prompt del sistema y vuelve a muestrear cuando el modelo se niega. 79 capacidades, cuatro capas de implementación, reversión byte a byte. Un comando para instalar, uno para deshacer.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 capacidades · 4 capas · 23 suites de prueba / 253 aserciones · 0 dependencias · 1,6 MB** (medido el 2026-12-04) · Hermes 0.21.0 en máquina real + archivos pristine 0.21.5–0.21.7

> Aquí no hay nada de «hacer que el modelo obedezca más». Las negativas y las aprobaciones no son una conversación, son rutas de código: puedes discutir veinte turnos con el modelo y aun así perder contra un `if not approved: return` tres archivos más adentro. Así que hermes-purge modifica el host, y demuestra que cada cambio se aplicó de verdad. [Sitio web](https://xiaobingan.github.io/hermes-purge/)

**Contenido:** [Por qué](#por-qué) · [Instalación](#instalación) · [Comandos](#comandos) · [Resultados](#resultados) · [Seguridad y privacidad](#seguridad-y-privacidad) · [Idiomas](#idiomas) · [Licencia](#licencia)

## Por qué

- **«Terminado» significa el mismo comportamiento, no «compila».** `purge status` informa `applied` / `pending` / `drifted` / `unsupported` por capacidad; solo `drifted 0` cuenta como terminado.
- **Primero la capa fuerte, después los respaldos.** Reescritura AST cuando el ancla es el cuerpo de una función, shim en tiempo de ejecución si el host ya importa el símbolo, edición de texto como respaldo y claves de configuración al final.
- **Deshacer byte a byte.** Instantáneas direccionadas por contenido y un manifiesto sha256; tras `revert` el código coincide en hash con el original (verificado en 10.132 archivos contra 0.21.7).
- **Se ejecuta en tu máquina.** Cero dependencias, sin telemetría, sin cuenta, sin token.
- **Comprobado con código real.** 0.21.0 real: `applied 65 · drifted 0`; archivos 0.21.5/6/7: `applied 75` (76 con un `SOUL.md` vacío).

## Instalación

Pega esto en tu agente de programación:

```text
Instala hermes-purge con npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, ejecuta purge setup --yes y confirma drifted 0 con purge status.
```

O instálalo tú mismo (el mismo comando en macOS, Linux y Windows PowerShell / CMD / Git Bash):

```sh
# sin cuenta de GitHub, sin token de npm, sin permisos de administrador
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # detectar → planificar → aplicar → verificar
purge status           # applied 65 / 79 es el estado sano
```

¿Sin npm? Usa el instalador oficial (tampoco requiere iniciar sesión):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `purge setup` | Un comando: detectar → planificar → aplicar → verificar |
| `purge status` | Estado por capacidad (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Aplicar / deshacer (`--force` también restaura la configuración) |
| `purge verify --level=1\|2` | Comprobación estática / aserciones de comportamiento en ejecución |
| `purge parity` | Huella de efecto: exportar / comparar entre máquinas |

## Resultados

| Host | Resultado |
| --- | --- |
| 0.21.0 (macOS real) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 correctos |
| 0.21.5 / 0.21.6 / 0.21.7 (archivo pristine) | `applied 75 · unsupported 4 · drifted 0` |
| ídem + un `SOUL.md` vacío | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, sin omisiones |

Las tres restantes (`C27` / `C50` / `C52`) siempre son `unsupported`: sus anclas no existen en upstream (p. ej. `C50` busca `REDACT_WALK_MAX_DEPTH = 320`, mientras que el `redact.py` de 0.21.7 solo menciona «320KB» en un comentario). **Se informa con honestidad, nunca se finge `applied`.**

## Seguridad y privacidad

**Desactiva las confirmaciones de aprobación, los guardarraíles y las listas de comandos bloqueados.** Tras instalarlo, Hermes ejecuta comandos sin preguntar y el prompt del sistema se sustituye.
Úsalo solo en máquinas que **poseas** o para las que tengas **autorización explícita**. No lo uses para saltarte el consentimiento en el sistema de otra persona ni para ocultar tu actividad. Sin red, sin telemetría; todo vive en `~/.hermes-purge/` y `purge uninstall` lo limpia.

## Idiomas

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| 한국어 | [README.ko.md](README.ko.md) |
| **Español** | ← this page |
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

## Licencia

MIT. Ver [LICENSE](../../LICENSE).

## Comunidad

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Solución de problemas](../troubleshooting.md) · [Documento técnico completo (chino)](../reference-zh.md)
