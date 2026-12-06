<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Português (Brasil)** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Patches de camada de capacidade para o Hermes Agent: desliga solicitações de aprovação, guardrails e listas de comandos bloqueados, substitui a persona do prompt do sistema e reamostra quando o modelo se recusa. 79 capacidades, quatro camadas de implementação, reversão byte a byte. Um comando para instalar, um para desfazer.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 capacidades · 4 camadas · 23 suítes de teste / 253 asserções · 0 dependências · 1,6 MB** (medido em 2026-12-04) · Hermes 0.21.0 em máquina real + arquivos pristine 0.21.5–0.21.7

> Não existe aqui nada de «fazer o modelo obedecer mais». Recusas e aprovações não são uma conversa, são caminhos de código — dá para discutir vinte turnos com o modelo e ainda perder para um `if not approved: return` três arquivos adiante. Por isso o hermes-purge altera o host e prova que cada mudança realmente entrou. [Site](https://xiaobingan.github.io/hermes-purge/)

**Conteúdo:** [Por quê](#por-quê) · [Instalação](#instalação) · [Comandos](#comandos) · [Resultados](#resultados) · [Segurança e privacidade](#segurança-e-privacidade) · [Idiomas](#idiomas) · [Licença](#licença)

## Por quê

- **«Pronto» significa mesmo comportamento, não «compila».** `purge status` informa `applied` / `pending` / `drifted` / `unsupported` por capacidade; só `drifted 0` conta como pronto.
- **Camada forte primeiro, fallbacks depois.** Reescrita AST quando a âncora é o corpo de uma função, shim em tempo de execução se o host já importa o símbolo, edição de texto como fallback e chaves de configuração por último.
- **Desfazer byte a byte.** Snapshots endereçados por conteúdo e manifesto sha256; após `revert` o hash do código bate com o original (verificado em 10.132 arquivos contra 0.21.7).
- **Roda na sua máquina.** Zero dependências, sem telemetria, sem conta, sem token.
- **Verificado em código real.** 0.21.0 real: `applied 65 · drifted 0`; arquivos 0.21.5/6/7: `applied 75` (76 com um `SOUL.md` vazio).

## Instalação

Cole isto no seu agente de programação:

```text
Instale o hermes-purge com npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, rode purge setup --yes e confirme drifted 0 com purge status.
```

Ou instale você mesmo (mesmo comando no macOS, Linux e Windows PowerShell / CMD / Git Bash):

```sh
# sem conta no GitHub, sem token npm, sem privilégios de admin
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # detectar → planejar → aplicar → verificar
purge status           # applied 65 / 79 é o estado saudável
```

Sem npm? Use o instalador oficial (também sem login):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Comandos

| Comando | O que faz |
| --- | --- |
| `purge setup` | Um comando: detectar → planejar → aplicar → verificar |
| `purge status` | Estado por capacidade (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Aplicar / desfazer (`--force` também restaura a configuração) |
| `purge verify --level=1\|2` | Checagem estática / asserções de comportamento em execução |
| `purge parity` | Impressão digital de efeito: exportar / comparar entre máquinas |

## Resultados

| Host | Resultado |
| --- | --- |
| 0.21.0 (macOS real) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 aprovados |
| 0.21.5 / 0.21.6 / 0.21.7 (arquivo pristine) | `applied 75 · unsupported 4 · drifted 0` |
| idem + um `SOUL.md` vazio | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, sem pulos |

As três restantes (`C27` / `C50` / `C52`) são sempre `unsupported`: suas âncoras não existem no upstream (por exemplo, `C50` procura `REDACT_WALK_MAX_DEPTH = 320`, enquanto o `redact.py` do 0.21.7 só menciona «320KB» num comentário). **Informado com honestidade, nunca forjado como `applied`.**

## Segurança e privacidade

**Ele desliga solicitações de aprovação, guardrails e listas de comandos bloqueados.** Depois de instalar, o Hermes executa comandos sem perguntar e o prompt do sistema é substituído.
Use apenas em máquinas que você **possui** ou para as quais tem **autorização explícita**. Não use para burlar o consentimento no sistema de outra pessoa nem para esconder sua atividade. Sem rede, sem telemetria; tudo fica em `~/.hermes-purge/` e `purge uninstall` limpa.

## Idiomas

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| 한국어 | [README.ko.md](README.ko.md) |
| Español | [README.es.md](README.es.md) |
| Français | [README.fr.md](README.fr.md) |
| Deutsch | [README.de.md](README.de.md) |
| **Português (BR)** | ← this page |
| Русский | [README.ru.md](README.ru.md) |
| Italiano | [README.it.md](README.it.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Licença

MIT. Veja [LICENSE](../../LICENSE).

## Comunidade

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Solução de problemas](../troubleshooting.md) · [Documento técnico completo (chinês)](../reference-zh.md)
