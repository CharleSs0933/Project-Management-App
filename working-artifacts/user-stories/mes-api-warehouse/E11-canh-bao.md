# E11 — Cảnh báo & thông báo

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `LotExpirationScannerExecutor` (đọc `lotExpDateBefore`, `lotExpRepeatDateBefore` từ Alert Configuration; ghi `notificationSentDate` trên kiện), `NotificationServiceImpl` (gửi qua Kafka tới service thông báo, theo mã cảnh báo như `TT_LO_LNE_WR`). Độ tin cậy: **Confirmed** trừ khi ghi khác.

## Cập nhật v0.5 — Điều phối giao hàng (E17)

| Mã | Sự kiện | Người nhận | Kênh | Nguồn |
|---|---|---|---|---|
| EV-28 | Đơn FLASH sẵn sàng soạn (đã duyệt, đủ hàng) | WHM kho xuất | In-app | US-173 |
| EV-29 | Lần giao bị dời sang ngày sau khi đóng kho | SAL phụ trách đơn, WHM | In-app | US-176 |
| EV-30 | Hệ thống tự đóng kho lúc 00:00 (kèm tóm tắt) | WHM | In-app + Email | US-176 |

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-101 | Tồn an toàn và cảnh báo **theo từng kho** (item × kho) — Q-17 đã trả lời; bỏ chữ *Open* ở AC 1. | Q-17 |
| US-102 | Lưu thông báo **90 ngày** — đã xác nhận, bỏ nhãn *Assumption* ở AC 8. Thêm **EV-26** *Kiện đến ngày tái kiểm, đã chuyển về Chờ QC* → QA, WHM kho chứa (In-app + Email, nguồn US-041) và **EV-27** *Kiện nằm ở kho Thất lạc quá hạn* → WHM (In-app, nguồn US-055). | Q-20 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-100, US-101 | Job chạy theo múi giờ cấu hình ở US-008; job của phân hệ đang tắt không chạy (US-007 AC 7). US-101: khả dụng theo công thức US-122. | US-007, US-008 |
| US-102 | Thêm sự kiện **EV-14…EV-25** (bảng dưới). EV-01 và EV-11 được tổng quát hóa thành EV-25 khi có luồng duyệt nhiều bước. | DC-06, DC-07 |

**Sự kiện bổ sung (v0.2)**

| Mã | Sự kiện | Người nhận | Kênh mặc định | Story nguồn |
|---|---|---|---|---|
| EV-14 | Bước duyệt quá hạn | Người duyệt của bước, người lập | In-app + Email | US-006 |
| EV-15 | Đến giờ nhắc lịch hẹn chăm sóc KH | Người được giao | In-app | US-111 |
| EV-16 | Đơn bán chờ duyệt | Người duyệt bước hiện tại | In-app + Email | US-121 |
| EV-17 | Đơn bán được duyệt / bị từ chối | Người lập, NV bán | In-app | US-121 |
| EV-18 | Đơn giữ hàng quá hạn chưa soạn | NV bán, WHM | In-app | US-122 |
| EV-19 | Soạn thiếu / kiện cần kiểm tra | WHM | In-app | US-131 |
| EV-20 | Đợt soạn được phát hành | Người soạn | In-app | US-130 |
| EV-21 | Đơn đã xuất kho | NV bán | In-app | US-133 |
| EV-22 | Giao hàng thất bại | NV bán, WHM | In-app + Email | US-133 |
| EV-23 | Hóa đơn sắp đến hạn / quá hạn thanh toán | NV phụ trách KH, ACC | In-app + Email | US-140 |
| EV-24 | Phát hành hóa đơn điện tử thất bại | ACC | In-app + Email | US-123 |
| EV-25 | Chứng từ chờ tôi duyệt (mọi loại chứng từ, mọi bước) | Người duyệt của bước | In-app + Email | US-006 |


---

## US-100 — Cảnh báo lô sắp hết hạn và đã hết hạn

| Thuộc tính | Giá trị |
|---|---|
| Epic | E11 Cảnh báo |
| Vai trò | WHM, QA (người nhận); SCH (hệ thống) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-033, US-012 |
| Truy vết | C10.1, C0.4 · F-26 · O2 · `LotExpirationScannerExecutor` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn mỗi ngày nhận danh sách các lô sắp hết hạn và đã hết hạn còn trong kho, để kịp ưu tiên sử dụng, trả NCC hoặc hủy.

**Cấu hình (C0.4)**

| Tham số | Kiểu | Mặc định | Nguồn |
|---|---|---|---|
| Giờ chạy hằng ngày | HH:mm | 07:00 | Hệ thống cũ: giờ/phút cấu hình, cron `0 mm HH * * ?` |
| Số ngày báo trước hạn (N) | Số nguyên ≥ 0 | 30 | `lotExpDateBefore`; item có thể ghi đè (US-012) |
| Chu kỳ nhắc lại (R ngày) | Số nguyên ≥ 0 | 7 | `lotExpRepeatDateBefore`; 0 = nhắc mỗi ngày |
| Người nhận | Theo vai trò + theo kho | WHM, QA của kho | Mới |
| Kênh | In-app / Email | Cả hai | — |

**Acceptance criteria**

1. **Sắp hết hạn** — *Given* N = 30, hôm nay 08/11, *When* job chạy, *Then* chọn các kiện `ACTIVE` có remain > 0 và HSD trong [08/11, 08/12]. Người nhận của kho chứa kiện nhận được một thông báo tổng hợp, nhóm theo ngày hết hạn → item → lô gốc, có số kiện, tổng SL và vị trí.
2. **Chu kỳ nhắc** — *Given* R = 7, kiện S1 đã được nhắc ngày 01/11, *When* job chạy ngày 05/11, *Then* không nhắc S1. Ngày 08/11 thì nhắc lại và cập nhật ngày nhắc gần nhất.
3. **Đã hết hạn** — Kiện có HSD < hôm nay, còn tồn, được báo trong mục riêng "Đã hết hạn" **mỗi lần job chạy** cho tới khi được xử lý (xuất/hủy). *Khác hệ thống cũ: cũ gộp "HSD ≤ ngày mục tiêu" vào danh sách hết hạn, nên kiện sắp hết hạn bị báo trùng hai lần.*
4. **Item ghi đè N** — Item có "Số ngày cảnh báo trước hạn" riêng thì dùng giá trị của item.
5. **Không có kiện nào** — Không gửi thông báo rỗng.
6. **Email** — Có bảng tóm tắt, tối đa 200 dòng; vượt quá thì đính kèm Excel. Có liên kết mở màn tồn kho đã lọc sẵn "Sắp hết hạn trong N ngày".
7. **Hiệu lực cấu hình** — Đổi giờ chạy thì có hiệu lực từ lần chạy kế tiếp, không cần khởi động lại hệ thống. *Hệ thống cũ cập nhật lịch qua Kafka `lot.expiration-job`.*
8. **Lỗi gửi** — Lỗi gửi email không làm hỏng thông báo in-app. Lỗi được ghi log, thử lại 3 lần. Ngày nhắc chỉ được cập nhật khi đã gửi thành công ít nhất một kênh.
9. Kiện `PENDING/FAILED` vẫn nằm trong cảnh báo, kèm cột trạng thái QC.

---

## US-101 — Cảnh báo item dưới tồn an toàn

| Thuộc tính | Giá trị |
|---|---|
| Epic | E11 · Vai trò: WHM, PUR (người nhận) · Should / S |
| Phụ thuộc | US-090, US-012 |
| Truy vết | C9.5 · **Mới** — hệ thống cũ chỉ có bộ lọc trên màn on-hand |

**Phát biểu:** Là **Quản lý kho**, tôi muốn được báo khi tồn khả dụng của một mặt hàng xuống dưới mức an toàn, để kịp đề nghị mua bổ sung.

**Acceptance criteria**

1. Job chạy hằng ngày cùng giờ với US-100. Job chọn các item có tồn an toàn > 0 và **Khả dụng** (công thức US-090), tính theo phạm vi cấu hình (từng kho hoặc toàn công ty — *Open*), nhỏ hơn tồn an toàn.
2. Thông báo gửi cho WHM và PUR, gồm item, kho, khả dụng, tồn an toàn, thiếu bao nhiêu, và số lượng đang đặt trên các PO `APPROVED/IN_PROGRESS` còn phải nhận.
3. **Chống lặp** — Một item đã được báo thì không báo lại cho tới khi khả dụng trở lại ≥ tồn an toàn rồi lại xuống dưới, hoặc sau R ngày (dùng chung chu kỳ nhắc của US-100).
4. Item ngừng hoạt động không được cảnh báo.

---

## US-102 — Thông báo theo sự kiện nghiệp vụ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E11 · Vai trò: mọi vai trò (người nhận) · Must / M |
| Phụ thuộc | US-001, US-002 |
| Truy vết | C10.2 · F-27 · `NotificationServiceImpl` |

**Phát biểu:** Là **người tham gia quy trình**, tôi muốn nhận thông báo khi có chứng từ cần tôi xử lý hoặc có sự cố, để không phải liên tục mở hệ thống kiểm tra.

**Danh mục sự kiện (MVP)**

| Mã | Sự kiện | Người nhận | Kênh mặc định | Story nguồn |
|---|---|---|---|---|
| EV-01 | PO gửi duyệt | APR | In-app + Email | US-020 |
| EV-02 | PO được duyệt / bị từ chối | Người lập PO | In-app + Email | US-022 |
| EV-03 | Phiếu nhập hoàn tất | WHM kho nhận; QA nếu có kiện `PENDING` | In-app | US-033 |
| EV-04 | Lô không đạt QC | WHM kho chứa; người phụ trách chứng từ đang giữ kiện | In-app + Email | US-040 |
| EV-05 | Yêu cầu chuyển kho được phát hành | WHK kho đi | In-app | US-050 |
| EV-06 | Phiếu soạn được xác nhận (hàng đang tới) | WHK kho đến | In-app | US-052 |
| EV-07 | Nhận thiếu / thất lạc | WHM kho đi và kho đến | In-app + Email | US-055 |
| EV-08 | Phiếu xuất được phát hành | WHK kho xuất | In-app | US-061 |
| EV-09 | Phiếu xuất treo quá hạn | WHM | In-app | US-063 |
| EV-10 | Lệnh kiểm kê phát hành / bắt đầu / kết thúc | Người kiểm, người duyệt, WHK của kho | In-app + Email | US-080, US-081, US-085 |
| EV-11 | Kết quả kiểm kê chờ duyệt / bị từ chối | Người duyệt / người kiểm | In-app | US-084 |
| EV-12 | Lô sắp / đã hết hạn | Theo US-100 | In-app + Email | US-100 |
| EV-13 | Dưới tồn an toàn | Theo US-101 | In-app + Email | US-101 |

**Acceptance criteria**

1. Mỗi sự kiện ở bảng trên phát sinh thông báo tới đúng người nhận, có lọc theo kho được gán (US-002).
2. Thông báo có tiêu đề, nội dung ngắn (mã chứng từ, hành động, người thực hiện, thời điểm) và liên kết mở chứng từ.
3. Biểu tượng chuông trên thanh đầu trang hiển thị số chưa đọc. Danh sách thông báo đánh dấu đã đọc được, từng cái hoặc tất cả.
4. Người thực hiện hành động không nhận thông báo về chính hành động của mình.
5. **Không chặn nghiệp vụ** — Gửi thông báo thất bại không làm giao dịch nghiệp vụ thất bại (gửi bất đồng bộ, sau khi commit).
6. ADM bật/tắt được từng sự kiện và từng kênh cho từng sự kiện. Người dùng tự tắt được email cho các sự kiện không bắt buộc. *Should.*
7. Email dùng mẫu theo sự kiện, tiếng Việt (tiếng Anh là *Should*).
8. Lưu thông báo 90 ngày. *Assumption.*

**Ngoài phạm vi:** thông báo đẩy trên di động, SMS, Zalo/Teams.
