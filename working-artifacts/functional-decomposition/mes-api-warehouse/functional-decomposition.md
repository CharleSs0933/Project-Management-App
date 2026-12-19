# Functional Decomposition — Hệ thống Quản lý Kho (WMS)

| Mục | Nội dung |
|---|---|
| Dự án | WMS mới, tái dựng từ `mes-api-warehouse` (AKAMES MES) |
| Đầu vào | [Product Brief v0.2](../../vision-scope/mes-api-warehouse/product-brief.md) — feature F-01…F-54, quy tắc BR-01…BR-10, quyết định DC-01…DC-08 |
| Mục đích | Phân rã sản phẩm thành Capability → Function → Feature → User story ứng viên, làm khung cho backlog và ước lượng |
| Đối tượng đọc | PO, BA, Solution Architect, Dev lead, QA |
| Ngày / Phiên bản | 2026-11-17 / **Draft v0.5.1** |
| Trạng thái | Đã cập nhật theo câu trả lời của khách hàng (Brief §0.1) và bổ sung phân hệ Admin, Bán hàng, Outbound, Công nợ, Giá vốn (C12–C16) |

**Thay đổi v0.5.2 (2026-11-21):** thêm **C17.10 Danh mục đơn vị vận chuyển, đơn vị mặc định** và story US-179 theo yêu cầu của chủ dự án; tổng 89 story.

**Thay đổi v0.5.1 (2026-11-17):** thêm **C17.9 Bảng điều phối kho tập trung** (7 ngày trước · hôm nay · 7 ngày tới) và story US-178 theo yêu cầu của chủ dự án; tổng 88 story.

**Thay đổi v0.5 (2026-11-15):** thêm **C17 Điều phối giao hàng** (F-56…F-62, Brief §0.9, quyết định D-17.1…D-17.10) và story US-170…US-177; story map Bán hàng thêm cột *Điều phối*; không thêm tác nhân mới — WHM kiêm điều phối (Q-47).

**Thay đổi v0.4:** áp dụng câu trả lời đợt 2 (Brief §0.8): thêm C1.10 (hai ĐVT song song, ĐVT chung) và story US-017; C11.5 kết nối HĐĐT chuyển R2 (R1 ghi số thủ công); C8.2 khóa theo **vị trí** thay vì cả kho; R-06 (kho ảo Thất lạc) được duyệt.

**Thay đổi v0.3:** bỏ multi-tenant — mỗi doanh nghiệp một bản cài đặt riêng (DC-05). C0.6 đổi thành *Khởi tạo hệ thống & bật/tắt phân hệ*; bỏ tác nhân PLA; R-10 đổi nội dung.

**Thay đổi v0.2:** §0 cập nhật trạng thái giả định · §3 thêm C0.6–C0.9, C1.7–C1.9, C12–C16 · §4 thêm bảng phân rã C12–C16 · §5 thêm 30 story ứng viên (US-005…008, 015…016, 110…153) · §6 thêm story map bán hàng.

---

## 0. Giả định làm việc

Khách hàng đã trả lời 8 câu hỏi ở §11 của Product Brief. Trạng thái các giả định:

| ID | Giả định v0.1 | Trạng thái v0.2 | Nhánh bị ảnh hưởng |
|---|---|---|---|
| A-01 | WMS **độc lập**, tự quản danh mục; tích hợp SX/QC là gói mở rộng (R3) | ✔ **Giữ** (DC-01) — mở rộng thêm bán hàng, công nợ | C12–C16 mới |
| A-02 | **Một cấp đóng gói**: Kiện thuộc Lô gốc | ✔ **Giữ**, thiết kế dữ liệu phải mở rộng được (DC-02) | — |
| A-03 | **Một ĐVT** cho mỗi item | ✘ **Bỏ** → có quy đổi ĐVT (DC-03) | C1.8 mới; C2, C3, C6, C9, C13 dùng ĐVT quy đổi |
| A-04 | **Không định giá tồn kho** | ✘ **Bỏ** → bình quân gia quyền di động (DC-04) | C16 mới; C9 có giá trị |
| A-05 | **Triển khai riêng** từng khách hàng | ✔ **Giữ** *(v0.3, DC-05)* — mỗi doanh nghiệp một bản cài đặt + CSDL riêng, cùng mã nguồn, khác biệt bằng cấu hình | C0.6 (khởi tạo hệ thống, bật/tắt phân hệ), C0.7 |
| A-06 | **Chưa** xuất theo đơn bán | ✘ **Bỏ** → có wave/pack/ship (DC-06) | C12–C14 mới |
| A-07 | **Duyệt một cấp** | ✘ **Bỏ** → luồng duyệt nhiều cấp (DC-07) | C0.9 mới; C2.5, C8.5, C13.2 dùng chung |
| A-08 | **Audit trail**, chưa cần ký điện tử | ✔ **Giữ** (DC-08) | — |

---

## 1. Ranh giới

**Mục tiêu kinh doanh (từ Brief §2.3):**
- **O1** Tồn kho chính xác tới từng kiện.
- **O2** Không dùng hàng chưa đạt QC hoặc đã hết hạn.
- **O3** Truy xuất nguồn gốc đầy đủ.
- **O4** Cấp phát/điều chuyển nhanh, đúng lô.
- **O5** Đối soát kế toán dễ dàng.
- **O6** *(v0.2)* Bán hàng và giao hàng đúng, đủ, đúng hạn.
- **O7** *(v0.2)* Biết chính xác công nợ phải thu, phải trả và giá vốn tại mọi thời điểm.

| Trong phạm vi (toàn sản phẩm) | Ngoài phạm vi |
|---|---|
| C0–C16 (dưới đây), chia thành 3 release | Tồn tại dây chuyền Kanban/Roke, hàng dự trữ SFG/FG |
| | Lô cho đóng gói, migrate/sync lô sản xuất |
| | Kế toán tổng hợp (sổ cái, BCTC, khai thuế), lương/nhân sự, POS bán lẻ tại quầy (Q-21: khách hàng xác nhận không làm) |
| | Module CRUD legacy (ChangeLocation, PurchaseReceipt, ReceivingOrder, GoodsTransaction…) |

## 2. Ngữ cảnh

| Loại | Thành phần |
|---|---|
| **Tác nhân người** | Quản trị hệ thống (ADM), Mua hàng (PUR), Người duyệt (APR), Thủ kho (WHK), Nhân viên kiểm kê (CNT), Quản lý kho (WHM), QA/QC (QA), Nhân viên phòng ban (REQ), Kế toán (ACC), Nhân viên bán hàng (SAL, *v0.2*), Quản lý bán hàng (SAM, *v0.2*), Đóng gói/giao hàng (PCK, *v0.2*) |
| **Tác nhân hệ thống** | Scheduler (SCH), Hệ thống sản xuất (PROD, R3), Hệ thống chất lượng (QMS, R3), Hệ thống kế toán (ACCS, R2), Email/Notification (NOTI), **Nhà cung cấp hóa đơn điện tử (EINV, v0.2)**, Đơn vị vận chuyển (SHIP, R2) |
| **Đầu vào** | Form web, quét QR/serial trên PDA, file CSV (PO, danh mục), sự kiện từ hệ thống ngoài |
| **Đầu ra** | Chứng từ + trạng thái, tem QR, bản ghi tồn, sổ giao dịch, báo cáo/Excel, thông báo/email, API cho kế toán |

```mermaid
flowchart LR
    ADM & PUR & APR & REQ -->|Web| WMS((WMS))
    WHK & CNT -->|PDA quét QR| WMS
    WHM & QA & ACC -->|Web| WMS
    SCH -->|job| WMS
    WMS -->|email/in-app| NOTI
    WMS <-.R2.-> ACCS
    WMS <-.R3.-> PROD & QMS
```

---

## 3. Cây chức năng

Cách đánh mã: `Cn` = Capability, `Cn.m` = Function. Ký hiệu ưu tiên: **[M]** MVP/R1, **[S]** R2, **[C]** R3, **[W]** chưa làm. Mã `F-xx` trong ngoặc trỏ về feature trong Brief.

```text
WMS
├── C0  Quản trị hệ thống
│   ├── C0.1 Quản lý người dùng & vai trò                         [M]
│   ├── C0.2 Phân quyền chức năng theo vai trò & theo kho         [M]
│   ├── C0.3 Cấu hình quy tắc sinh mã chứng từ / serial           [M]
│   ├── C0.4 Cấu hình cảnh báo (ngày báo trước hạn, giờ chạy, người nhận)  [M]
│   ├── C0.5 Nhật ký audit (ai, khi nào, trước/sau)                [M]
│   ├── C0.6 Khởi tạo hệ thống & bật/tắt phân hệ           (F-33) [M]  v0.3
│   ├── C0.7 Thông tin doanh nghiệp & tham số hệ thống       (F-34) [M]  v0.2
│   ├── C0.8 Vai trò tự định nghĩa & ma trận quyền           (F-35) [M]  v0.2
│   └── C0.9 Luồng duyệt nhiều cấp cấu hình được             (F-36) [M]  v0.2
├── C1  Quản lý danh mục                                     (F-01, F-02)
│   ├── C1.1 Quản lý Chi nhánh → Kho → Vị trí, loại kho (F-37)    [M]  sửa v0.2
│   ├── C1.2 Quản lý Item (ĐVT cơ sở, nhóm hàng, chiến lược xuất,
│   │        cần QC, VAT, giá mặc định, tồn an toàn, Min/Max)     [M]  sửa v0.2
│   ├── C1.3 Quản lý Nhà cung cấp (+ điều khoản thanh toán)        [M]
│   ├── C1.4 Quản lý Mã lý do (điều chỉnh, hủy, thất lạc, xuất)    [M]
│   ├── C1.5 Import danh mục từ CSV/Excel                         [S]
│   ├── C1.6 In tem QR vị trí                                     [M]
│   ├── C1.7 Nhóm hàng dạng cây                              (F-38) [M]  v0.2
│   ├── C1.8 Đơn vị tính & quy đổi theo item                 (F-38) [M]  v0.2
│   ├── C1.9 Danh mục thuế suất, phương thức thanh toán, điều khoản TT [M]  v0.2
│   └── C1.10 ĐVT chung (kg ↔ g) & theo dõi hai ĐVT song song (F-55) [M]  v0.4
├── C2  Mua hàng                                              (F-03, F-04)
│   ├── C2.1 Lập & gửi duyệt Yêu cầu mua                           [S]
│   ├── C2.2 Duyệt / từ chối Yêu cầu mua                           [S]
│   ├── C2.3 Lập Đơn mua hàng (thủ công / từ Yêu cầu mua)          [M / S]
│   ├── C2.4 Import chi tiết PO từ CSV                            [M]
│   ├── C2.5 Duyệt / từ chối / hủy PO                             [M]
│   └── C2.6 Theo dõi số còn phải nhận, tự hoàn tất PO             [M]
├── C3  Nhập kho                                         (F-05…F-08)
│   ├── C3.1 Lập phiếu nhập: khai lô gốc, chia kiện                [M]
│   ├── C3.2 Chuyển In tem & in tem QR kiện                        [M]
│   ├── C3.3 Quét nhận kiện vào vị trí                             [M]
│   ├── C3.4 Hủy kiện / hủy phiếu nhập                             [M]
│   ├── C3.5 In lại tem                                            [M]
│   └── C3.6 Nhập từ nguồn khác (trả về, tồn đầu kỳ, khác)         [M]
├── C4  Kiểm soát chất lượng lô                           (F-31, F-12)
│   ├── C4.1 Cập nhật trạng thái QC kiện/lô gốc thủ công           [M]
│   ├── C4.2 Chặn kiện không đạt/chờ QC khỏi soạn & xuất            [M]
│   ├── C4.3 Gia hạn / tái kiểm theo ngày tái kiểm                  [S]
│   ├── C4.4 Tái kiểm IQC khi chuyển sang xưởng khác                [C]
│   └── C4.5 Nhận kết quả QC & lệnh lấy mẫu từ QMS                  [C]
├── C5  Điều chuyển kho                                  (F-09…F-13)
│   ├── C5.1 Lập & phát hành Yêu cầu chuyển kho (STOCK_TRANSFER)   [M]
│   ├── C5.2 Soạn hàng theo yêu cầu, gợi ý kiện FIFO/FEFO/LIFO      [M]
│   ├── C5.3 Xác nhận soạn / hủy phiếu soạn                        [M]
│   ├── C5.4 Quét nhận hàng tại nơi đến                            [M]
│   ├── C5.5 Ghi nhận thất lạc khi nhận thiếu                       [M]
│   ├── C5.6 Đổi vị trí kiện trong cùng kho (put-away lại)          [M]
│   ├── C5.7 Điều chuyển nhanh không qua yêu cầu                    [S]
│   └── C5.8 Các loại yêu cầu sản xuất (WO, bổ sung, trả, nhập TP)  [C]
├── C6  Xuất kho                                         (F-14…F-16)
│   ├── C6.1 Lập phiếu xuất (GENERIC, trả NCC, hủy hàng…)           [M]
│   ├── C6.2 Phát hành & giữ chỗ kiện                              [M]
│   ├── C6.3 Thực xuất bằng quét (nhiều lần)                        [M]
│   ├── C6.4 Hoàn tất / hủy, trả giữ chỗ                            [M]
│   └── C6.5 Xuất tự động theo tiêu hao SX / mẫu QC                 [C]
├── C7  Xử lý lô                                          (F-17, F-18)
│   ├── C7.1 Tách kiện                                              [M]
│   ├── C7.2 Gộp kiện                                               [S]
│   └── C7.3 Tra cứu cây cha–con của kiện                           [M]
├── C8  Kiểm kê                                           (F-19, F-20)
│   ├── C8.1 Lập & phát hành Lệnh kiểm kê (vị trí, thời gian)       [M]
│   ├── C8.2 Bắt đầu kiểm kê: kiểm tra dở dang, chụp tồn, khóa vị trí [M]
│   ├── C8.3 Quét đếm tại vị trí                                    [M]
│   ├── C8.4 Ghi nhận kiện lạ (có thực tế, không có trong sổ)        [M]
│   ├── C8.5 Gửi duyệt / duyệt / từ chối kết quả                    [M]
│   ├── C8.6 Sinh điều chỉnh tồn từ chênh lệch                       [M]
│   └── C8.7 Hoàn tất / hủy lệnh, mở khóa kho                        [M]
├── C9  Theo dõi tồn & báo cáo                          (F-21…F-25)
│   ├── C9.1 Tra cứu tồn on-hand / khả dụng / theo vị trí           [M]
│   ├── C9.2 Tra cứu lịch sử giao dịch                              [M]
│   ├── C9.3 Báo cáo Nhập–Xuất–Tồn theo kỳ                          [M]
│   ├── C9.4 Chốt sổ tháng tự động                                  [M]
│   ├── C9.5 Cảnh báo tồn dưới mức an toàn                          [M]
│   ├── C9.6 Báo cáo truy xuất nguồn gốc lô                         [S]
│   ├── C9.7 Biểu đồ tồn so với Min/Max                             [S]
│   └── C9.8 Xuất Excel cho mọi báo cáo                             [M]
├── C10 Cảnh báo & thông báo                              (F-26, F-27)
│   ├── C10.1 Quét lô sắp/đã hết hạn hằng ngày                      [M]
│   ├── C10.2 Thông báo theo sự kiện nghiệp vụ                       [M]
│   └── C10.3 Trung tâm thông báo trong ứng dụng                    [S]
├── C11 Tích hợp                                    (F-16, F-29, F-30, F-31)
│   ├── C11.1 API dữ liệu cho kế toán (nhập, điều chỉnh, xuất)      [S]
│   ├── C11.2 Nhận nhu cầu NVL / tiêu hao từ Sản xuất                [C]
│   ├── C11.3 Nhận kết quả QC / lệnh lấy mẫu từ QMS                  [C]
│   ├── C11.4 Delivery Order & cập nhật trạng thái giao vận          [C]
│   ├── C11.5 Kết nối nhà cung cấp hóa đơn điện tử           (F-44) [S]  v0.4: R1 ghi số thủ công
│   └── C11.6 Kết nối API đơn vị vận chuyển                          [S]  v0.2
├── C12 Khách hàng & giá bán  — v0.2                    (F-39…F-42)
│   ├── C12.1 Quản lý khách hàng, nhóm KH, hạn mức công nợ           [M]
│   ├── C12.2 Lịch sử mua hàng & hoạt động chăm sóc KH               [S]
│   ├── C12.3 Template bảng giá bán (KH/nhóm, bậc SL, hiệu lực)      [M]
│   └── C12.4 Chính sách chiết khấu                                  [S]
├── C13 Bán hàng & hóa đơn  — v0.2                      (F-43…F-46)
│   ├── C13.1 Lập đơn bán hàng                                       [M]
│   ├── C13.2 Duyệt đơn, kiểm tra hạn mức công nợ & giá               [M]
│   ├── C13.3 Giữ hàng cho đơn bán (mức item × kho)                  [M]
│   ├── C13.4 Hóa đơn bán hàng                                       [M]
│   ├── C13.5 Hàng bán bị trả lại                                    [S]
│   └── C13.6 Báo cáo doanh số & lãi gộp                             [S]
├── C14 Xuất kho theo đơn bán (Outbound)  — v0.2        (F-47…F-49)
│   ├── C14.1 Lập đợt soạn (wave) từ nhiều đơn                        [M]
│   ├── C14.2 Soạn theo đợt trên PDA                                  [M]
│   ├── C14.3 Đóng gói, nhãn thùng                                    [M]
│   └── C14.4 Giao hàng, xác nhận giao / giao thất bại                [M]
├── C15 Công nợ  — v0.2                                 (F-50…F-52)
│   ├── C15.1 Ghi nhận công nợ phải thu                               [M]
│   ├── C15.2 Phiếu thu & cấn trừ                                     [M]
│   ├── C15.3 Hóa đơn mua, đối chiếu 3 chiều, công nợ phải trả         [M]
│   ├── C15.4 Phiếu chi & cấn trừ                                     [M]
│   ├── C15.5 Báo cáo công nợ, tuổi nợ, đối chiếu                      [M]
│   └── C15.6 Số dư công nợ đầu kỳ                                    [M]
├── C16 Giá vốn & định giá tồn kho  — v0.2              (F-53, F-54)
│   ├── C16.1 Xác định giá nhập kho                                   [M]
│   ├── C16.2 Tính giá xuất bình quân gia quyền di động               [M]
│   ├── C16.3 NXT có giá trị, giá trị tồn kho                         [M]
│   └── C16.4 Khóa sổ kỳ                                              [M]
└── C17 Điều phối giao hàng  — v0.5                     (F-56…F-62)
    ├── C17.1 Phân loại dòng MTO / STOCK, đơn FLASH                   [M]
    ├── C17.2 Kế hoạch giao 7 ngày theo ngày × chuyến                 [M]
    ├── C17.3 Bàn giao chuyến cho đơn vị vận chuyển                   [M]
    ├── C17.4 Đơn FLASH đi trong ngày                                 [M]
    ├── C17.5 MTO qua kho: nhận gắn đơn, xuất ngay                    [M]
    ├── C17.6 MTO giao thẳng từ NCC                                   [M]
    ├── C17.7 Đóng kho cuối ngày                                      [M]
    ├── C17.8 Theo dõi giao hàng (kho văn phòng)                      [M]
    ├── C17.9 Bảng điều phối kho tập trung (-7 · hôm nay · +7 ngày)   [M] — v0.5.1
    └── C17.10 Danh mục đơn vị vận chuyển, đơn vị mặc định            [S] — v0.5.2
```

**Function bổ sung so với hệ thống cũ** (phát hiện ở bước kiểm tra độ đầy đủ — §6). Mỗi function đều có lý do:
- **C0.\*** — hệ thống cũ giao cho gateway/service khác; WMS độc lập phải tự có (A-01).
- **C1.4 Mã lý do** — hệ thống cũ dùng ghi chú tự do khi điều chỉnh/từ chối. Cần chuẩn hóa để báo cáo được.
- **C3.5 In lại tem, C3.6 Nhập tồn đầu kỳ** — bắt buộc khi go-live và vận hành thực tế.
- **C5.6 Đổi vị trí kiện** — thay cho module `ChangeLocation` legacy (chỉ có CRUD).
- **C8.4 Kiện lạ khi kiểm kê** — hệ thống cũ chỉ đếm kiện có trong sổ. *Open:* xác nhận với nghiệp vụ.
- **C9.5 Cảnh báo dưới tồn an toàn** — hệ thống cũ chỉ có bộ lọc, không chủ động cảnh báo.

---

## 4. Bảng phân rã chi tiết (Function level)

Cột *Quy tắc* trỏ về BR trong Brief hoặc quy tắc mới (R-xx).

### C1 Danh mục

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C1.1 | Quản lý Xưởng/Kho/Vị trí | ADM, WHM | Thiết lập / thay đổi layout | Mã, tên, loại kho, cha | Cây vị trí | Mã duy nhất; không xóa vị trí còn tồn (R-01); vô hiệu thay vì xóa | M |
| C1.2 | Quản lý Item | ADM, WHM | Thêm mặt hàng | Mã, tên, ĐVT, chiến lược xuất, cần QC, xuất dư, tồn an toàn, Min/Max | Item | Không đổi ĐVT khi item đã có giao dịch (R-02) | M |
| C1.3 | Quản lý NCC | PUR | Thêm NCC | Mã, tên, liên hệ | NCC | — | M |
| C1.4 | Quản lý Mã lý do | ADM | Thiết lập | Mã, nhóm (điều chỉnh/hủy/thất lạc/xuất) | Danh mục lý do | Bắt buộc chọn lý do khi điều chỉnh, hủy, từ chối (R-03) | M |
| C1.6 | In tem QR vị trí | WHM | Dán nhãn kệ | Danh sách vị trí | File in | — | M |

### C2 Mua hàng

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C2.1 | Lập & gửi Yêu cầu mua | REQ | Có nhu cầu vật tư | Item, SL, NCC đề xuất, ngày cần | PR `NEW→SUBMITTED` | Chỉ sửa khi `NEW/REJECTED` | S |
| C2.2 | Duyệt Yêu cầu mua | APR | PR `SUBMITTED` | Quyết định, lý do | `APPROVED/REJECTED` | Từ chối bắt buộc lý do; gửi thông báo | S |
| C2.3 | Lập PO | PUR | Đặt hàng NCC | NCC, dòng item–SL–ngày giao | PO `NEW` | Loại STANDARD (M) / từ PR (S) | M |
| C2.4 | Import dòng PO từ CSV | PUR | PO nhiều dòng | File CSV | Dòng PO + báo lỗi theo dòng | Toàn file lỗi thì không ghi dòng nào (R-04) | M |
| C2.5 | Duyệt / hủy PO | APR | PO `SUBMITTED` | Quyết định | `APPROVED/REJECTED/CANCELLED` | Không hủy PO đã có phiếu nhập In tem | M |
| C2.6 | Theo dõi còn phải nhận | Hệ thống | Mỗi lần nhập/hủy kiện | SL nhập | `remainingQuantity`, trạng thái PO | Nhập ≤ còn lại; hết → `COMPLETED`; hủy kiện → hoàn số, `IN_PROGRESS` | M |

### C3 Nhập kho

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C3.1 | Lập phiếu nhập | WHK | Hàng về | Nguồn (PO/khác), kho nhận, lô gốc (số lô, NSX, HSD…), kiện (SL) | Phiếu `INPUTTING`, kiện `DRAFT` | SL>0; serial & số lô gốc duy nhất, 1 số lô ↔ 1 item (BR-05); ≤ còn lại PO | M |
| C3.2 | Chuyển In tem & in tem | WHK | Khai báo xong | Phiếu | Phiếu/kiện `LABELLING`, file tem | Chặn khi kho nhận đang kiểm kê (BR-04); PO → `IN_PROGRESS` | M |
| C3.3 | Quét nhận vào vị trí | WHK (PDA) | Đưa hàng lên kệ | Vị trí, serial | Kiện có vị trí, tồn, giao dịch NK | Kiện phải `LABELLING` & thuộc phiếu; → `QC_PENDING` hoặc `QC_EXEMPTED` theo item; hết kiện → phiếu `FINISHED` | M |
| C3.4 | Hủy kiện / phiếu | WHK | Khai sai, hàng lỗi | Kiện/phiếu, lý do | Kiện `CANCELLED` / phiếu `VOID` | Chặn nếu kiện đã dùng/đã chuyển; hoàn số PO; ghi `CANCEL_LOT` | M |
| C3.5 | In lại tem | WHK | Tem hỏng/mất | Serial | File tem | Ghi audit số lần in (R-05) | M |
| C3.6 | Nhập nguồn khác / tồn đầu kỳ | WHK, WHM | Go-live, hàng trả về | Như C3.1, không PO | Như C3.1 | Tồn đầu kỳ được import file (S) | M |

### C4 Chất lượng lô

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C4.1 | Cập nhật trạng thái QC | QA | Có kết quả kiểm | Lô gốc hoặc kiện, kết quả, lý do | `QC_PASSED/FAILED` | Cập nhật theo lô gốc áp cho mọi kiện; ghi audit | M |
| C4.2 | Chặn khả dụng theo QC/HSD | Hệ thống | Mọi truy vấn soạn/xuất | — | Danh sách kiện khả dụng | Chỉ `PASSED/EXEMPTED`, chưa hết hạn (BR-07); kiện `FAILED` chỉ xuất loại trả NCC/hủy | M |
| C4.3 | Tái kiểm theo ngày tái kiểm | QA, SCH | Tới ngày tái kiểm | — | Kiện về `QC_PENDING` | *Open:* hệ thống cũ chỉ lưu ngày, không tự xử lý | S |
| C4.4 | Re-IQC liên xưởng | Hệ thống, APR | Nhận chuyển kho khác xưởng | — | `RE_QC_PENDING` → duyệt | Như hệ thống cũ | C |

### C5 Điều chuyển

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C5.1 | Lập & phát hành yêu cầu | WHM, REQ | Cần chuyển hàng | Kho đi, kho đến, item–SL | Yêu cầu `NEW→RELEASED` | SL > 0; kho đi ≠ kho đến; thông báo kho đi | M |
| C5.2 | Soạn hàng có gợi ý | WHK (PDA) | Yêu cầu `RELEASED` | Quét serial, SL | Phiếu soạn `NEW` | Gợi ý kiện theo chiến lược xuất (BR-08); chỉ kiện khả dụng (C4.2) | M |
| C5.3 | Xác nhận / hủy soạn | WHK | Soạn xong | Phiếu | `PICKED`; remain −, picking + | Không vượt còn phải cấp trừ khi item cho xuất dư (BR-09); chặn khi kho kiểm kê; hủy chỉ khi chưa nhận | M |
| C5.4 | Quét nhận | WHK nơi đến | Hàng tới | Vị trí, serial, SL thực | Kiện ở nơi mới; tồn; GT `_RECEIVING` | Chặn khi kho đến kiểm kê; nhận hết → `COMPLETED` | M |
| C5.5 | Ghi nhận thất lạc | Hệ thống | Nhận < soạn | Chênh lệch, lý do | Giao dịch `LOST_PACKAGES`, cảnh báo | BR-10; hàng thất lạc vào kho ảo "Thất lạc" (R-06, đề xuất) | M |
| C5.6 | Đổi vị trí trong kho | WHK (PDA) | Sắp xếp lại kệ | Serial, vị trí mới | Kiện ở vị trí mới, giao dịch | Không đổi tồn kho tổng; chặn khi kiểm kê | M |
| C5.7 | Điều chuyển nhanh | WHK | Chuyển gấp | Serial, kho đến | Chuyển 1 bước | Cần quyền riêng | S |

### C6 Xuất kho

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C6.1 | Lập phiếu xuất | WHM | Nhu cầu xuất | Loại, kho, item–SL, (kiện chỉ định), lý do | Phiếu `NEW` | Item không trùng; ≤ khả dụng (BR-02) | M |
| C6.2 | Phát hành & giữ chỗ | WHM | Duyệt xuất | Phiếu | `RELEASED`, reserve + | Kiểm lại tồn lúc phát hành | M |
| C6.3 | Thực xuất bằng quét | WHK (PDA) | Lấy hàng | Serial, SL | Remain −, giao dịch XK, `IN_PROGRESS/COMPLETED` | Không vượt còn phải xuất & khả dụng | M |
| C6.4 | Hoàn tất / hủy | WHM | Đóng phiếu | Phiếu | Trả reserve | Hoàn tất khi chưa đủ cần lý do | M |

### C7 Xử lý lô

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C7.1 | Tách kiện | WHK | Chia nhỏ | Serial, SL từng kiện con | Kiện con `serial_001…`, kiện cha `DISPOSED` | reserve = 0; Σ con = remain cha; chặn khi kiểm kê; con kế thừa thuộc tính | M |
| C7.2 | Gộp kiện | WHK | Gom lẻ | ≥ 2 serial, kiện chính | Kiện chính tăng SL, kiện khác `DISPOSED` | *Open:* chỉ gộp cùng lô gốc? (hệ thống cũ không ràng buộc rõ) | S |
| C7.3 | Tra cây cha–con | WHM, QA | Truy vết | Serial | Cây kiện | BR-06 | M |

### C8 Kiểm kê

| ID | Function | Tác nhân | Trigger | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|---|
| C8.1 | Lập & phát hành lệnh | WHM | Kế hoạch kiểm | Vị trí, ngày dự kiến | Lệnh `RELEASED` | Vị trí không trùng lịch lệnh khác | M |
| C8.2 | Bắt đầu kiểm | WHM | Tới giờ kiểm | Lệnh | `IN_PROGRESS`, snapshot tồn, khóa các vị trí trong lệnh (v0.4) | Không còn chứng từ dở dang (phiếu nhập In tem, phiếu soạn `NEW/PICKED`) | M |
| C8.3 | Quét đếm | CNT (PDA) | Đang kiểm | Vị trí, serial, SL thực | Kết quả `DRAFT` | 1 kiện ↔ 1 người kiểm; kiểm hết kiện của lô gốc tại vị trí mới lưu được | M |
| C8.4 | Ghi nhận kiện lạ | CNT | Quét kiện không có ở vị trí | Serial, SL | Kết quả "phát sinh" | *Open* | M |
| C8.5 | Gửi / duyệt / từ chối | CNT, APR | Kiểm xong | Kết quả | `SUBMITTED→COMPLETED/CANCELLED` | Từ chối bắt buộc lý do | M |
| C8.6 | Điều chỉnh tồn | Hệ thống | Duyệt | Chênh lệch | Phiếu điều chỉnh, giao dịch IA± | Ghi số cũ/mới/người duyệt | M |
| C8.7 | Hoàn tất / hủy lệnh | WHM | Kết thúc | Lệnh | Mở khóa kho | Không còn kết quả `SUBMITTED` | M |

### C9 – C11 (rút gọn)

| ID | Function | Tác nhân | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|
| C9.1 | Tra cứu tồn | WHM, WHK | Tồn theo kho/vị trí/item/lô gốc/kiện; tồn khả dụng | Lọc dưới/trên tồn an toàn | M |
| C9.2 | Lịch sử giao dịch | WHM, QA, ACC | Danh sách giao dịch | Chỉ đọc, không sửa/xóa (R-07) | M |
| C9.3 | Nhập–Xuất–Tồn | WHM, ACC | Đầu kỳ / nhập / xuất / cuối kỳ theo item × kho | Kỳ bất kỳ = mốc chốt gần nhất ± giao dịch | M |
| C9.4 | Chốt sổ tháng | SCH | Số dư đầu kỳ tháng mới | Chạy ngày 1 hằng tháng; chạy lại được (idempotent) | M |
| C9.5 | Cảnh báo dưới tồn an toàn | SCH | Thông báo/email | Mới | M |
| C9.6 | Truy xuất nguồn gốc | QA | Hành trình kiện: nhập → chuyển → tách/gộp → xuất | R2; hệ thống cũ gắn công đoạn SX (R3) | S |
| C9.7 | Biểu đồ Min/Max | WHM | Biểu đồ + ghi chú | — | S |
| C9.8 | Xuất Excel | Mọi vai trò | File | — | M |
| C10.1 | Quét hạn dùng | SCH | Thông báo lô sắp/đã hết hạn | Không gửi trùng trong chu kỳ nhắc | M |
| C10.2 | Thông báo sự kiện | Hệ thống | In-app + email | Danh sách sự kiện: §6 | M |
| C11.1 | API kế toán | ACCS | Phiếu nhập, xuất, điều chỉnh theo khoảng thời gian | Pull, có xác thực | S |
| C11.2–11.4 | Tích hợp SX / QMS / giao vận | PROD, QMS | Như hệ thống cũ (Brief §8) | Sự kiện bất đồng bộ | C |

**Quy tắc mới đề xuất (cần PO duyệt):**
- **R-01** Không xóa vị trí/kho còn tồn.
- **R-02** Khóa ĐVT khi item đã có giao dịch.
- **R-03** Bắt buộc mã lý do cho điều chỉnh/hủy/từ chối.
- **R-04** Import CSV theo nguyên tắc "tất cả hoặc không".
- **R-05** Ghi audit khi in lại tem.
- **R-06** Đưa hàng thất lạc vào kho ảo.
- **R-07** Sổ giao dịch bất biến.
- **R-08** *(v0.2)* Tồn kho và số lượng trên kiện **luôn lưu theo ĐVT cơ sở**. Chứng từ ghi cả SL theo ĐVT giao dịch và SL quy đổi.
- **R-09** *(v0.2)* Hệ số quy đổi của một ĐVT bị khóa khi đã có chứng từ dùng ĐVT đó.
- **R-10** *(v0.3)* Một bản cài đặt phục vụ đúng một doanh nghiệp. Khác biệt giữa khách hàng chỉ thể hiện bằng tham số, danh mục và bật/tắt phân hệ — **không** tạo nhánh mã nguồn riêng cho khách hàng.
- **R-11** *(v0.2)* Không tạo/sửa/hủy chứng từ có ngày thuộc kỳ đã khóa sổ.
- **R-12** *(v0.2)* Công nợ chỉ phát sinh từ chứng từ (hóa đơn, phiếu thu/chi, số dư đầu kỳ), không sửa trực tiếp số dư.

### C12 – C16 (v0.2)

| ID | Function | Tác nhân | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|
| C12.1 | Quản lý khách hàng | SAL, SAM | Thông tin KH | KH, nhóm KH | MST trùng thì cảnh báo; hạn mức, số ngày nợ | M |
| C12.2 | Chăm sóc KH | SAL | Hoạt động, lịch hẹn | Dòng thời gian KH, nhắc việc | — | S |
| C12.3 | Bảng giá bán | SAM | Item × ĐVT × giá, bậc SL | Bảng giá có hiệu lực | Ưu tiên giá: riêng KH > nhóm KH > chung > giá mặc định item | M |
| C12.4 | Chiết khấu | SAM | Điều kiện, mức | Chính sách CK | 1 CK dòng tốt nhất + 1 CK đơn; CK tay vượt mức cần duyệt | S |
| C13.1 | Lập đơn bán | SAL | KH, dòng hàng | Đơn bán `DRAFT` | Giá tự lấy theo C12.3; hiện tồn khả dụng theo ĐVT | M |
| C13.2 | Duyệt đơn | SAM, APR | Đơn | `APPROVED` / từ chối | Luồng C0.9; kích hoạt khi vượt hạn mức, có nợ quá hạn, giá dưới mức tối thiểu | M |
| C13.3 | Giữ hàng | Hệ thống | Đơn `APPROVED` | Giữ chỗ item × kho | Khả dụng = kiện đạt K1–K5 − giữ chỗ kiện − giữ chỗ item | M |
| C13.4 | Hóa đơn bán | ACC | Phiếu giao đã giao | Hóa đơn, công nợ phải thu | Theo SL đã giao; phát hành qua C11.5 | M |
| C13.5 | Hàng bán trả lại | SAL, WHK, ACC | Hóa đơn/đơn | Phiếu nhập trả, giảm công nợ | Nhập vào kho Hàng trả về, QC `PENDING`; giá vốn = giá lúc xuất | S |
| C13.6 | Báo cáo bán hàng | SAM, ACC | Kỳ, bộ lọc | Doanh số, lãi gộp | Lãi gộp = doanh thu thuần − giá vốn hàng giao | S |
| C14.1 | Lập đợt soạn | WHM | Đơn `APPROVED` | Wave, danh sách soạn tổng hợp | Gom theo kho, ngày giao, tuyến/đơn vị VC; 1 đơn = wave 1 đơn | M |
| C14.2 | Soạn theo đợt | WHK | Wave, quét vị trí/kiện | Kiện ở khu đóng gói | Gợi ý FIFO/FEFO (C5.2); soạn một phần thì tách kiện (D-05) | M |
| C14.3 | Đóng gói | PCK | Kiện đã soạn | Thùng, phiếu đóng gói, nhãn | Đủ theo đơn mới đóng xong | M |
| C14.4 | Giao hàng | PCK, WHM | Thùng | Phiếu giao, trừ tồn, ghi giá vốn | Trừ tồn khi xác nhận xuất khỏi kho; giao thất bại thì nhập lại | M |
| C15.1 | Công nợ phải thu | Hệ thống | Hóa đơn bán | Bút toán nợ KH, hạn thanh toán | R-12 | M |
| C15.2 | Phiếu thu | ACC | Số tiền, KH | Cấn trừ hóa đơn | Tự cấn trừ hóa đơn cũ nhất hoặc chọn tay; tiền thừa thành trả trước | M |
| C15.3 | Hóa đơn mua & phải trả | ACC | Hóa đơn NCC, PO, phiếu nhập | Công nợ phải trả, giá nhập chính thức | Đối chiếu 3 chiều; lệch vượt dung sai cần duyệt | M |
| C15.4 | Phiếu chi | ACC | Số tiền, NCC | Cấn trừ hóa đơn mua | Luồng duyệt theo giá trị (C0.9) | M |
| C15.5 | Báo cáo công nợ | ACC, SAM | Kỳ | Tổng hợp, chi tiết, tuổi nợ, biên bản đối chiếu | — | M |
| C15.6 | Số dư đầu kỳ | ACC | File | Công nợ theo từng hóa đơn còn nợ | Import "tất cả hoặc không" (R-04) | M |
| C16.1 | Giá nhập | Hệ thống | Phiếu nhập, hóa đơn mua | Giá nhập theo ĐVT cơ sở | Tạm tính theo PO; điều chỉnh khi có hóa đơn | M |
| C16.2 | Giá xuất BQ di động | Hệ thống | Mọi giao dịch | Giá BQ, giá vốn từng giao dịch xuất | Theo item trên toàn doanh nghiệp; ghi lùi ngày thì tính lại | M |
| C16.3 | NXT có giá trị | ACC | Kỳ | Báo cáo SL + giá trị | Mở rộng C9.3 | M |
| C16.4 | Khóa sổ kỳ | ACC | Kỳ | Kỳ đã khóa | R-11; mở khóa cần quyền + lý do | M |

### C17 Điều phối giao hàng (v0.5)

| ID | Function | Tác nhân | Input | Output | Quy tắc / ghi chú | Ưu tiên |
|---|---|---|---|---|---|---|
| C17.1 | Phân loại đơn | SAL, SAM | Dòng đơn, cờ FLASH | Lần giao kế hoạch theo nhóm | MTO/STOCK theo dòng, FLASH theo đơn (D-17.2); chỉ giữ hàng cho STOCK | M |
| C17.2 | Kế hoạch giao 7 ngày | WHM | Lần giao, ngày giao dự kiến | Lưới ngày × chuyến | Xếp theo ngày giao, không giới hạn công suất; thiếu hàng giữ lịch + cờ (D-17.5); sửa tay thì khóa vị trí | M |
| C17.3 | Bàn giao chuyến | PCK, WHM | Phiếu giao `READY` của chuyến | Biên bản bàn giao, phiếu giao `SHIPPED` | Bàn giao = xác nhận xuất kho của C14.4; mã vận đơn nhập tay ở R1 (D-17.3) | M |
| C17.4 | Đơn FLASH | WHM, WHK, PCK | Đơn FLASH đã giữ hàng | Chuyến FLASH-n | Ưu tiên soạn; chuyến riêng; Giao Hàng Nhanh | M |
| C17.5 | MTO qua kho | WHK, WHM | Lần giao MTO, phiếu nhập theo đơn bán | Kiện gắn đơn ở khu đóng gói | Không cất kệ, không khả dụng cho đơn khác (D-17.1a) | M |
| C17.6 | MTO giao thẳng | WHM | Lần giao MTO giao thẳng | Phiếu giao thẳng, giao dịch nhập + xuất cùng lúc | Không tạo tồn; kho ảo Giao thẳng; giá vốn do kiến trúc sư quyết (Q-46) — story Blocked | M |
| C17.7 | Đóng kho cuối ngày | WHM, hệ thống | Ngày kho | Hoàn tất, dời đơn trễ, biên bản đóng kho | Không chặn giao dịch (D-17.8); tự đóng 00:00; mở lại ngày gần nhất | M |
| C17.8 | Theo dõi giao hàng | WHM, SAL | Bộ lọc | Ô tổng hợp, danh sách, dòng thời gian, Excel | Trạng thái tiến độ + cờ (D-17.9); không tự làm mới | M |
| C17.9 | Bảng điều phối kho tập trung | WHM, kho văn phòng, SAM | Kho, số ngày quá khứ, bộ lọc | Dải 15 ngày, bảng hôm nay theo chuyến, khu Cần xử lý, Excel | Chỉ xem; ngày đã đóng lấy từ biên bản đóng kho; ngày tương lai có chỉ báo Chưa đủ hàng; không tự làm mới | M |
| C17.10 | Danh mục đơn vị vận chuyển | WHM, SAL, PCK | Mã, tên, liên hệ, cờ mặc định / FLASH | Danh mục; đơn vị tự gán trên đơn mới; bộ lọc chọn từ danh mục | Đúng một mặc định, một FLASH; chứng từ chụp tên tại thời điểm lập; không xóa, chỉ ngừng dùng | S |

---

## 5. User story ứng viên (MVP / R1)

Đây là các story ứng viên ở mức tiêu đề, chưa có acceptance criteria. Bước *User Story Authoring* sẽ viết chi tiết.
Ước lượng (S/M/L) là **cỡ tương đối**, chưa phải story point.

| ID | Story (Là … tôi muốn … để …) | Function | Cỡ | Phụ thuộc |
|---|---|---|---|---|
| **Nền tảng** |||||
| US-001 | Là ADM, tôi muốn tạo người dùng và gán vai trò để kiểm soát ai làm gì | C0.1–C0.2 | M | — |
| US-002 | Là ADM, tôi muốn giới hạn người dùng theo kho để thủ kho chỉ thao tác kho mình | C0.2 | S | US-001 |
| US-003 | Là ADM, tôi muốn cấu hình mẫu mã chứng từ/serial để mã đúng quy ước công ty | C0.3 | S | — |
| US-004 | Là WHM, tôi muốn xem nhật ký thay đổi của một chứng từ để phục vụ audit | C0.5 | M | — |
| **Danh mục** |||||
| US-010 | Là WHM, tôi muốn khai báo Xưởng/Kho/Vị trí để mô tả layout kho | C1.1 | M | — |
| US-011 | Là WHM, tôi muốn in tem QR vị trí để thủ kho quét khi cất/lấy hàng | C1.6 | S | US-010 |
| US-012 | Là WHM, tôi muốn khai báo item với chiến lược xuất, cờ QC, tồn an toàn để hệ thống xử lý đúng theo mặt hàng | C1.2 | M | — |
| US-013 | Là PUR, tôi muốn quản lý NCC để lập PO | C1.3 | S | — |
| US-014 | Là ADM, tôi muốn quản lý mã lý do để chuẩn hóa điều chỉnh/hủy | C1.4 | S | — |
| **Mua hàng** |||||
| US-020 | Là PUR, tôi muốn lập PO và gửi duyệt để đặt hàng NCC | C2.3 | M | US-012, US-013 |
| US-021 | Là PUR, tôi muốn import dòng PO từ CSV để không nhập tay PO lớn | C2.4 | M | US-020 |
| US-022 | Là APR, tôi muốn duyệt/từ chối PO để kiểm soát mua hàng | C2.5 | S | US-020 |
| US-023 | Là PUR, tôi muốn thấy số còn phải nhận của từng dòng PO để theo dõi giao hàng | C2.6 | S | US-030 |
| **Nhập kho** |||||
| US-030 | Là WHK, tôi muốn lập phiếu nhập theo PO, khai lô gốc và chia kiện để ghi nhận hàng về | C3.1 | L | US-022 |
| US-031 | Là WHK, tôi muốn lập phiếu nhập không theo PO (trả về, khác) | C3.6 | S | US-030 |
| US-032 | Là WHK, tôi muốn chuyển phiếu sang In tem và in tem QR kiện để dán lên hàng | C3.2 | M | US-030 |
| US-033 | Là WHK, tôi muốn quét kiện vào vị trí để tạo tồn kho | C3.3 | L | US-032, US-010 |
| US-034 | Là WHK, tôi muốn hủy kiện/phiếu khai sai để sửa nhầm lẫn | C3.4 | M | US-032 |
| US-035 | Là WHK, tôi muốn in lại tem kiện | C3.5 | S | US-032 |
| US-036 | Là WHM, tôi muốn import tồn đầu kỳ để go-live | C3.6 | M | US-033 |
| **Chất lượng** |||||
| US-040 | Là QA, tôi muốn cập nhật kết quả QC cho lô gốc để hàng được phép sử dụng | C4.1 | M | US-033 |
| US-041 | Là WHK, tôi muốn hệ thống chặn kiện chưa đạt QC/hết hạn khi soạn/xuất để không dùng sai hàng | C4.2 | M | US-040 |
| **Điều chuyển** |||||
| US-050 | Là WHM, tôi muốn lập và phát hành yêu cầu chuyển kho | C5.1 | M | US-012 |
| US-051 | Là WHK, tôi muốn được gợi ý kiện theo FIFO/FEFO khi soạn để xuất đúng lô | C5.2 | M | US-050, US-041 |
| US-052 | Là WHK, tôi muốn quét kiện và xác nhận soạn | C5.3 | L | US-051 |
| US-053 | Là WHK, tôi muốn hủy phiếu soạn chưa nhận để hoàn trả hàng | C5.3 | S | US-052 |
| US-054 | Là WHK nơi đến, tôi muốn quét nhận hàng vào vị trí | C5.4 | L | US-052 |
| US-055 | Là WHM, tôi muốn hệ thống ghi nhận và cảnh báo khi nhận thiếu | C5.5 | M | US-054 |
| US-056 | Là WHK, tôi muốn đổi vị trí kiện trong kho bằng quét | C5.6 | S | US-033 |
| **Xuất kho** |||||
| US-060 | Là WHM, tôi muốn lập phiếu xuất (có thể chỉ định kiện) | C6.1 | M | US-041 |
| US-061 | Là WHM, tôi muốn phát hành phiếu để giữ chỗ kiện | C6.2 | M | US-060 |
| US-062 | Là WHK, tôi muốn quét thực xuất, xuất nhiều lần | C6.3 | L | US-061 |
| US-063 | Là WHM, tôi muốn hoàn tất/hủy phiếu và trả giữ chỗ | C6.4 | S | US-061 |
| **Xử lý lô** |||||
| US-070 | Là WHK, tôi muốn tách một kiện thành nhiều kiện con | C7.1 | M | US-033 |
| US-071 | Là QA, tôi muốn xem cây cha–con của kiện | C7.3 | S | US-070 |
| **Kiểm kê** |||||
| US-080 | Là WHM, tôi muốn lập và phát hành lệnh kiểm kê theo vị trí | C8.1 | M | US-010 |
| US-081 | Là WHM, tôi muốn bắt đầu kiểm kê: chụp tồn và khóa các vị trí trong lệnh | C8.2 | L | US-080 |
| US-082 | Là CNT, tôi muốn quét đếm kiện tại vị trí | C8.3 | L | US-081 |
| US-083 | Là CNT, tôi muốn ghi nhận kiện lạ tại vị trí | C8.4 | M | US-082 |
| US-084 | Là APR, tôi muốn duyệt/từ chối kết quả và để hệ thống điều chỉnh tồn | C8.5–C8.6 | L | US-082 |
| US-085 | Là WHM, tôi muốn hoàn tất/hủy lệnh để mở khóa kho | C8.7 | S | US-084 |
| **Tồn kho & báo cáo** |||||
| US-090 | Là WHM, tôi muốn tra cứu tồn và tồn khả dụng theo kho/vị trí/item/lô | C9.1 | M | US-033 |
| US-091 | Là WHM, tôi muốn tra cứu lịch sử giao dịch | C9.2 | M | US-033 |
| US-092 | Là ACC, tôi muốn báo cáo Nhập–Xuất–Tồn theo kỳ | C9.3–C9.4 | L | US-091 |
| US-093 | Là WHM, tôi muốn xuất Excel các màn tra cứu/báo cáo | C9.8 | S | US-090 |
| **Cảnh báo** |||||
| US-100 | Là WHM, tôi muốn nhận cảnh báo lô sắp/đã hết hạn hằng ngày | C10.1, C0.4 | M | US-033 |
| US-101 | Là WHM, tôi muốn nhận cảnh báo item dưới tồn an toàn | C9.5 | S | US-090 |
| US-102 | Là người liên quan, tôi muốn nhận thông báo khi chứng từ cần tôi xử lý | C10.2 | M | US-001 |

**Tổng cộng: 48 story MVP** (S: 16 · M: 23 · L: 9).

### Story ứng viên bổ sung (v0.2)

| ID | Story | Function | Cỡ | Phụ thuộc |
|---|---|---|---|---|
| **Admin** |||||
| US-005 | Là ADM, tôi muốn tự định nghĩa vai trò và chỉnh ma trận quyền để phân quyền đúng theo vị trí công việc | C0.8 | M | US-001 |
| US-006 | Là ADM, tôi muốn cấu hình luồng duyệt nhiều cấp theo loại chứng từ và giá trị | C0.9 | L | US-005 |
| US-007 | Là ADM (cùng đội triển khai), tôi muốn khởi tạo hệ thống lần đầu và chọn phân hệ sử dụng để doanh nghiệp bắt đầu dùng được ngay | C0.6 | M | — |
| US-008 | Là ADM, tôi muốn khai báo thông tin doanh nghiệp và tham số hệ thống | C0.7 | S | US-007 |
| US-015 | Là ADM, tôi muốn quản lý nhóm hàng dạng cây để phân loại và báo cáo | C1.7 | S | — |
| US-016 | Là ADM, tôi muốn khai báo ĐVT và hệ số quy đổi cho item để mua/bán theo nhiều ĐVT | C1.8 | M | US-012 |
| US-017 | *(v0.4)* Là WHM, tôi muốn theo dõi song song hai ĐVT (ví dụ con và kg) cho hàng có trọng lượng thay đổi | C1.10 | L | US-016 |
| **Khách hàng & giá bán** |||||
| US-110 | Là SAL, tôi muốn quản lý khách hàng và hạn mức công nợ | C12.1 | M | — |
| US-111 | Là SAL, tôi muốn xem lịch sử mua và ghi nhận chăm sóc khách hàng | C12.2 | M | US-110, US-123 |
| US-112 | Là SAM, tôi muốn lập template bảng giá bán | C12.3 | M | US-016, US-110 |
| US-113 | Là SAM, tôi muốn cấu hình chính sách chiết khấu | C12.4 | M | US-112 |
| **Bán hàng & hóa đơn** |||||
| US-120 | Là SAL, tôi muốn lập đơn bán hàng | C13.1 | L | US-112 |
| US-121 | Là SAM, tôi muốn duyệt đơn vượt hạn mức/giá để kiểm soát rủi ro | C13.2 | M | US-120, US-006 |
| US-122 | Là SAL, tôi muốn hàng được giữ cho đơn đã duyệt | C13.3 | M | US-121 |
| US-123 | Là ACC, tôi muốn lập và phát hành hóa đơn bán | C13.4, C11.5 | L | US-133 |
| US-124 | Là SAL, tôi muốn xử lý hàng bán bị trả lại | C13.5 | M | US-123 |
| US-125 | Là SAM, tôi muốn xem báo cáo doanh số và lãi gộp | C13.6 | M | US-123, US-151 |
| **Outbound** |||||
| US-130 | Là WHM, tôi muốn gom đơn thành đợt soạn | C14.1 | M | US-122 |
| US-131 | Là WHK, tôi muốn soạn hàng theo đợt bằng PDA | C14.2 | L | US-130 |
| US-132 | Là PCK, tôi muốn đóng gói và in nhãn thùng | C14.3 | M | US-131 |
| US-133 | Là PCK, tôi muốn lập phiếu giao và xác nhận giao hàng | C14.4 | L | US-132 |
| **Công nợ** |||||
| US-140 | Là ACC, tôi muốn công nợ phải thu tự ghi nhận từ hóa đơn bán | C15.1 | S | US-123 |
| US-141 | Là ACC, tôi muốn lập phiếu thu và cấn trừ công nợ | C15.2 | M | US-140 |
| US-142 | Là ACC, tôi muốn nhập hóa đơn mua, đối chiếu 3 chiều và ghi công nợ phải trả | C15.3 | L | US-033 |
| US-143 | Là ACC, tôi muốn lập phiếu chi và cấn trừ công nợ phải trả | C15.4 | M | US-142 |
| US-144 | Là ACC, tôi muốn báo cáo công nợ, tuổi nợ và biên bản đối chiếu | C15.5 | M | US-141, US-143 |
| US-145 | Là ACC, tôi muốn import số dư công nợ đầu kỳ | C15.6 | S | US-110, US-013 |
| **Giá vốn** |||||
| US-150 | Là ACC, tôi muốn hệ thống xác định giá nhập kho | C16.1 | M | US-033 |
| US-151 | Là ACC, tôi muốn hệ thống tính giá xuất bình quân di động | C16.2 | L | US-150 |
| US-152 | Là ACC, tôi muốn xem NXT có giá trị và giá trị tồn kho | C16.3 | M | US-151, US-092 |
| US-153 | Là ACC, tôi muốn khóa sổ kỳ | C16.4 | S | US-151 |

**Tổng v0.4: 79 story** (48 cũ + 31 mới). Phần mới: S 5 · M 18 · L 8.

### Story ứng viên bổ sung (v0.5) — Điều phối giao hàng

| ID | Story | Function | Cỡ | Phụ thuộc |
|---|---|---|---|---|
| US-170 | Là SAL, tôi muốn phân loại dòng MTO/STOCK và đánh dấu đơn FLASH | C17.1 | M | US-120, US-122 |
| US-171 | Là WHM, tôi muốn có kế hoạch giao 7 ngày theo ngày × chuyến và sửa được | C17.2 | L | US-170 |
| US-172 | Là PCK, tôi muốn bàn giao cả chuyến cho đơn vị vận chuyển | C17.3 | M | US-171, US-133 |
| US-173 | Là WHM, tôi muốn đơn FLASH đi chuyến riêng trong ngày | C17.4 | S | US-170, US-172 |
| US-174 | Là WHK, tôi muốn nhận hàng MTO gắn đơn và xuất ngay | C17.5 | L | US-170, US-033, US-130 |
| US-175 | Là WHM, tôi muốn ghi nhận NCC giao thẳng hàng MTO cho khách | C17.6 | L | US-170, US-151, US-142 |
| US-176 | Là WHM, tôi muốn đóng kho cuối ngày | C17.7 | M | US-171, US-172 |
| US-177 | Là WHM / kho văn phòng, tôi muốn theo dõi tiến độ giao hàng | C17.8 | M | US-171, US-176 |
| US-178 | Là nhân viên kho văn phòng, tôi muốn xem trên một màn đơn hôm nay, kết quả các ngày đã qua và khối lượng 7 ngày tới | C17.9 | M | US-171, US-176, US-177 |
| US-179 | Là WHM, tôi muốn quản lý danh mục đơn vị vận chuyển và chọn đơn vị mặc định tự gán cho đơn | C17.10 | S | US-120, US-170, US-172 |

**Tổng v0.5: 87 story** (79 + 8 mới). Phần mới: S 1 · M 4 · L 3.
**Tổng v0.5.1: 88 story** (thêm US-178, cỡ M).

---

## 6. Story map

Trục ngang là hành trình hàng hóa trong kho. Trục dọc là release.

| Backbone → | Thiết lập | Đặt hàng | Nhận hàng | Kiểm soát QC | Lưu kho & di chuyển | Xuất | Kiểm kê | Theo dõi |
|---|---|---|---|---|---|---|---|---|
| **R1 – MVP** | Người dùng/vai trò, kho-vị trí, item, NCC, lý do, mã chứng từ | PO thủ công + CSV, duyệt PO | Phiếu nhập, in tem, quét nhận, hủy, in lại, tồn đầu kỳ | QC thủ công, chặn khả dụng | Yêu cầu chuyển, soạn FIFO/FEFO, nhận, thất lạc, đổi vị trí, tách kiện | Phiếu xuất, giữ chỗ, thực xuất | Lệnh, snapshot, khóa kho, đếm, kiện lạ, duyệt, điều chỉnh | Tồn, lịch sử, NXT, chốt sổ, cảnh báo HSD & tồn an toàn, Excel |
| **R2** | Import danh mục | Yêu cầu mua + duyệt, PO từ yêu cầu | — | Tái kiểm theo ngày | Điều chuyển nhanh, gộp kiện | Trả NCC có chứng từ NCC | — | Truy xuất nguồn gốc, Min/Max, trung tâm thông báo, API kế toán |
| **R3** | — | — | Nhập TP từ SX | Re-IQC liên xưởng, tích hợp QMS, lấy mẫu | Cấp NVL cho lệnh SX, cấp bổ sung, trả NVL | Xuất tự động theo tiêu hao, Delivery Order | — | Truy xuất theo công đoạn SX |

### Story map phân hệ Bán hàng – Công nợ (v0.2)

| Backbone → | Thiết lập | Đặt hàng | Giữ hàng | Soạn & đóng gói | Giao | Hóa đơn | Thu / trả tiền | Theo dõi |
|---|---|---|---|---|---|---|---|---|
| **R1 – MVP** | Khởi tạo hệ thống, vai trò, luồng duyệt, ĐVT, nhóm hàng, KH, bảng giá | Đơn bán, duyệt hạn mức/giá | Giữ hàng item × kho | Wave, soạn PDA, đóng gói | Phiếu giao, xác nhận, giao thất bại | Hóa đơn bán + HĐĐT; hóa đơn mua + đối chiếu 3 chiều | Phiếu thu, phiếu chi, cấn trừ, số dư đầu kỳ | Tuổi nợ, đối chiếu, giá vốn BQ, NXT giá trị, khóa sổ |
| **R1 – v0.5** | — | Loại dòng MTO/STOCK, đơn FLASH | Chỉ giữ cho STOCK; MTO qua kho gắn đơn | Đợt soạn theo chuyến, FLASH ưu tiên | Kế hoạch 7 ngày, bàn giao chuyến, giao thẳng, đóng kho cuối ngày | — | — | Màn theo dõi giao hàng |
| **R2** | Chiết khấu nâng cao, khuyến mãi | Báo giá | — | — | Kết nối đơn vị vận chuyển (gồm API Giao Hàng Nhanh) | Hàng bán trả lại | Bù trừ công nợ KH–NCC | Chăm sóc KH, lãi gộp |

### Đường găng của MVP

```mermaid
flowchart LR
    A[US-001 Người dùng/vai trò] --> B[US-010 Kho/Vị trí]
    B --> C[US-012 Item]
    C --> D[US-020/022 PO]
    D --> E[US-030 Phiếu nhập]
    E --> F[US-032 In tem]
    F --> G[US-033 Quét nhận → TỒN]
    G --> H[US-040/041 QC & khả dụng]
    H --> I[US-051/052 Soạn]
    I --> J[US-054 Nhận]
    H --> K[US-060..062 Xuất]
    G --> L[US-080..084 Kiểm kê]
    G --> M[US-090..092 Báo cáo]
```

**US-033 (quét nhận tạo tồn)** là nút cổ chai: mọi luồng sau đều cần có tồn. Nên làm sớm nhất, kèm US-036 (import tồn đầu kỳ) để có dữ liệu thử cho soạn/xuất/kiểm kê sớm.

**Gợi ý thứ tự sprint** (sơ bộ — để bước Agile/PO chốt):
1. Nền tảng + danh mục.
2. PO + nhập kho tới tạo tồn.
3. QC + tồn kho + lịch sử.
4. Điều chuyển.
5. Xuất kho + tách kiện.
6. Kiểm kê.
7. Báo cáo NXT + cảnh báo + hardening.

---

## 7. Kiểm tra độ đầy đủ

| Hạng mục | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Luồng chính | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Luồng thay thế (hủy/sửa) | ✔ vô hiệu | ✔ từ chối/hủy | ✔ hủy kiện/phiếu | ✔ đổi kết quả | ✔ hủy soạn | ✔ hủy phiếu | ⚠ hoàn tác tách? | ✔ hủy lệnh | — | — |
| Ngoại lệ | ✔ trùng mã | ✔ vượt số PO | ✔ trùng serial, kho kiểm kê | ✔ hết hạn | ✔ nhận thiếu, vượt SL | ✔ thiếu tồn | ✔ đang giữ chỗ | ✔ dở dang, kiện lạ | — | ✔ gửi trùng |
| Vòng đời dữ liệu (CRUD) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | đọc | — |
| Phân quyền | ✔ C0.2 | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Audit | ✔ C0.5 + sổ giao dịch (mọi capability) |||||||||
| Import / Export | S | ✔ CSV | ✔ tồn đầu kỳ | — | — | — | — | ⚠ xuất phiếu đếm? | ✔ Excel | — |
| Thông báo | — | ✔ | ✔ hoàn tất nhập | ✔ | ✔ phát hành, thiếu | ✔ | — | ✔ bắt đầu/kết thúc | ✔ | ✔ |
| Tích hợp | — | — | — | R3 | R3 | R3 | — | — | R2 | — |
| Cấu hình | ✔ | — | — | — | — | — | — | — | ✔ chu kỳ chốt | ✔ C0.4 |

⚠ = khoảng trống, chuyển thành câu hỏi mở dưới đây.

**Sự kiện cần gửi thông báo (C10.2):**
- PO gửi duyệt / được duyệt / bị từ chối.
- Phiếu nhập hoàn tất.
- Có kiện chờ QC.
- Yêu cầu chuyển được phát hành.
- Phiếu soạn đã xác nhận.
- Nhận thiếu.
- Phiếu xuất phát hành.
- Lệnh kiểm kê bắt đầu / kết thúc.
- Kết quả kiểm kê chờ duyệt.

**NFR liên quan** (ghi chú, không phải nhánh chức năng):
- Thao tác quét trên PDA phản hồi < 1 giây.
- Tồn cập nhật ngay trong cùng giao dịch, không trễ.
- Thiết kế cho 100k+ kiện đang hoạt động và vài triệu giao dịch mỗi năm (*Inferred*).
- Giao diện PDA dùng được bằng một tay, tiếng Việt và tiếng Anh.
- PDA chạy offline tạm thời: *Open*.

---

## 8. Rủi ro & phụ thuộc

| Loại | Nội dung | Ảnh hưởng | Xử lý |
|---|---|---|---|
| Phụ thuộc | Thiết bị PDA và máy in tem (loại, khổ tem, giao thức in) | US-011, US-032, mọi story quét | Chốt phần cứng trước sprint 2 |
| Phụ thuộc | Dữ liệu tồn đầu kỳ của khách hàng | US-036, go-live | Mẫu file import + đợt chạy thử |
| Rủi ro | Logic đồng thời: hai người cùng soạn/xuất một kiện | Tồn âm, vi phạm BR-02 | Khóa lạc quan/bi quan ở mức kiện — Architect quyết |
| Rủi ro | Snapshot tồn khi bắt đầu kiểm kê lớn | Chậm, khóa kho lâu | Chia lệnh theo vị trí; đo hiệu năng sớm |
| Rủi ro | Giả định A-01…A-08 sai | Phải phân rã lại | PO xác nhận trước khi viết story chi tiết |

## 9. Câu hỏi mở

1. **Đã trả lời** — xem §0. Câu hỏi mới của v0.2 (Q-21…Q-33): [User Stories README §6](../../user-stories/mes-api-warehouse/README.md).
2. ~~Kiện lạ khi kiểm kê~~ — **Đã trả lời (v0.4):** tạo kiện khi duyệt kết quả.
3. ~~Gộp kiện~~ — **Đã trả lời (v0.4):** cùng lô gốc, cùng kho **và** cùng trạng thái QC.
4. **Hoàn tác tách kiện**: có cho phép gộp lại ngay sau khi tách nhầm không?
5. **Tái kiểm theo ngày** (C4.3): hệ thống tự chuyển kiện về chờ QC, hay chỉ cảnh báo?
6. ~~Hàng thất lạc~~ — **Đã trả lời (v0.4):** đưa vào kho ảo Thất lạc (R-06 được duyệt).
7. ~~Kiện QC không đạt~~ — **Đã trả lời (v0.4):** chỉ xuất bằng phiếu Trả NCC và Hủy hàng.
8. **Kiểm kê**: có cần in/xuất phiếu đếm giấy làm phương án dự phòng không?
9. **PDA offline**: có yêu cầu thao tác khi mất mạng không?

---

## Phụ lục — Truy vết

| Mục tiêu | Capability | Feature Brief | Story MVP |
|---|---|---|---|
| O1 Tồn chính xác | C3, C5, C6, C7, C8, C9.1 | F-05…F-11, F-14, F-15, F-17, F-19, F-20, F-21 | US-030…036, 050…085, 090 |
| O2 Không dùng hàng sai | C4, C10.1, C1.2 | F-26, F-31, F-02 | US-012, 040, 041, 051, 100 |
| O3 Truy xuất | C0.5, C7.3, C9.2, C9.6 | F-23, F-24 | US-004, 071, 091 |
| O4 Cấp phát nhanh | C5, C1.6 | F-09, F-10, F-11 | US-011, 050…056 |
| O5 Đối soát kế toán | C9.3, C9.4, C11.1 | F-22, F-30 | US-092 |
| Quản trị | C0, C1, C2 | F-01…F-04 | US-001…023 |
| *(v0.5)* Giao đúng chuyến, chốt ngày | C17 | F-56…F-62 | US-170…178 |

**Function chưa có story MVP:** C1.5, C2.1, C2.2, C4.3–C4.5, C5.7, C5.8, C6.5, C7.2, C9.6, C9.7, C10.3, C11.\* — đều ở R2/R3 theo đúng chủ đích, không phải bỏ sót.
