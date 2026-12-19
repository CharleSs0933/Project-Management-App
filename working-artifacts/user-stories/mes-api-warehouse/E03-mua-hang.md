# E03 — Mua hàng

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Nguồn hệ thống cũ: `PurchaseOrderServiceImpl`, `PurchaseOrderDetailServiceImpl`, `PurchaseOrderDetailCSVImpl`, entity `PurchaseOrder`/`PurchaseOrderDetail`. Độ tin cậy: **Confirmed** trừ khi ghi khác.
> MVP chỉ có PO loại **STANDARD**. Yêu cầu mua và PO lập từ yêu cầu mua để sang R2.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-020, US-021 | R1 **chỉ dùng VND**; bỏ chọn tiền tệ trên PO và cột `CURRENCY` trong CSV chỉ chấp nhận VND (hoặc để trống). | Q-22 |
| US-022 | Duyệt PO theo luồng nhiều cấp (US-006) — **đã xác nhận**. | Q-03 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-020 | Dòng PO chọn **ĐVT** trong các ĐVT *Dùng khi mua* của item (mặc định ĐVT mua mặc định); đơn giá theo ĐVT đó; thêm cột **CK %**; thuế suất mặc định lấy từ item. SL còn phải nhận hiển thị theo ĐVT của dòng kèm quy đổi ĐVT cơ sở. Tổng VAT tách theo từng thuế suất. Ngày PO không thuộc kỳ đã khóa. | DC-03, US-016, R-11 |
| US-021 | File CSV thêm cột tùy chọn `UOM` (mặc định ĐVT mua mặc định), `DISCOUNT_PERCENT`, `VAT_RATE`. ĐVT không thuộc item hoặc không *Dùng khi mua* → lỗi dòng. | DC-03 |
| US-022 | **Q-03 đã trả lời:** duyệt theo luồng cấu hình ở **US-006** (nhiều bước, theo giá trị, theo chi nhánh). AC 1–2 áp dụng cho từng bước; AC 7 thay bằng tham số "Khi không có luồng khớp" của US-006. Nguyên tắc người lập không tự duyệt giữ nguyên (US-006 AC 5). | DC-07 |
| US-023 | Thêm cột **SL đã có hóa đơn mua / chưa có hóa đơn** (US-142). PO chỉ `COMPLETED` theo SL nhận như cũ; HĐ mua không ảnh hưởng trạng thái PO. | US-142 |


## Vòng đời PO (dùng chung cho E03)

```mermaid
stateDiagram-v2
    [*] --> NEW: Lưu nháp
    NEW --> SUBMITTED: Gửi duyệt
    NEW --> CANCELLED: Hủy
    SUBMITTED --> APPROVED: Duyệt
    SUBMITTED --> REJECTED: Từ chối (lý do)
    SUBMITTED --> CANCELLED: Hủy
    REJECTED --> NEW: Sửa lại
    APPROVED --> IN_PROGRESS: Phiếu nhập đầu tiên chuyển In tem
    APPROVED --> CANCELLED: Hủy (chưa có phiếu nhập In tem)
    IN_PROGRESS --> COMPLETED: Mọi dòng còn lại = 0
    COMPLETED --> IN_PROGRESS: Hủy kiện đã nhập
```

> **Khác hệ thống cũ:** thêm `REJECTED → NEW` (hệ thống cũ có cho yêu cầu mua, không có cho PO) và `APPROVED → CANCELLED`. Cần PO xác nhận.

---

## US-020 — Lập và gửi duyệt Đơn mua hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E03 Mua hàng |
| Vai trò | PUR |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-012 (Item), US-013 (NCC) |
| Truy vết | C2.3 · F-04 |
| Trạng thái | Draft |

**Phát biểu:** Là **Nhân viên mua hàng**, tôi muốn lập đơn mua hàng gồm các mặt hàng, số lượng, đơn giá và ngày dự kiến nhận, rồi gửi duyệt, để kho biết sẽ nhận gì và đối chiếu khi hàng về.

**Điều kiện tiên quyết:** NCC và item đang hoạt động.

**Luồng:**
1. PUR mở "Tạo PO" và chọn NCC.
2. Thêm dòng hàng (thủ công hoặc import CSV — US-021).
3. Bấm *Lưu nháp* (trạng thái `NEW`) hoặc *Lưu & gửi duyệt* (`SUBMITTED`).
4. Hệ thống thông báo cho người duyệt.

**Định nghĩa màn hình — Đầu PO**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra | Sửa được |
|---|---|---|---|---|---|
| Mã PO | Text | — | Tự sinh (CA-03) | — | Không |
| Nhà cung cấp | Chọn | ✔ | — | NCC đang hoạt động | Khi `NEW/REJECTED` |
| Ngày đặt hàng | Ngày | ✔ | Hôm nay | — | Khi `NEW/REJECTED` |
| Ngày dự kiến nhận | Ngày | ✔ | — | ≥ Ngày đặt hàng | Khi `NEW/REJECTED` |
| Diễn giải | Text ≤ 500 | | — | — | Khi `NEW/REJECTED` |
| Người lập / Người duyệt / Ngày duyệt | Chỉ đọc | — | Hệ thống | — | Không |
| Trạng thái | Chỉ đọc | — | `NEW` | — | Không |

**Định nghĩa màn hình — Dòng PO**

| Trường | Kiểu | Bắt buộc | Kiểm tra | Ghi chú |
|---|---|---|---|---|
| Item | Chọn | ✔ | Item hoạt động; **không trùng item trong cùng PO** | *Assumption*: hệ thống cũ không chặn trùng |
| ĐVT | Chỉ đọc | — | Lấy từ item | |
| Số lượng đặt | Số > 0 | ✔ | Tối đa 3 chữ số thập phân | |
| Đơn giá | Số ≥ 0 | | | |
| Tiền tệ | Chọn | | Mặc định VND | |
| Thuế suất (%) | Số 0–100 | | | |
| Thành tiền trước / sau thuế | Chỉ đọc | — | = SL × đơn giá (× (1 + thuế)) | |
| Số lượng còn phải nhận | Chỉ đọc | — | Ban đầu = SL đặt | Cập nhật ở US-023 |

**Acceptance criteria**

1. **Lưu nháp** — *Given* có NCC và ít nhất 1 dòng hợp lệ, *When* bấm *Lưu nháp*, *Then* PO được tạo ở trạng thái `NEW`, có mã tự sinh, và "Còn phải nhận" = SL đặt cho từng dòng.
2. **Gửi duyệt** — *When* bấm *Lưu & gửi duyệt*, *Then* PO chuyển `SUBMITTED`, người có vai trò APR nhận thông báo, và PO không sửa được nữa.
3. **Không có dòng** — *Given* PO chưa có dòng nào, *When* gửi duyệt, *Then* báo "PO phải có ít nhất một dòng hàng".
4. **Số lượng biên** — SL = 0 hoặc âm thì báo lỗi tại dòng; SL = 0,001 thì hợp lệ.
5. **Trùng item** — *Given* item đã có trong PO, *When* thêm lại, *Then* báo "Item đã có ở dòng N".
6. **Ngày** — Ngày dự kiến nhận < Ngày đặt hàng thì báo lỗi.
7. **Sửa** — Chỉ sửa được PO ở `NEW` hoặc `REJECTED`. Ở các trạng thái khác, form chỉ đọc.
8. **Hủy** — PO ở `NEW` hoặc `SUBMITTED` hủy được, phải chọn lý do (nhóm "Từ chối duyệt/Hủy"); trạng thái → `CANCELLED`.
9. **Danh sách PO** — theo CA-04, có thêm bộ lọc NCC và khoảng ngày dự kiến nhận; hiển thị % đã nhận.

**Ngoài phạm vi:** PO từ yêu cầu mua (R2), in/gửi PO cho NCC qua email, nhiều lần giao theo lịch, chiết khấu.

---

## US-021 — Import dòng PO từ CSV

| Thuộc tính | Giá trị |
|---|---|
| Epic | E03 · Vai trò: PUR · Must / M |
| Phụ thuộc | US-020 |
| Truy vết | C2.4 · `PurchaseOrderDetailCSV` · R-04 |

**Phát biểu:** Là **Nhân viên mua hàng**, tôi muốn import các dòng PO từ file CSV, để không phải nhập tay những PO có hàng trăm dòng.

**Định dạng file** — giữ cột của hệ thống cũ để khách hàng hiện tại dùng lại được file:

| Cột | Bắt buộc | Ghi chú |
|---|---|---|
| `ITEM_CODE` | ✔ | Phải tồn tại và đang hoạt động |
| `QUANTITY` | ✔ | > 0 |
| `UNIT_PRICE` | | ≥ 0 |
| `CURRENCY` | | Mã tiền tệ hợp lệ |
| `VENDOR_CODE` | | Nếu có, phải trùng NCC của PO đang mở |
| `PURCHASE_ORDER_CODE`, `ORDER_DATE`, `EXPECTED_RECEIPT_DATE` | | Hệ thống cũ có các cột này. **MVP bỏ qua** khi import vào một PO có sẵn. *Open:* có cần tạo nhiều PO từ một file không? |

Định dạng ngày theo cấu hình site (hệ thống cũ đọc mẫu ngày từ Site Configuration).

**Acceptance criteria**

1. *Given* file hợp lệ, *When* import vào PO đang `NEW`, *Then* các dòng được thêm vào lưới và hiển thị "Đã import N dòng". Người dùng vẫn phải bấm Lưu.
2. *Given* file có dòng lỗi, *Then* **không dòng nào được thêm** (R-04), hệ thống hiển thị bảng lỗi gồm số dòng, cột, lý do và cho tải file lỗi.
3. *Given* file thiếu cột bắt buộc hoặc sai tên cột, *Then* báo "Thiếu cột ITEM_CODE".
4. *Given* item trong file đã có trên PO hoặc lặp trong file, *Then* đánh dấu là lỗi trùng.
5. File > 5 MB hoặc > 2.000 dòng thì từ chối (*Assumption* — chờ PO).
6. Có nút tải file mẫu.
7. Chấp nhận file UTF-8 có hoặc không có BOM, phân cách bằng dấu phẩy.

---

## US-022 — Duyệt / từ chối PO

| Thuộc tính | Giá trị |
|---|---|
| Epic | E03 · Vai trò: APR · Should / S |
| Phụ thuộc | US-020 · **Q-03** (có cần duyệt PO không) |
| Truy vết | C2.5 · A-07 (duyệt 1 cấp) |

**Phát biểu:** Là **Người duyệt**, tôi muốn duyệt hoặc từ chối PO đã gửi, để chỉ những đơn hợp lệ mới được dùng làm căn cứ nhập kho.

**Acceptance criteria**

1. *Given* PO `SUBMITTED`, *When* APR bấm *Duyệt*, *Then* trạng thái → `APPROVED`, ghi người và ngày duyệt, PUR nhận thông báo.
2. *When* APR bấm *Từ chối*, *Then* bắt buộc chọn lý do; trạng thái → `REJECTED`; PUR nhận thông báo kèm lý do; PUR sửa được rồi gửi lại.
3. Người lập PO không tự duyệt được PO của mình, kể cả khi có vai trò APR. *Assumption* — nguyên tắc bốn mắt.
4. Chỉ PO `APPROVED` hoặc `IN_PROGRESS` mới chọn được làm nguồn cho phiếu nhập (US-030).
5. *Given* PO `APPROVED` chưa có phiếu nhập nào ở In tem, *When* hủy, *Then* cho phép (kèm lý do). Nếu đã có thì từ chối.
6. APR có danh sách "Chờ tôi duyệt", có thể duyệt từng PO (duyệt hàng loạt ngoài phạm vi).
7. **Nếu Q-03 = không cần duyệt:** cấu hình site "PO tự duyệt" thì *Gửi duyệt* chuyển thẳng sang `APPROVED`.

---

## US-023 — Theo dõi số lượng còn phải nhận của PO

| Thuộc tính | Giá trị |
|---|---|
| Epic | E03 · Vai trò: PUR, WHM · Should / S |
| Phụ thuộc | US-030, US-033, US-034 |
| Truy vết | C2.6 · `remainingQuantity` · Confirmed |

**Phát biểu:** Là **Nhân viên mua hàng**, tôi muốn thấy mỗi dòng PO đã nhận bao nhiêu và còn bao nhiêu, và PO tự đóng khi nhận đủ, để biết NCC đã giao đủ chưa.

**Acceptance criteria**

1. *Given* phiếu nhập theo PO được lưu với SL item X = 30 trên dòng đặt 100, *Then* "Còn phải nhận" của dòng X = 70. (Hệ thống cũ trừ khi lưu phiếu nhập.)
2. *Given* phiếu nhập đầu tiên của PO `APPROVED` chuyển In tem, *Then* PO → `IN_PROGRESS`.
3. *Given* mọi dòng có "Còn phải nhận" = 0 sau khi quét nhận, *Then* PO tự chuyển `COMPLETED`.
4. *Given* kiện 10 đơn vị của item X bị hủy (US-034), *Then* "Còn phải nhận" của dòng X + 10; nếu PO đang `COMPLETED` thì quay về `IN_PROGRESS`.
5. *Given* phiếu nhập `INPUTTING` bị hủy (`VOID`) hoặc sửa giảm số lượng, *Then* số đã trừ được hoàn lại tương ứng.
6. Màn chi tiết PO có tab "Phiếu nhập liên quan": mã phiếu, ngày, SL theo item, trạng thái.
7. PUR đóng thủ công được PO `IN_PROGRESS` dù chưa nhận đủ (NCC giao thiếu và không giao nữa), bắt buộc lý do; trạng thái → `COMPLETED`. *Mới — không có trong hệ thống cũ, cần PO xác nhận.*

**Câu hỏi mở:** Có cần tính "còn phải nhận" theo số **đã quét nhận** thay vì số **đã khai trên phiếu**? Hệ thống cũ trừ ngay khi lưu phiếu nhập, nên phiếu nháp cũng "giữ" số lượng PO.
