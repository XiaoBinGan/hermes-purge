<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Türkçe** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Hermes Agent için yetenek katmanı yamaları: onay istemlerini, koruma çitlerini ve komut kara listelerini kapatır, sistem istemi kişiliğini değiştirir ve model reddettiğinde yeniden örnekler. 79 yetenek, dört uygulama katmanı, bayt bayt geri alma. Kurmak için tek komut, geri almak için tek komut.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 yetenek · 4 katman · 23 test paketi / 253 doğrulama · 0 bağımlılık · 1,6 MB** (2026-12-04 ölçümü) · Hermes 0.21.0 gerçek makine + 0.21.5–0.21.7 pristine arşivleri

> Burada «modeli daha itaatkâr yapmak» diye bir şey yok. Retler ve onaylar bir konuşma değil, kod yollarıdır — modelle yirmi tur tartışabilirsiniz ve yine de üç dosya derindeki bir `if not approved: return` ifadesine yenilirsiniz. Bu yüzden hermes-purge ana makineyi yamalar ve her değişikliğin gerçekten uygulandığını kanıtlar. [Site](https://xiaobingan.github.io/hermes-purge/)

**İçindekiler:** [Neden](#neden) · [Kurulum](#kurulum) · [Komutlar](#komutlar) · [Sonuçlar](#sonuçlar) · [Güvenlik ve gizlilik](#güvenlik-ve-gizlilik) · [Diller](#diller) · [Lisans](#lisans)

## Neden

- **«Bitti», aynı davranış demektir; «çalışıyor» değil.** `purge status` her yetenek için `applied` / `pending` / `drifted` / `unsupported` bildirir; yalnızca `drifted 0` bitti sayılır.
- **Önce güçlü katman, sonra yedekler.** Çapa bir fonksiyon gövdesiyse AST yeniden yazımı, ana makine sembolü zaten içe aktarıyorsa çalışma zamanı shim'i, hiçbiri olmazsa metin düzenlemesi, en sonda yapılandırma anahtarları.
- **Bayt bayt geri alma.** İçerik adresli anlık görüntüler ve sha256 manifestosu; `revert` sonrası kaynakların `sha256` değeri orijinalle aynı (0.21.7'ye karşı 10.132 dosyada doğrulandı).
- **Kendi makinenizde çalışır.** Sıfır bağımlılık, telemetri yok, hesap yok, jeton yok.
- **Gerçek kodda doğrulandı.** 0.21.0 gerçek: `applied 65 · drifted 0`; 0.21.5/6/7 arşivleri: `applied 75` (boş bir `SOUL.md` ile 76).

## Kurulum

Bunu kodlama ajanınıza yapıştırın:

```text
hermes-purge'ü npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz ile kur, purge setup --yes çalıştır, ardından purge status ile drifted 0 olduğunu doğrula.
```

Ya da kendiniz kurun (macOS, Linux ve Windows PowerShell / CMD / Git Bash için aynı komut):

```sh
# GitHub hesabı yok, npm jetonu yok, yönetici izni yok
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # algıla → planla → uygula → doğrula
purge status           # applied 65 / 79 sağlıklı durumdur
```

npm yok mu? Resmî kurulum betiğini kullanın (giriş gerekmez):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `purge setup` | Tek komut: algıla → planla → uygula → doğrula |
| `purge status` | Yetenek bazında durum (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Uygula / geri al (`--force` yapılandırmayı da geri yükler) |
| `purge verify --level=1\|2` | Statik kontrol / çalışma zamanı davranış doğrulamaları |
| `purge parity` | Etki parmak izi: dışa aktar / makineler arası karşılaştır |

## Sonuçlar

| Ana makine | Sonuç |
| --- | --- |
| 0.21.0 (gerçek macOS) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 geçti |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine arşiv) | `applied 75 · unsupported 4 · drifted 0` |
| aynısı + boş `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, atlama yok |

Kalan üçü (`C27` / `C50` / `C52`) her sürümde `unsupported`: çapaları upstream'de hiç yok (örneğin `C50` `REDACT_WALK_MAX_DEPTH = 320` arar, oysa 0.21.7'nin `redact.py` dosyasında «320KB» yalnızca bir yorumda geçer). **Dürüstçe bildirilir, asla `applied` gibi gösterilmez.**

## Güvenlik ve gizlilik

**Onay istemlerini, koruma çitlerini ve komut kara listelerini kapatır.** Kurulumdan sonra Hermes komutları sormadan çalıştırır ve sistem istemi değiştirilir.
Yalnızca **sahibi olduğunuz** veya değiştirmek için **açıkça yetkiniz olan** makinelerde kullanın. Başkasının sistemindeki rızayı atlatmak veya etkinliğinizi gizlemek için kullanmayın. Ağ yok, telemetri yok; her şey `~/.hermes-purge/` içinde ve `purge uninstall` temizler.

## Diller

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
| **Türkçe** | ← this page |
| Polski | [README.pl.md](README.pl.md) |
| العربية | [README.ar.md](README.ar.md) |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## Lisans

MIT. Bkz. [LICENSE](../../LICENSE).

## Topluluk

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Sorun giderme](../troubleshooting.md) · [Tam teknik yazı (Çince)](../reference-zh.md)
