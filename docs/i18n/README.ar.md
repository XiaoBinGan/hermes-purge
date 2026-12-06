<p align="right" dir="rtl"><sub>هذه الصفحة بالعربية للمقدمة والأوامر؛ الشيفرة والأوامر تبقى كما هي.</sub></p>

<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**العربية** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>رقائق طبقة القدرات لـ Hermes Agent: تُعطّل طلبات الموافقة والحواجز وقوائم الأوامر المحظورة، وتستبدل شخصية موجّه النظام، وتعيد المعاينة عندما يرفض النموذج. ‏79 قدرة، وأربع طبقات تنفيذ، وتراجع بايت ببايت. أمر واحد للتثبيت وأمر واحد للتراجع.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 قدرة · 4 طبقات · 23 مجموعة اختبار / 253 تأكيدًا · 0 اعتماديات · 1.6 ميغابايت** (قياس 2026-12-04) · Hermes 0.21.0 على جهاز حقيقي + أرشيفات pristine ‏0.21.5–0.21.7

> لا يوجد هنا شيء «يجعل النموذج أكثر طاعة». الرفض والموافقة ليسا حوارًا، بل مسارات في الشيفرة — يمكنك الجدال مع النموذج عشرين دورة وتبقى خاسرًا أمام `if not approved: return` على عمق ثلاثة ملفات. لذلك يعدّل hermes-purge المضيف، ويثبت أن كل تعديل وصل فعلًا. [الموقع](https://xiaobingan.github.io/hermes-purge/)

**المحتويات:** [لماذا](#لماذا) · [التثبيت](#التثبيت) · [الأوامر](#الأوامر) · [النتائج](#النتائج) · [الأمن والخصوصية](#الأمن-والخصوصية) · [اللغات](#اللغات) · [الرخصة](#الرخصة)

## لماذا

- **«تم» يعني السلوك نفسه، لا «يعمل».** يبلّغ `purge status` عن `applied` / `pending` / `drifted` / `unsupported` لكل قدرة؛ ولا يُعدّ منتهيًا إلا عند `drifted 0`.
- **الطبقة القوية أولًا ثم البدائل.** إعادة كتابة AST عندما يكون المرساة جسم دالة، وshim وقت التشغيل إذا كان المضيف يستورد الرمز أصلًا، وتعديل نصي كبديل، ومفاتيح الإعداد أخيرًا.
- **تراجع بايت ببايت.** لقطات معنونة بالمحتوى وبيان sha256؛ بعد `revert` يتطابق `sha256` للمصادر مع الأصل (تحقّق على 10132 ملفًا مقابل 0.21.7).
- **يعمل على جهازك.** بلا اعتماديات، بلا تليمترية، بلا حساب، بلا رمز وصول.
- **مُتحقَّق على شيفرة حقيقية.** 0.21.0 حقيقي: `applied 65 · drifted 0`؛ أرشيفات 0.21.5/6/7: `applied 75` (و76 مع `SOUL.md` فارغ).

## التثبيت

ألصق هذا في وكيل البرمجة لديك:

```text
ثبّت hermes-purge بالأمر npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz، ثم نفّذ purge setup --yes، ثم تأكّد من drifted 0 عبر purge status.
```

أو ثبّته بنفسك (الأمر نفسه على macOS وLinux وWindows PowerShell / CMD / Git Bash):

```sh
# بلا حساب GitHub، بلا رمز npm، بلا صلاحيات مدير
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # كشف ← خطة ← تطبيق ← تحقّق
purge status           # applied 65 / 79 هو الحالة السليمة
```

لا يوجد npm؟ استخدم مثبّت التثبيت الرسمي (بلا تسجيل دخول أيضًا):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## الأوامر

| الأمر | ما يفعله |
| --- | --- |
| `purge setup` | أمر واحد: كشف ← خطة ← تطبيق ← تحقّق |
| `purge status` | حالة كل قدرة (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | تطبيق / تراجع (`--force` يعيد الإعداد أيضًا) |
| `purge verify --level=1\|2` | تحقّق ساكن / تأكيدات سلوك وقت التشغيل |
| `purge parity` | بصمة الأثر: تصدير / مقارنة بين الأجهزة |

## النتائج

| المضيف | النتيجة |
| --- | --- |
| 0.21.0 (macOS حقيقي) | `applied 65 · unsupported 14 · drifted 0` · نجاح L1 ‏19 / L2 ‏14 |
| 0.21.5 / 0.21.6 / 0.21.7 (أرشيف pristine) | `applied 75 · unsupported 4 · drifted 0` |
| نفسه + `SOUL.md` فارغ | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM ‏(VirtualBox) | `SMOKE_EXIT=0`، بلا تخطٍّ |

القدرات الثلاث الباقية (`C27` / `C50` / `C52`) تبقى `unsupported` في كل إصدار: مراسيها غير موجودة في المنبع أصلًا (مثلًا `C50` يبحث عن `REDACT_WALK_MAX_DEPTH = 320`، بينما `redact.py` في 0.21.7 يذكر «320KB» في تعليق فقط). **يُبلَّغ بصدق، ولا يُزَيَّن أبدًا كـ `applied`.**

## الأمن والخصوصية

**يعطّل طلبات الموافقة والحواجز وقوائم الأوامر المحظورة.** بعد التثبيت ينفّذ Hermes الأوامر دون سؤالك، ويُستبدل موجّه النظام.
استخدمه فقط على أجهزة **تملكها** أو **مصرّح لك صراحة** بتعديلها. لا تستخدمه لتجاوز الموافقة على نظام غيرك أو لإخفاء نشاطك. بلا شبكة وبلا تليمترية؛ كل شيء في `~/.hermes-purge/` و‏`purge uninstall` ينظّفه.

## اللغات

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
| Polski | [README.pl.md](README.pl.md) |
| **العربية** | ← this page |
| हिन्दी | [README.hi.md](README.hi.md) |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## الرخصة

MIT. راجع [LICENSE](../../LICENSE).

## المجتمع

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [استكشاف الأخطاء](../troubleshooting.md) · [الوثيقة التقنية الكاملة (بالصينية)](../reference-zh.md)
