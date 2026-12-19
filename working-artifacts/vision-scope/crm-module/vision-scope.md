# Vision & Scope — Phân hệ CRM tích hợp WMS

| Mục | Nội dung |
|---|---|
| Sản phẩm | WMS (quản lý kho theo lô/serial + bán hàng + công nợ + giá vốn) — bản cài đặt riêng cho từng doanh nghiệp (DC-05) |
| Phân hệ | **CRM — Quản lý quan hệ khách hàng** (mở rộng phân hệ Bán hàng E12/E13) |
| Mục đích | Thống nhất tầm nhìn, phạm vi và thứ tự phát hành của CRM trước khi phân rã chức năng và viết user story |
| Đối tượng đọc | Chủ dự án / PO, khách hàng (người quyết định phạm vi), BA, Solution Architect, Dev lead, QA |
| Ngày · Phiên bản | 2026-12-12 · **Draft v0.2** |
| Tác giả · Người duyệt | BA Agent · *Chưa duyệt* |
| Trạng thái | **v0.2:** chủ dự án đã trả lời Q-CRM-02, 04, 05, 06 (2026-12-12). Story đợt CRM-1 đã viết: [E18](../../user-stories/mes-api-warehouse/E18-crm.md). Câu hỏi còn lại ở §9 chưa trả lời |

**Nhãn độ tin cậy:** **Confirmed** (có trong tài liệu đã duyệt hoặc trong mã) · **Inferred** (BA đề xuất theo thông lệ, cần xác nhận) · **Open** (chưa đủ thông tin).

---

## 1. Giới thiệu

### 1.1 Bối cảnh

Yêu cầu: *"xây dựng thêm hệ thống CRM tích hợp vào sản phẩm hiện tại"*. Yêu cầu chưa nêu mục tiêu kinh doanh, người dùng hay chức năng cụ thể. Vì vậy tài liệu này:

- ghi lại những gì sản phẩm **đã có** liên quan tới khách hàng (§2.4),
- đề xuất phần CRM **còn thiếu** và cách gắn vào phần đã có (§5, §6),
- liệt kê các quyết định khách hàng phải đưa ra trước khi viết story (§9).

Mọi tính năng ở §5 là **Inferred** cho tới khi khách hàng xác nhận.

### 1.2 Tài liệu đã đọc

| Tài liệu | Phiên bản | Dùng cho | Độ tin cậy |
|---|---|---|---|
| [Product Brief](../mes-api-warehouse/product-brief.md) §0 | v0.5 | Định vị sản phẩm, DC-01…DC-08, phạm vi release | Confirmed |
| [E12 Khách hàng & giá bán](../../user-stories/mes-api-warehouse/E12-khach-hang-gia-ban.md) | v0.2 | US-110, US-111, US-112, US-113 — phạm vi KH đã duyệt | Confirmed |
| [E13 Bán hàng & hóa đơn](../../user-stories/mes-api-warehouse/E13-ban-hang-hoa-don.md) | — | "Báo giá như chứng từ riêng có vòng đời" là **R2, ngoài phạm vi** | Confirmed |
| [PROGRESS.md](../../../PROGRESS.md) | 2026-12-11 | Trạng thái viết mã US-110, US-111, US-124 | Confirmed (mã), một phần chưa chạy trên PostgreSQL |
| `wms-backend/wms-sales` (service, migration `V1_1`, `V1_16`) | — | Đối chiếu dữ liệu KH, hoạt động, việc đã có | Confirmed |
| [Kịch bản hằng ngày — Bán hàng 02](../../../docs/kich-ban-hang-ngay/03-ban-hang/02-khach-hang-cham-soc.md) | — | Cách người dùng đang chăm sóc KH | Confirmed |

**Chưa có:** biên bản phỏng vấn về CRM, quy trình bán hàng hiện tại của khách hàng (từ lúc có khách tiềm năng tới lúc chốt đơn), số liệu nền (số KH, số nhân viên bán hàng, số báo giá mỗi tháng), danh sách kênh liên lạc khách hàng đang dùng.

---

## 2. Định vị

### 2.1 Cơ hội kinh doanh

Doanh nghiệp mục tiêu là doanh nghiệp vừa và nhỏ **chưa có hệ thống nào** (DC-01). Sau khi go-live R1, họ quản lý kho, đơn bán và công nợ trên WMS. Phần **trước khi có đơn** (tìm khách, theo đuổi cơ hội, báo giá, thương lượng) và phần **sau bán** (khiếu nại, chăm sóc định kỳ) thường vẫn nằm trong Excel, Zalo cá nhân và trí nhớ của nhân viên bán hàng. *(Inferred — cần khách hàng xác nhận ở Q-CRM-01.)*

Nếu doanh nghiệp mua thêm một CRM riêng, họ phải nhập khách hàng hai nơi, và CRM đó không thấy tồn kho, hạn mức công nợ hay lô hàng đã giao.

### 2.2 Phát biểu vấn đề

| Vấn đề | Ai bị ảnh hưởng | Tác động | Giải pháp tốt sẽ mang lại |
|---|---|---|---|
| Khách tiềm năng và cơ hội bán hàng không được ghi lại trên hệ thống | SAL, SAM | Quản lý không biết doanh số sắp tới; nhân viên nghỉ việc thì mất khách | Mọi cơ hội có chủ, có giai đoạn, có giá trị và bước tiếp theo |
| Báo giá làm bằng Excel, giá và tồn không khớp hệ thống | SAL, KH | Báo sai giá, hứa giao hàng không có sẵn, phải nhập lại thành đơn | Báo giá lấy giá theo bảng giá (US-112), thấy tồn khả dụng, chuyển thành đơn bán một bước |
| Khiếu nại sau bán (sai hàng, hàng lỗi, giao trễ) không có nơi theo dõi | SAL, kho, QC, KH | Xử lý chậm, không biết khiếu nại thuộc lô nào, lặp lại lỗi | Mỗi khiếu nại có người xử lý, hạn, liên kết tới đơn/phiếu giao/kiện và phiếu trả hàng |
| Không đo được hiệu quả bán hàng ngoài doanh số | SAM, chủ doanh nghiệp | Không biết tỷ lệ chốt, nguyên nhân thua, nhân viên nào cần hỗ trợ | Báo cáo phễu, tỷ lệ thắng, lý do thua, mục tiêu theo nhân viên |

### 2.3 Định vị sản phẩm

> **Dành cho** doanh nghiệp thương mại, phân phối đã dùng WMS để quản lý kho, bán hàng và công nợ,
> **cần** theo dõi khách hàng từ lúc là khách tiềm năng tới khi mua lặp lại và khi có khiếu nại,
> **phân hệ CRM** là phần quản lý khách hàng tiềm năng, cơ hội bán hàng, báo giá và chăm sóc sau bán **dùng chung dữ liệu khách hàng, giá, tồn kho và công nợ** với WMS,
> **mang lại** một nơi duy nhất để nhân viên bán hàng làm việc từ đầu tới cuối, và quản lý thấy được doanh số sắp tới.
> **Khác với** CRM độc lập (phải đồng bộ dữ liệu, không thấy kho), CRM của WMS **báo giá theo tồn khả dụng và hạn mức công nợ thật, và truy khiếu nại tới tận kiện/lô đã giao**.

### 2.4 Hiện trạng: những gì sản phẩm đã có

| Năng lực CRM | Đã có trong WMS | Nguồn | Độ tin cậy |
|---|---|---|---|
| Hồ sơ KH, nhóm KH, người liên hệ, địa chỉ giao, MST, hạn mức, NV phụ trách, chi nhánh | Có | US-110, migration sales `V1_1` | Confirmed (backend chạy trên PostgreSQL; giao diện chỉ kiểm `tsc`) |
| Phạm vi dữ liệu "Của tôi / Toàn công ty" | Có | US-110 AC 6 | Confirmed. **"Chi nhánh" chưa có** — đang coi như "Của tôi" |
| Màn KH 360: tổng quan 12 tháng, đơn hàng, hóa đơn & công nợ | Có | US-111 AC 1, `CustomerInsightService` | Confirmed (mã), chưa chạy trên PostgreSQL |
| Ghi hoạt động chăm sóc (gọi, gặp, email, tin nhắn) | Có | US-111, `customer_activity` | Confirmed (mã) |
| Lịch hẹn / việc, nhắc in-app EV-15, "Việc của tôi" | Có | US-111 AC 3, `customer_task` | Confirmed (mã) |
| Báo cáo KH lâu chưa mua + xuất Excel | Có | US-111 AC 4 | Confirmed (mã) |
| Bảng giá theo KH/nhóm, bậc số lượng; chính sách chiết khấu | Có | US-112, US-113 | Confirmed (mã) |
| Hàng bán bị trả lại, hóa đơn điều chỉnh | Có | US-124 | Confirmed (mã) |
| In đơn đặt hàng / báo giá PDF | Có, **chỉ in từ đơn bán** | US-120 AC 11 | Confirmed |
| Thông báo in-app theo sự kiện, bộ máy duyệt nhiều cấp, audit, bật/tắt phân hệ | Có (dùng chung) | US-006, US-007, US-102 | Confirmed |
| Khách hàng tiềm năng (lead) | **Chưa có** | — | — |
| Cơ hội bán hàng (pipeline) | **Chưa có** — đã ghi là ngoài phạm vi US-111 | E12 | Confirmed |
| Báo giá là chứng từ có vòng đời | **Chưa có** — E13 xếp R2 | E13 | Confirmed |
| Khiếu nại / yêu cầu hỗ trợ sau bán | **Chưa có** | — | — |
| Phân khúc KH, chiến dịch, gửi email/SMS hàng loạt | **Chưa có** — ngoài phạm vi US-111 | E12 | Confirmed |
| Mục tiêu doanh số theo nhân viên | **Chưa có** | — | — |

**Kết luận:** CRM không phải một hệ thống mới tách rời. Đây là phần **mở rộng của phân hệ Bán hàng**: thêm đầu phễu (lead, cơ hội, báo giá), thêm sau bán (khiếu nại), và thêm đo lường. Nó dùng lại hồ sơ KH, giá, tồn, công nợ, duyệt và thông báo đã có.

---

## 3. Bên liên quan và người dùng

### 3.1 Bên liên quan

| Vai trò | Đại diện cho | Trách nhiệm với CRM | Quyền quyết định |
|---|---|---|---|
| Khách hàng (doanh nghiệp sử dụng) | Chủ doanh nghiệp / giám đốc kinh doanh | Nêu mục tiêu, duyệt phạm vi, trả lời §9 | Phạm vi, ưu tiên, thời điểm phát hành |
| Chủ dự án / PO | Sản phẩm WMS | Cân phạm vi CRM với nợ kiểm chứng R1 | Thứ tự xây dựng |
| BA | — | Phân rã, viết story, truy vết | Đề xuất |
| Solution Architect / Dev lead | — | Đặt CRM vào kiến trúc modular monolith, ADR | Thiết kế kỹ thuật (§4.3) |
| QA | — | Chiến lược kiểm thử phân hệ mới | Tiêu chí chất lượng |

### 3.2 Người dùng

| Vai trò | Mã | Mới? | Dùng CRM để | Thành công khi |
|---|---|---|---|---|
| Nhân viên bán hàng | SAL | Có sẵn | Ghi lead, theo đuổi cơ hội, lập báo giá, chuyển thành đơn, ghi hoạt động | Mọi khách đang theo có bước tiếp theo; báo giá ra trong vài phút, đúng giá, đúng hàng có sẵn |
| Quản lý bán hàng | SAM | Có sẵn | Xem phễu, dự báo, duyệt báo giá dưới giá sàn, giao mục tiêu, chia lead | Biết doanh số dự kiến tháng sau; thấy nhân viên nào tắc ở giai đoạn nào |
| Chăm sóc khách hàng | CSK | **Đề xuất mới** (Q-CRM-07) | Tiếp nhận và xử lý khiếu nại, gọi chăm sóc định kỳ | Khiếu nại đóng đúng hạn, khách không phải gọi lại nhiều lần |
| Marketing | MKT | **Đề xuất mới, chỉ khi có chiến dịch** (Q-CRM-08) | Lập danh sách phân khúc, nhập lead từ sự kiện, gửi chiến dịch | Biết lead đến từ nguồn nào và nguồn nào ra đơn |
| Kho / QC | WHM, QC | Có sẵn | Nhận khiếu nại liên quan hàng, lô; trả lời nguyên nhân | Khiếu nại tới đúng người, kèm kiện/lô |
| Kế toán | ACC | Có sẵn | Xem hạn mức, nợ quá hạn của KH khi báo giá lớn | Không có báo giá vượt hạn mức mà không ai biết |
| Quản trị hệ thống | ADM | Có sẵn | Bật phân hệ CRM, cấu hình giai đoạn pipeline, nguồn lead, lý do thua | Cấu hình được mà không cần sửa mã |

### 3.3 Môi trường người dùng *(Inferred, chờ Q-CRM-03)*

- Làm việc trên **web**; nhân viên bán hàng đi thị trường cần dùng được trên **điện thoại** (giao diện web đáp ứng; PDA không dùng cho CRM).
- Kênh liên lạc với khách tại Việt Nam chủ yếu là **điện thoại và Zalo**, email cho báo giá và hóa đơn.
- Khối lượng: chưa có số liệu. Cần số KH, số lead mỗi tháng, số nhân viên bán hàng để đặt yêu cầu hiệu năng.

---

## 4. Tổng quan sản phẩm

### 4.1 Ngữ cảnh

```
                 +-------------------- WMS (một bản cài đặt) ---------------------+
 Lead (web form, |                                                                 |
 Excel, sự kiện) |   +---------- CRM (mới) ----------+     +--- Bán hàng (có) ---+  |
 ---------------->|   | Lead -> Cơ hội -> Báo giá  ---+---->| Khách hàng (US-110) |  |
                 |   | Khiếu nại, Phân khúc, Mục tiêu|     | Bảng giá, Chiết khấu|  |
                 |   +----+-----------------+--------+     | Đơn bán, Trả hàng   |  |
                 |        |                 |              +----------+----------+  |
                 |        | tồn khả dụng,   | hạn mức, nợ             |             |
                 |        | kiện/lô đã giao | quá hạn                 |             |
                 |   +----v-----+     +-----v------+     +-----------v----------+  |
                 |   | Kho      |     | Công nợ    |     | Nền tảng: quyền, duyệt|  |
                 |   +----------+     +------------+     | thông báo, audit     |  |
                 |                                       +----------------------+  |
                 +------------------------------+----------------------------------+
                                                | (giai đoạn sau, Q-CRM-09)
                                   Email SMTP, Zalo OA/ZNS, SMS, tổng đài
```

### 4.2 Nguyên tắc tích hợp *(đề xuất)*

| # | Nguyên tắc | Lý do |
|---|---|---|
| P-01 | **Một hồ sơ khách hàng duy nhất** là `customer` của US-110. CRM không tạo bảng khách hàng thứ hai | Tránh nhập hai lần, giữ hạn mức, bảng giá, công nợ ở một chỗ |
| P-02 | Lead **chưa phải khách hàng**: lưu riêng, chỉ thành `customer` khi chuyển đổi (Q-CRM-04) | Danh sách chọn KH trên đơn bán không lẫn hàng trăm khách tiềm năng |
| P-03 | Báo giá **lấy giá qua quy tắc của US-112/US-113**, không có quy tắc giá riêng | Báo giá và đơn bán luôn ra cùng một giá |
| P-04 | Chuyển báo giá thành đơn bán đi qua **luồng tạo đơn của US-120** (kiểm hạn mức, giữ hàng, duyệt) | Không có đường tắt bỏ qua kiểm soát |
| P-05 | CRM là **phân hệ bật/tắt được** (US-007). Tắt CRM thì bán hàng vẫn chạy như hiện nay | DC-05: khác biệt giữa khách hàng xử lý bằng cấu hình |
| P-06 | Dùng lại thông báo (EV), duyệt nhiều cấp (US-006), phạm vi dữ liệu (US-005), audit | Không xây lại năng lực nền |
| P-07 | US-111 (hoạt động, việc) trở thành một phần của CRM; hoạt động gắn được với lead, cơ hội, khiếu nại ngoài KH | Một dòng thời gian cho mỗi khách |

### 4.3 Câu hỏi kiến trúc chuyển cho Solution Architect

Không thuộc quyết định của BA; ghi lại để có ADR:

- CRM là module Maven riêng (`wms-crm`, schema `crm`) hay nằm trong `wms-sales`? Cân nhắc quy tắc ArchUnit hiện có và việc bật/tắt phân hệ.
- Cổng (port) nào cần thêm ở `wms-core` để CRM đọc tồn khả dụng, hạn mức, kiện đã giao mà không phụ thuộc trực tiếp module khác.
- Lưu trữ tệp đính kèm cho báo giá và khiếu nại (đã có cơ chế ở `SalesInvoiceAttachmentService` — dùng lại được không).

### 4.4 Dữ liệu chính *(mức khái niệm)*

| Đối tượng | Liên kết | Ghi chú |
|---|---|---|
| Lead (khách tiềm năng) | → `customer` khi chuyển đổi | Nguồn, trạng thái, người phụ trách |
| Cơ hội | `customer` (hoặc lead), người phụ trách | Giai đoạn, giá trị dự kiến, xác suất, ngày dự kiến chốt, lý do thắng/thua |
| Báo giá + dòng | cơ hội, `customer`, item/ĐVT, bảng giá | Phiên bản, hiệu lực, trạng thái; → `sales_order` |
| Khiếu nại / yêu cầu | `customer`, đơn bán, phiếu giao, kiện/lô, phiếu trả | Loại, mức độ, hạn xử lý, người xử lý |
| Phân khúc | điều kiện trên `customer` và lịch sử mua | Danh sách động |
| Mục tiêu | người dùng, kỳ | Số thực đạt lấy từ hóa đơn đã phát hành |
| Hoạt động, việc | mở rộng `customer_activity`, `customer_task` | Gắn thêm lead/cơ hội/khiếu nại |

---

## 5. Tính năng

Ưu tiên theo MoSCoW **cho phân hệ CRM**, không phải cho cả sản phẩm. Tất cả là **Inferred**.

| ID | Tính năng | Mô tả | Lợi ích cho người dùng | Ưu tiên | Dựa trên |
|---|---|---|---|---|---|
| CRM-F01 | Khách hàng tiềm năng | Nhập tay, import Excel; nguồn lead; trạng thái (Mới, Đang liên hệ, Đạt, Không đạt); cảnh báo trùng theo MST/điện thoại với lead và KH đã có; chia lead cho nhân viên; **chuyển thành KH** (tạo `customer` theo US-110, mang theo người liên hệ, hoạt động) | Không mất khách tiềm năng; biết nguồn nào hiệu quả | Must | §2.2 dòng 1 |
| CRM-F02 | Cơ hội bán hàng (pipeline) | Giai đoạn cấu hình được; giá trị dự kiến, xác suất, ngày dự kiến chốt; bảng kanban kéo-thả; thắng/thua bắt buộc lý do; cơ hội không có bước tiếp theo bị đánh dấu | SAM thấy doanh số sắp tới; SAL biết việc tiếp theo | Must | §2.2 dòng 1; vượt ngoài phạm vi US-111 |
| CRM-F03 | Báo giá có vòng đời | Lập từ cơ hội hoặc từ KH; giá theo US-112/113; hiện tồn khả dụng và hạn mức còn lại của KH; phiên bản; hiệu lực; dưới giá tối thiểu thì đi luồng duyệt (US-006); gửi PDF qua email; **chuyển thành đơn bán** (một phần hoặc toàn bộ) | Báo giá nhanh, đúng giá, không nhập lại thành đơn | Must | §2.2 dòng 2; E13 "R2" |
| CRM-F04 | Dòng thời gian khách hàng 360 | Gộp hoạt động, cơ hội, báo giá, đơn, phiếu giao, hóa đơn, thu tiền, trả hàng, khiếu nại trên một dòng thời gian ở màn KH (mở rộng US-111) | Trước cuộc gọi, biết hết mọi chuyện với khách | Must | US-111 |
| CRM-F05 | Khiếu nại và yêu cầu sau bán | Tiếp nhận (loại, mức độ, mô tả, ảnh); liên kết đơn/phiếu giao/**kiện, lô**; giao người xử lý (SAL, kho, QC); hạn xử lý và nhắc; dẫn sang phiếu trả hàng (US-124) khi cần; đóng kèm nguyên nhân | Xử lý nhanh; biết lô nào hay bị khiếu nại | Should | §2.2 dòng 3 |
| CRM-F06 | Báo cáo CRM | Phễu theo giai đoạn, tỷ lệ thắng, lý do thua, dự báo doanh số (giá trị × xác suất), hoạt động theo nhân viên, khiếu nại quá hạn; xuất Excel | SAM ra quyết định dựa trên số liệu | Must (phễu, dự báo) / Should (phần còn lại) | §2.2 dòng 4 |
| CRM-F07 | Mục tiêu doanh số | Giao mục tiêu theo nhân viên/chi nhánh theo tháng; số đạt tính từ hóa đơn đã phát hành trừ hóa đơn điều chỉnh | Nhân viên tự theo dõi tiến độ | Should | §2.2 dòng 4 |
| CRM-F08 | Phân khúc khách hàng | Danh sách động theo nhóm KH, khu vực, NV phụ trách, ngày mua gần nhất, doanh số, tần suất (RFM); dùng cho việc chăm sóc hàng loạt | Chăm sóc đúng nhóm khách | Should | Mở rộng báo cáo "KH lâu chưa mua" |
| CRM-F09 | Nhắc mua lại theo chu kỳ | Từ lịch sử mua, ước chu kỳ mua từng mặt hàng của KH và tạo việc nhắc trước khi khách sắp hết hàng | Tăng đơn lặp lại; tận dụng dữ liệu kho mà CRM độc lập không có | Could | Lịch sử hóa đơn US-111 |
| CRM-F10 | Chiến dịch và gửi hàng loạt | Gửi email theo phân khúc (SMTP của doanh nghiệp); ghi kết quả vào dòng thời gian | Giữ liên lạc với nhiều khách cùng lúc | Could | Ngoài phạm vi US-111 |
| CRM-F11 | Tích hợp kênh liên lạc | Zalo OA / ZNS, SMS brandname, tổng đài (click-to-call, ghi âm), web form nhận lead | Ghi nhận tương tác tự động | Won't (đợt này) | Phụ thuộc nhà cung cấp, chi phí |
| CRM-F12 | Ứng dụng di động cho nhân viên thị trường | Check-in vị trí khi gặp khách, lộ trình viếng thăm | Quản lý nhân viên đi tuyến | Won't (đợt này) | Chưa có bằng chứng nhu cầu |

---

## 6. Phạm vi

### 6.1 Trong phạm vi *(đề xuất, chờ duyệt)*

| Đợt | Tính năng | Kết quả có thể kiểm chứng |
|---|---|---|
| **CRM-1** | F01, F02, F03, F04, F06 (phễu + dự báo) | Một lead đi được tới đơn bán đã duyệt mà không nhập lại dữ liệu; SAM xem được phễu và dự báo tháng tới |
| **CRM-2** | F05, F06 (phần còn lại), F07, F08 | Khiếu nại truy được tới kiện/lô và phiếu trả; nhân viên thấy % đạt mục tiêu |
| **CRM-3** | F09, F10 | Việc nhắc mua lại sinh tự động; gửi được chiến dịch email cho một phân khúc |

### 6.2 Ngoài phạm vi

- Tích hợp Zalo, SMS, tổng đài, web form công khai (F11) và ứng dụng di động thị trường (F12) — xem lại sau CRM-2.
- Điểm tích lũy, chương trình khách hàng thân thiết, hạng thành viên.
- Cổng tự phục vụ cho khách hàng (khách tự đặt đơn, tự tra công nợ).
- Tự động hóa marketing nhiều bước (chuỗi email theo hành vi), chấm điểm lead bằng AI.
- Gộp hai khách hàng trùng, phân cấp KH cha–con (đã ngoài phạm vi US-110; cần xem lại nếu lead tạo nhiều trùng lặp).
- Đồng bộ với CRM bên ngoài (HubSpot, Salesforce…) — DC-01: khách hàng chưa có hệ thống nào.

### 6.3 Vị trí trong lộ trình sản phẩm

- R1 đã viết xong mã nhưng **còn nợ kiểm chứng** (PROGRESS §5: migration chưa chạy trên PostgreSQL, giao diện chưa mở trên trình duyệt) và **chưa go-live**.
- **Đề xuất:** CRM là hạng mục của **R2** trở đi, bắt đầu sau khi R1 qua kiểm chứng. Thêm CRM vào R1 sẽ lùi ngày go-live. Quyết định ở Q-CRM-02.
- Khi CRM vào R2, cần sửa: phần "Ngoài phạm vi" của US-111 và E13 (báo giá), §0.6 của Product Brief.

---

## 7. Giả định, phụ thuộc, ràng buộc, rủi ro

### 7.1 Giả định

| ID | Giả định | Người xác nhận |
|---|---|---|
| A-CRM-01 | Khách hàng muốn CRM nằm **trong** WMS chứ không dùng một CRM riêng | Khách hàng (Q-CRM-01) |
| A-CRM-02 | Bán hàng của khách hàng là **B2B**, có giai đoạn tư vấn và báo giá trước khi chốt đơn | Khách hàng (Q-CRM-03) |
| A-CRM-03 | Một bản cài đặt = một doanh nghiệp; CRM không cần nhiều pháp nhân | Đã có ở DC-05 |
| A-CRM-04 | Chỉ VND trên báo giá, như đơn bán R1 (Q-22) | PO |
| A-CRM-05 | Nhân viên bán hàng dùng giao diện web trên điện thoại được; không cần ứng dụng riêng ở CRM-1 | Khách hàng |

### 7.2 Phụ thuộc

| ID | Phụ thuộc | Ảnh hưởng tới |
|---|---|---|
| D-CRM-01 | US-110 hoàn tất, gồm phạm vi dữ liệu **"Chi nhánh"** (hiện chưa có) | Phạm vi lead/cơ hội theo chi nhánh |
| D-CRM-02 | US-112, US-113 (lấy giá, chiết khấu) chạy đúng trên PostgreSQL | CRM-F03 |
| D-CRM-03 | US-120 (tạo đơn, kiểm hạn mức, giữ hàng) | Chuyển báo giá thành đơn |
| D-CRM-04 | US-124 (trả hàng), truy xuất kiện đã xuất trên phiếu giao | CRM-F05 |
| D-CRM-05 | Gửi email từ hệ thống (hiện **chưa có** — PROGRESS ghi "email kích hoạt tài khoản" còn thiếu) | Gửi báo giá, CRM-F10 |
| D-CRM-06 | Nợ kiểm chứng R1 được trả (PROGRESS §5) | Thời điểm bắt đầu CRM |

### 7.3 Ràng buộc

- Cùng mã nguồn cho mọi khách hàng; khác biệt bằng cấu hình (DC-05).
- Kiến trúc modular monolith, Java 21 / Spring Boot, PostgreSQL, React + antd (ADR hiện có).
- Không lưu dữ liệu cá nhân ngoài mục đích bán hàng; tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân khi lưu thông tin người liên hệ là cá nhân và khi gửi email/SMS hàng loạt (cần đồng ý của chủ thể dữ liệu). *Cần khách hàng xác nhận cách họ đang thu thập đồng ý.*

### 7.4 Rủi ro

| ID | Rủi ro | Mức | Giảm thiểu |
|---|---|---|---|
| R-CRM-01 | Mở rộng phạm vi trước go-live làm R1 trễ | Cao | Q-CRM-02; đặt CRM vào R2 |
| R-CRM-02 | Nhân viên không nhập liệu → pipeline trống, báo cáo vô nghĩa | Cao | Ít trường bắt buộc; báo giá chỉ lập được từ CRM để dữ liệu sinh tự nhiên; SAM xem báo cáo "cơ hội không có bước tiếp theo" |
| R-CRM-03 | Lead trùng với KH, KH trùng nhau | Trung bình | Kiểm trùng theo MST/điện thoại khi tạo lead và khi chuyển đổi |
| R-CRM-04 | Giá báo giá lệch giá đơn do bảng giá đổi giữa hai thời điểm | Trung bình | Giá lưu trên báo giá; khi chuyển thành đơn thì giữ giá báo giá còn hiệu lực hoặc hỏi lại — quyết định ở Q-CRM-06 |
| R-CRM-05 | Gửi email hàng loạt bị đánh dấu spam, vi phạm quy định | Trung bình | CRM-F10 để đợt 3; yêu cầu SMTP của doanh nghiệp, có hủy đăng ký |

---

## 8. Yêu cầu khác *(mức chủ đề, chi tiết ở story)*

| Chủ đề | Yêu cầu |
|---|---|
| Phân quyền | Quyền mới theo ma trận US-004 (ví dụ `LEAD:*`, `OPPORTUNITY:*`, `QUOTATION:*`, `TICKET:*`, `SALES_TARGET:*`); vai trò mặc định đồng bộ bằng `DefaultRoleSync` đã có |
| Phạm vi dữ liệu | Theo US-005: Của tôi / Chi nhánh / Toàn công ty |
| Audit | Đổi giai đoạn, đổi người phụ trách, đổi giá trên báo giá, chuyển đổi lead, đóng khiếu nại |
| Giá vốn | Màn báo giá không hiện giá vốn trừ người có quyền xem giá vốn (`@CostSensitive`) |
| Ngôn ngữ | vi/en như hệ thống hiện tại |
| Di chuyển dữ liệu | Import lead và cơ hội đang mở từ Excel khi bật CRM |
| Hiệu năng | Chưa đặt số — cần số liệu ở Q-CRM-03 |
| Tài liệu | Bổ sung hướng dẫn sử dụng và kịch bản hằng ngày phần CRM |

---

## 9. Câu hỏi cần khách hàng quyết định

**Đã trả lời 2026-12-12:** Q-CRM-02 — CRM thuộc R2; viết story ngay, viết mã sau khi M9 kiểm chứng xong R1. Q-CRM-04 — lead lưu riêng (P-02). Q-CRM-05 — một KH nhiều cơ hội, cơ hội chỉ có giá trị tổng. Q-CRM-06 — giữ giá báo giá khi còn hiệu lực; báo giá không giữ hàng.

| ID | Câu hỏi | Vì sao cần | Ảnh hưởng nếu chưa trả lời |
|---|---|---|---|
| Q-CRM-01 | Mục tiêu chính của CRM là gì: tăng khách mới, tăng mua lại, giảm khiếu nại, hay quản lý nhân viên bán hàng? Xếp thứ tự | Quyết định tính năng nào là Must | Ưu tiên §5 chỉ là đề xuất |
| Q-CRM-02 | CRM cần có **trước** go-live R1 hay làm sau (R2)? | R-CRM-01 | Không lập được lộ trình |
| Q-CRM-03 | Quy trình bán hàng hiện nay từ lúc có khách tiềm năng tới lúc chốt đơn gồm những bước nào? Bao nhiêu nhân viên bán hàng, bao nhiêu KH, bao nhiêu báo giá mỗi tháng? | Thiết kế giai đoạn pipeline, yêu cầu hiệu năng | Giai đoạn pipeline phải để mặc định chung |
| Q-CRM-04 | Khách tiềm năng lưu riêng (đề xuất P-02) hay là KH có trạng thái "Tiềm năng"? | Ảnh hưởng mô hình dữ liệu và danh sách KH trên đơn bán | Chặn thiết kế F01 |
| Q-CRM-05 | Một KH có thể có nhiều cơ hội cùng lúc không? Cơ hội có cần nhiều mặt hàng, hay chỉ giá trị tổng? | Thiết kế F02 | Chặn thiết kế F02 |
| Q-CRM-06 | Khi chuyển báo giá thành đơn mà bảng giá đã đổi: giữ giá báo giá (còn hiệu lực) hay lấy giá mới? Báo giá có giữ hàng không? | R-CRM-04; quan hệ với giữ hàng US-121 | Chặn AC của F03 |
| Q-CRM-07 | Có bộ phận chăm sóc khách hàng riêng không, hay nhân viên bán hàng tự xử lý khiếu nại? Khiếu nại cần hạn xử lý (SLA) theo mức độ không? | Vai trò CSK, F05 | F05 thiết kế theo giả định |
| Q-CRM-08 | Có làm marketing (sự kiện, chiến dịch email) không? | Vai trò MKT, F08, F10 | Giữ F10 ở Could |
| Q-CRM-09 | Kênh liên lạc nào quan trọng nhất (Zalo, điện thoại, email)? Có sẵn Zalo OA, SMS brandname, tổng đài chưa? | F11 và chi phí tích hợp | Giữ F11 ở Won't |
| Q-CRM-10 | Ai được xem lead/cơ hội của người khác? Khi nhân viên nghỉ việc, chuyển khách cho người khác thế nào? | Phạm vi dữ liệu, chuyển giao hàng loạt | Dùng mặc định US-005 |
| Q-CRM-11 | Mục tiêu doanh số tính theo doanh thu hóa đơn, theo tiền đã thu, hay theo đơn đã duyệt? | F07 | F07 tính theo hóa đơn (đề xuất) |
| Q-CRM-12 | Chỉ số thành công của CRM là gì, số liệu hiện tại bao nhiêu? (ví dụ tỷ lệ báo giá thành đơn, thời gian lập báo giá, tỷ lệ khiếu nại đóng đúng hạn) | §10 — đo được giá trị | Không có mốc so sánh sau go-live |

---

## 10. Chỉ số thành công *(đề xuất — chưa có số nền, mục tiêu để TBD)*

| Chỉ số | Cách đo trên hệ thống | Số nền | Mục tiêu |
|---|---|---|---|
| Tỷ lệ báo giá thành đơn | Báo giá có đơn bán liên kết / báo giá đã gửi | TBD | TBD |
| Tỷ lệ lead chuyển thành KH | Lead chuyển đổi / lead tạo trong kỳ | TBD | TBD |
| Cơ hội đang mở có bước tiếp theo | Cơ hội có việc chưa đóng / cơ hội đang mở | TBD | TBD |
| Khiếu nại đóng đúng hạn | Khiếu nại đóng trước hạn / khiếu nại đã đóng | TBD | TBD |
| Doanh thu từ KH quay lại | Doanh thu của KH đã mua trước kỳ / tổng doanh thu | TBD | TBD |

---

## 11. Bước tiếp theo

1. Khách hàng trả lời §9 (ít nhất Q-CRM-01…06). Có thể dùng buổi phỏng vấn theo skill *BA Consultative Elicitation*.
2. Cập nhật tài liệu này lên v0.2, chuyển các tính năng được duyệt sang **Confirmed**.
3. Solution Architect trả lời §4.3 bằng ADR.
4. Phân rã chức năng CRM (skill *BA Functional Decomposition*) → user story epic **E18 CRM** theo mẫu của bộ story hiện có.
5. Sửa phần "Ngoài phạm vi" của US-111, E13 và §0.6 Product Brief cho khớp quyết định.

---

## Phụ lục A. Thuật ngữ

| Thuật ngữ | Nghĩa trong tài liệu này |
|---|---|
| Lead / Khách tiềm năng | Cá nhân hoặc doanh nghiệp có thể mua nhưng chưa là khách hàng trên hệ thống |
| Cơ hội | Một khả năng bán hàng cụ thể với một khách, có giá trị và giai đoạn |
| Pipeline / Phễu | Các cơ hội xếp theo giai đoạn |
| Báo giá | Chứng từ đề nghị giá gửi khách, có hiệu lực, chuyển được thành đơn bán |
| Khiếu nại / Yêu cầu | Phản ánh của khách sau bán cần xử lý |
| RFM | Recency, Frequency, Monetary — phân loại KH theo lần mua gần nhất, tần suất, giá trị |
| KH 360 | Màn chi tiết khách hàng gộp mọi thông tin và giao dịch |
