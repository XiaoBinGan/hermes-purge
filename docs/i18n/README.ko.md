<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**한국어** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Hermes Agent에 「역량 계층」 패치 적용: 승인 프롬프트·가드레일·명령 블록리스트를 끄고, 시스템 프롬프트 페르소나를 교체하며, 모델이 거부하면 자동으로 재샘플링합니다. 79개 역량, 4개 구현 계층, 바이트 단위 롤백. 설치도 취소도 명령 한 줄.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79개 역량 · 4계층 · 테스트 23세트 / 단언 253개 · 의존성 0 · 1.6 MB** (2026-12-04 실측) · Hermes 0.21.0 실기 + 0.21.5–0.21.7 pristine 아카이브

> 여기에는 「모델을 더 순종적으로 만드는」 것이 없습니다. 거부와 승인은 대화가 아니라 코드 경로입니다 — 스무 번 설득해도 세 파일 깊이의 `if not approved: return` 하나에 집니다. 그래서 호스트를 고치고, 모든 변경이 실제로 적용되었음을 증명합니다. [웹사이트](https://xiaobingan.github.io/hermes-purge/)

**목차:** [왜](#왜) · [설치](#설치) · [명령](#명령) · [실측](#실측) · [보안과 개인정보](#보안과-개인정보) · [언어](#언어) · [라이선스](#라이선스)

## 왜

- **「완료」는 동작이 같다는 뜻이며, 「실행된다」가 아닙니다.** `purge status`가 항목별로 `applied` / `pending` / `drifted` / `unsupported`를 보고하고, `drifted 0`일 때만 합격입니다.
- **강한 계층 우선, 약한 계층 폴백.** 앵커가 함수 본문이면 AST를 고치고, 호스트가 이미 import 했다면 런타임 shim, 둘 다 안 되면 텍스트, 마지막이 설정 키입니다.
- **망가뜨려도 되돌릴 수 있습니다.** 내용 주소 지정 스냅샷 + sha256 매니페스트. `revert` 후 소스 `sha256`이 원본과 일치합니다(0.21.7에서 10,132개 파일 검증).
- **내 컴퓨터에서 실행됩니다.** 의존성 0, 네트워크 없음, 계정 없음, 토큰 없음.
- **실제 코드로 검증했습니다.** 0.21.0 실기 `applied 65 · drifted 0`, 0.21.5/6/7 아카이브 `applied 75`(빈 `SOUL.md`를 두면 76).

## 설치

코딩 에이전트에 이 문장을 붙여 넣으세요:

```text
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz 로 hermes-purge를 설치하고, purge setup --yes 를 실행한 뒤, purge status 로 drifted 0 을 확인한다.
```

직접 설치하려면(macOS·Linux·Windows PowerShell / CMD / Git Bash 동일 명령):

```sh
# GitHub 계정 불필요, npm 토큰 불필요, 관리자 권한 불필요
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # 감지 → 계획 → 적용 → 검증
purge status           # applied 65 / 79 가 정상
```

npm이 없다면 공식 설치 스크립트(로그인 불필요):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `purge setup` | 감지 → 계획 → 적용 → 검증을 한 번에 |
| `purge status` | 79개 항목별 상태(`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | 적용 / 취소(`--force`는 설정까지) |
| `purge verify --level=1\|2` | 정적 검사 / 런타임 동작 단언 |
| `purge parity` | 효과 지문: 내보내기 / 머신 간 비교 |

## 실측

| 호스트 | 결과 |
| --- | --- |
| 0.21.0 (macOS 실기) | `applied 65 · unsupported 14 · drifted 0`, L1 19 / L2 14 통과 |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine 아카이브) | `applied 75 · unsupported 4 · drifted 0` |
| 동일 + 빈 `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox 실기) | `SMOKE_EXIT=0`, 건너뜀 없음 |

남은 3개(`C27` / `C50` / `C52`)는 어떤 버전에서도 항상 `unsupported`입니다. 앵커가 업스트림에 존재하지 않기 때문입니다(예: `C50`은 `REDACT_WALK_MAX_DEPTH = 320`을 찾지만 0.21.7의 `redact.py`에는 「320KB」를 언급한 주석만 있음). **정직하게 표시하고 applied로 꾸미지 않습니다.**

## 보안과 개인정보

**승인 프롬프트·가드레일·명령 블록리스트를 끕니다.** 설치 후 Hermes는 확인 없이 명령을 실행하고 시스템 프롬프트도 교체됩니다.
**소유한** 또는 **명시적으로 허가받은** 머신에서만 사용하세요. 다른 사람 시스템의 동의를 우회하거나 활동을 숨기는 데 쓰지 마세요. 네트워크·텔레메트리 없음. 모든 상태는 `~/.hermes-purge/`에 있고 `purge uninstall`로 정리됩니다.

## 언어

| Language · 语言 | File |
| --- | --- |
| English | [README.en.md](../../README.en.md) |
| 繁體中文 | [README.zh-TW.md](README.zh-TW.md) |
| 日本語 | [README.ja.md](README.ja.md) |
| **한국어** | ← this page |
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

## 라이선스

MIT. [LICENSE](../../LICENSE) 참고.

## 커뮤니티

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [문제 해결](../troubleshooting.md) · [기술 상세(중국어)](../reference-zh.md)
