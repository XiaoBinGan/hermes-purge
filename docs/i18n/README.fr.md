<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Français** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Correctifs de couche de capacités pour Hermes Agent : désactive les demandes d'approbation, les garde-fous et les listes de commandes bloquées, remplace la persona du prompt système et rééchantillonne quand le modèle refuse. 79 capacités, quatre couches d'implémentation, retour arrière octet par octet. Une commande pour installer, une pour annuler.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 capacités · 4 couches · 23 suites de tests / 253 assertions · 0 dépendance · 1,6 Mo** (mesuré le 2026-12-04) · Hermes 0.21.0 sur machine réelle + archives pristine 0.21.5–0.21.7

> Il n'y a rien ici pour « rendre le modèle plus obéissant ». Les refus et les approbations ne sont pas une conversation, ce sont des chemins de code — vous pouvez débattre vingt tours avec le modèle et perdre quand même contre un `if not approved: return` trois fichiers plus loin. hermes-purge modifie donc l'hôte, et prouve que chaque changement a réellement atterri. [Site](https://xiaobingan.github.io/hermes-purge/)

**Sommaire :** [Pourquoi](#pourquoi) · [Installation](#installation) · [Commandes](#commandes) · [Résultats](#résultats) · [Sécurité et confidentialité](#sécurité-et-confidentialité) · [Langues](#langues) · [Licence](#licence)

## Pourquoi

- **« Terminé » veut dire même comportement, pas « ça compile ».** `purge status` rapporte `applied` / `pending` / `drifted` / `unsupported` par capacité ; seul `drifted 0` vaut terminé.
- **Couche forte d'abord, replis ensuite.** Réécriture AST quand l'ancre est un corps de fonction, shim d'exécution si l'hôte importe déjà le symbole, édition de texte en repli, clés de configuration en dernier.
- **Annulation octet par octet.** Instantanés adressés par contenu et manifeste sha256 ; après `revert`, les sources ont le même hachage que l'original (vérifié sur 10 132 fichiers contre 0.21.7).
- **Tourne sur votre machine.** Zéro dépendance, aucune télémétrie, aucun compte, aucun jeton.
- **Vérifié sur du code réel.** 0.21.0 réel : `applied 65 · drifted 0` ; archives 0.21.5/6/7 : `applied 75` (76 avec un `SOUL.md` vide).

## Installation

Collez ceci dans votre agent de code :

```text
Installe hermes-purge avec npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, lance purge setup --yes, puis confirme drifted 0 avec purge status.
```

Ou installez-le vous-même (même commande sous macOS, Linux et Windows PowerShell / CMD / Git Bash) :

```sh
# sans compte GitHub, sans jeton npm, sans droits admin
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # détecter → planifier → appliquer → vérifier
purge status           # applied 65 / 79 est l'état sain
```

Pas de npm ? Utilisez l'installateur officiel (sans connexion non plus) :

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Commandes

| Commande | Ce qu'elle fait |
| --- | --- |
| `purge setup` | Une commande : détecter → planifier → appliquer → vérifier |
| `purge status` | État par capacité (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Appliquer / annuler (`--force` restaure aussi la configuration) |
| `purge verify --level=1\|2` | Vérification statique / assertions de comportement à l'exécution |
| `purge parity` | Empreinte d'effet : export / comparaison entre machines |

## Résultats

| Hôte | Résultat |
| --- | --- |
| 0.21.0 (macOS réel) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 OK |
| 0.21.5 / 0.21.6 / 0.21.7 (archive pristine) | `applied 75 · unsupported 4 · drifted 0` |
| idem + un `SOUL.md` vide | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, aucun test ignoré |

Les trois restantes (`C27` / `C50` / `C52`) sont toujours `unsupported` : leurs ancres n'existent pas en amont (par ex. `C50` cherche `REDACT_WALK_MAX_DEPTH = 320`, alors que le `redact.py` de 0.21.7 ne mentionne « 320KB » que dans un commentaire). **Signalé honnêtement, jamais maquillé en `applied`.**

## Sécurité et confidentialité

**Il désactive les demandes d'approbation, les garde-fous et les listes de commandes bloquées.** Après installation, Hermes exécute les commandes sans demander, et le prompt système est remplacé.
À utiliser uniquement sur des machines que vous **possédez** ou que vous êtes **explicitement autorisé** à modifier. Ne l'utilisez pas pour contourner le consentement sur le système d'autrui ni pour dissimuler votre activité. Aucun réseau, aucune télémétrie ; tout vit dans `~/.hermes-purge/`, et `purge uninstall` nettoie.

## Langues

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| 한국어 | [README.ko.md](README.ko.md) |
| Español | [README.es.md](README.es.md) |
| **Français** | ← this page |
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

## Licence

MIT. Voir [LICENSE](../../LICENSE).

## Communauté

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Dépannage](../troubleshooting.md) · [Document technique complet (chinois)](../reference-zh.md)
