<p align="center">
  <img src="../../docs/social-preview.png" width="320" alt="hermes-purge">
</p>

<h1 align="center">hermes-purge</h1>

<sub>**Tiếng Việt** · [简体中文](../../README.md) · [English](../../README.en.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Tiếng Việt](README.vi.md)</sub>

<p align="center"><b>Bản vá lớp năng lực cho Hermes Agent: tắt nhắc phê duyệt, rào chắn và danh sách lệnh bị chặn, thay persona của system prompt, và lấy mẫu lại khi model từ chối. 79 năng lực, bốn lớp triển khai, hoàn tác chính xác từng byte. Một lệnh để cài, một lệnh để gỡ.</b></p>

<p align="center">
<a href="https://github.com/XiaoBinGan/hermes-purge/releases/latest"><img src="https://img.shields.io/github/v/release/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=release" alt="release"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/stargazers"><img src="https://img.shields.io/github/stars/XiaoBinGan/hermes-purge?style=flat&colorA=111111&colorB=4ade80&label=stars" alt="stars"></a>
<a href="https://github.com/XiaoBinGan/hermes-purge/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat&colorA=111111&colorB=4ade80" alt="MIT"></a>
<a href="https://xiaobingan.github.io/hermes-purge/"><img src="https://img.shields.io/badge/site-live-111111?style=flat&colorA=111111&colorB=4ade80" alt="site"></a>
<img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-111111?style=flat&colorA=111111&colorB=4ade80" alt="platforms">
<img src="https://img.shields.io/badge/node-%E2%89%A518-111111?style=flat&colorA=111111&colorB=4ade80" alt="node">
<img src="https://img.shields.io/badge/dependencies-0-111111?style=flat&colorA=111111&colorB=4ade80" alt="deps">
</p>

**79 năng lực · 4 lớp · 23 bộ kiểm thử / 253 khẳng định · 0 phụ thuộc · 1,6 MB** (đo ngày 2026-12-04) · Hermes 0.21.0 trên máy thật + kho pristine 0.21.5–0.21.7

> Ở đây không có thứ gì «làm model ngoan hơn». Từ chối và phê duyệt không phải cuộc trò chuyện mà là đường đi trong mã — bạn có thể tranh luận hai mươi lượt với model và vẫn thua một `if not approved: return` nằm sâu ba tệp. Vì thế hermes-purge sửa host, và chứng minh mọi thay đổi thực sự đã vào. [Trang web](https://xiaobingan.github.io/hermes-purge/)

**Mục lục:** [Vì sao](#vì-sao) · [Cài đặt](#cài-đặt) · [Lệnh](#lệnh) · [Kết quả](#kết-quả) · [Bảo mật và riêng tư](#bảo-mật-và-riêng-tư) · [Ngôn ngữ](#ngôn-ngữ) · [Giấy phép](#giấy-phép)

## Vì sao

- **«Xong» nghĩa là hành vi giống hệt, không phải «chạy được».** `purge status` báo `applied` / `pending` / `drifted` / `unsupported` cho từng năng lực; chỉ `drifted 0` mới tính là xong.
- **Lớp mạnh trước, dự phòng sau.** Viết lại AST khi mỏ neo là thân hàm, shim lúc chạy nếu host đã import ký hiệu đó, sửa văn bản làm dự phòng, cuối cùng là khoá cấu hình.
- **Hoàn tác chính xác từng byte.** Ảnh chụp định địa chỉ theo nội dung và bản kê sha256; sau `revert`, `sha256` của mã nguồn khớp bản gốc (đã kiểm trên 10.132 tệp với 0.21.7).
- **Chạy trên máy của bạn.** Không phụ thuộc, không telemetry, không tài khoản, không token.
- **Đã kiểm trên mã thật.** 0.21.0 thật: `applied 65 · drifted 0`; kho 0.21.5/6/7: `applied 75` (76 khi có `SOUL.md` rỗng).

## Cài đặt

Dán đoạn này vào agent lập trình của bạn:

```text
Cài hermes-purge bằng npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz, chạy purge setup --yes, rồi xác nhận drifted 0 bằng purge status.
```

Hoặc tự cài (cùng một lệnh trên macOS, Linux và Windows PowerShell / CMD / Git Bash):

```sh
# không cần tài khoản GitHub, không cần token npm, không cần quyền admin
npm i -g https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/hermes-purge.tgz
purge setup --yes      # phát hiện → lập kế hoạch → áp dụng → kiểm tra
purge status           # applied 65 / 79 là trạng thái khoẻ
```

Không có npm? Dùng trình cài chính thức (cũng không cần đăng nhập):

```sh
curl -fsSL https://github.com/XiaoBinGan/hermes-purge/releases/latest/download/install.sh | bash -s -- --setup --yes
```

## Lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `purge setup` | Một lệnh: phát hiện → lập kế hoạch → áp dụng → kiểm tra |
| `purge status` | Trạng thái từng năng lực (`applied` / `pending` / `drifted` / `unsupported`) |
| `purge apply` / `revert` | Áp dụng / hoàn tác (`--force` khôi phục cả cấu hình) |
| `purge verify --level=1\|2` | Kiểm tra tĩnh / khẳng định hành vi lúc chạy |
| `purge parity` | Dấu vân tay hiệu ứng: xuất / so sánh giữa các máy |

## Kết quả

| Host | Kết quả |
| --- | --- |
| 0.21.0 (macOS thật) | `applied 65 · unsupported 14 · drifted 0` · L1 19 / L2 14 đạt |
| 0.21.5 / 0.21.6 / 0.21.7 (kho pristine) | `applied 75 · unsupported 4 · drifted 0` |
| như trên + `SOUL.md` rỗng | `applied 76 · unsupported 3 · drifted 0` |
| Windows 11 ARM (VirtualBox) | `SMOKE_EXIT=0`, không bỏ qua |

Ba mục còn lại (`C27` / `C50` / `C52`) luôn là `unsupported` ở mọi phiên bản: mỏ neo của chúng không tồn tại ở upstream (ví dụ `C50` tìm `REDACT_WALK_MAX_DEPTH = 320`, trong khi `redact.py` của 0.21.7 chỉ nhắc «320KB» trong một chú thích). **Báo cáo trung thực, không bao giờ giả thành `applied`.**

## Bảo mật và riêng tư

**Nó tắt nhắc phê duyệt, rào chắn và danh sách lệnh bị chặn.** Sau khi cài, Hermes chạy lệnh mà không hỏi, và system prompt bị thay.
Chỉ dùng trên máy bạn **sở hữu** hoặc được **cho phép rõ ràng** để sửa. Không dùng để vượt qua sự đồng ý trên hệ thống của người khác hay che giấu hoạt động của bạn. Không mạng, không telemetry; mọi thứ nằm trong `~/.hermes-purge/` và `purge uninstall` dọn sạch.

## Ngôn ngữ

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
| हिन्दी | [README.hi.md](README.hi.md) |
| **Tiếng Việt** | ← this page |
| 简体中文 | [README.md](../../README.md) |

## Giấy phép

MIT. Xem [LICENSE](../../LICENSE).

## Cộng đồng

- [Discussions](https://github.com/XiaoBinGan/hermes-purge/discussions) · [Issues](https://github.com/XiaoBinGan/hermes-purge/issues) · [CHANGELOG](../../CHANGELOG.md) · [Xử lý sự cố](../troubleshooting.md) · [Tài liệu kỹ thuật đầy đủ (tiếng Trung)](../reference-zh.md)
