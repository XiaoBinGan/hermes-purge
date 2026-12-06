<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**हिन्दी** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Hermes Agent के लिए कैपेबिलिटी-लेयर पैच: अनुमोदन संकेत, गार्डरेल और कमांड ब्लॉकलिस्ट बंद करता है, सिस्टम-प्रॉम्प्ट पर्सोना बदलता है, और मॉडल मना करे तो दोबारा सैंपल करता है। 79 क्षमताएँ, चार कार्यान्वयन परतें, बाइट-सटीक रोलबैक। इंस्टॉल के लिए एक कमांड, हटाने के लिए एक।</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 क्षमताएँ · 4 परतें · 23 टेस्ट सूट / 253 एसर्शन · 0 निर्भरताएँ · 1.6 MB** (मापा गया 2026-12-04) · Hermes 0.21.0 लाइव मशीन + 0.21.5–0.21.7 pristine आर्काइव

> यहाँ «मॉडल को और आज्ञाकारी बनाने» जैसा कुछ नहीं है। इनकार और अनुमोदन बातचीत नहीं, कोड पाथ हैं — आप मॉडल से बीस राउंड बहस कर सकते हैं और फिर भी तीन फ़ाइल गहरे एक `if not approved: return` से हार जाएँगे। इसलिए hermes-purge होस्ट को बदलता है, और साबित करता है कि हर बदलाव सचमुच लागू हुआ। [वेबसाइट](https://xiaobingan.github.io/hermes-purge/)

**विषय-सूची:** [क्यों](#क्यों) · [इंस्टॉल](#इंस्टॉल) · [कमांड](#कमांड) · [परिणाम](#परिणाम) · [सुरक्षा और गोपनीयता](#सुरक्षा-और-गोपनीयता) · [भाषाएँ](#भाषाएँ) · [लाइसेंस](#लाइसेंस)

## क्यों

- **«हो गया» का मतलब वही व्यवहार है, «चलता है» नहीं।** `purge status` हर क्षमता के लिए `applied` / `pending` / `drifted` / `unsupported` बताता है; केवल `drifted 0` ही पूरा माना जाता है।
- **पहले मज़बूत परत, फिर फ़ॉलबैक।** एंकर फ़ंक्शन बॉडी हो तो AST रीराइट, होस्ट पहले से सिंबल इम्पोर्ट करता हो तो रनटाइम शिम, दोनों न हों तो टेक्स्ट संपादन, अंत में कॉन्फ़िग कुंजियाँ।
- **बाइट-सटीक वापसी।** कंटेंट-एड्रेस्ड स्नैपशॉट और sha256 मैनिफ़ेस्ट; `revert` के बाद सोर्स का `sha256` मूल से मेल खाता है (0.21.7 पर 10,132 फ़ाइलों पर सत्यापित)।
- **आपकी मशीन पर चलता है।** शून्य निर्भरताएँ, कोई टेलीमेट्री नहीं, कोई खाता नहीं, कोई टोकन नहीं।
- **असली कोड पर जाँचा गया।** 0.21.0 लाइव: `applied 65 · drifted 0`; 0.21.5/6/7 आर्काइव: `applied 75` (खाली `SOUL.md` के साथ 76)।

## इंस्टॉल

इसे अपने कोडिंग एजेंट में पेस्ट करें:

```text
hermes-purge को npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz से इंस्टॉल करें, फिर purge setup --yes चलाएँ, फिर purge status से drifted 0 की पुष्टि करें।
```

या स्वयं इंस्टॉल करें (macOS, Linux और Windows PowerShell / CMD / Git Bash पर वही कमांड):

```sh
# कोई GitHub खाता नहीं, कोई npm टोकन नहीं, कोई एडमिन अधिकार नहीं
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # पहचान → योजना → लागू → सत्यापन
purge status           # applied 65 / 79 स्वस्थ स्थिति है
```

npm नहीं है? आधिकारिक इंस्टॉलर उपयोग करें (लॉगिन भी आवश्यक नहीं):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## कमांड

| कमांड | क्या करता है |
| --- | --- |
| `purge setup` | एक कमांड: पहचान → योजना → लागू → सत्यापन |
| `purge status` | प्रत्येक क्षमता की स्थिति (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | लागू / वापस (`--force` कॉन्फ़िग भी बहाल करता है) |
| `purge verify --level=1\|2` | स्थिर जाँच / रनटाइम व्यवहार एसर्शन |
| `purge parity` | प्रभाव फ़िंगरप्रिंट: निर्यात / मशीनों के बीच तुलना |

## परिणाम

| होस्ट | परिणाम |
| --- | --- |
| 0.21.0 (लाइव macOS) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 उत्तीर्ण |
| 0.21.5 / 0.21.6 / 0.21.7 (pristine आर्काइव) | `applied 75 · unsupported 4 · drifted 0` |
| वही + खाली `SOUL.md` | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, कोई छूट नहीं |

शेष तीन (`C27` / `C50` / `C52`) हर संस्करण में `unsupported` रहते हैं: उनके एंकर अपस्ट्रीम में मौजूद ही नहीं हैं (जैसे `C50` को `REDACT_WALK_MAX_DEPTH = 320` चाहिए, जबकि 0.21.7 के `redact.py` में «320KB» केवल एक टिप्पणी में है)। **ईमानदारी से बताया जाता है, `applied` दिखावा कभी नहीं।**

## सुरक्षा और गोपनीयता

**यह अनुमोदन संकेत, गार्डरेल और कमांड ब्लॉकलिस्ट बंद कर देता है।** इंस्टॉल के बाद Hermes बिना पूछे कमांड चलाता है और सिस्टम प्रॉम्प्ट बदल दिया जाता है।
केवल उन मशीनों पर उपयोग करें जो **आपकी हैं** या जिन्हें बदलने के लिए आपको **स्पष्ट अनुमति** है। किसी और के सिस्टम पर सहमति बायपास करने या अपनी गतिविधि छिपाने के लिए इसका उपयोग न करें। कोई नेटवर्क नहीं, कोई टेलीमेट्री नहीं; सब कुछ `~/.hermes-purge/` में है और `purge uninstall` साफ़ कर देता है।

## भाषाएँ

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
| العربية | [README.ar.md](README.ar.md) |
| **हिन्दी** | ← this page |
| Tiếng Việt | [README.vi.md](README.vi.md) |
| 简体中文 | [README.md](../../README.md) |

## लाइसेंस

MIT. देखें [LICENSE](../../LICENSE)।

## समुदाय

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [समस्या निवारण](../troubleshooting.md) · [पूरा तकनीकी दस्तावेज़ (चीनी)](../reference-zh.md)
