# E08 — Xử lý lô

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `LotServiceImpl` (`create-separate-lot`, `lot-ready-to-separate`, `create-merge-of-parcels`, `scan-lot-merge-of-parcel`). Độ tin cậy: **Confirmed** trừ khi ghi khác.
> Gộp kiện (C7.2) thuộc R2. Quy tắc gộp đã xác định được từ code, ghi ở cuối file để dùng khi viết story R2.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-070 (mới AC) | **Hoàn tác tách kiện:** cho phép gộp lại vào kiện mẹ khi **mọi kiện con chưa phát sinh giao dịch nào** (chưa soạn, xuất, chuyển, đổi vị trí, kiểm kê). Serial con bị chuyển `VOID`, tem đã in vô hiệu; giao dịch `LOT_SEPARATION` được đảo bằng giao dịch ngược (R-07). Kiện con đã có giao dịch thì nút *Hoàn tác* bị ẩn. | FD §9 câu 4 |
| Gộp kiện (R2) | Bắt buộc **cùng lô gốc, cùng kho và cùng trạng thái QC**. | Q-18 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-070 | Tách kiện không làm đổi giá trị: kiện con mang đơn giá vốn của kiện mẹ; giá BQ không đổi. Kiện đang gắn đợt soạn/thùng chỉ được tách qua US-131/US-132. | DC-04, DC-06 |
| Gộp kiện (R2) | Như tách: giá trị không đổi. | DC-04 |


---

## US-070 — Tách kiện

| Thuộc tính | Giá trị |
|---|---|
| Epic | E08 Xử lý lô |
| Vai trò | WHK |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-033, US-032 (in tem) |
| Truy vết | C7.1 · F-17 · BR-06 · Mã lỗi cũ: `WAREHOUSE_LOT_IS_RESERVED`, `STOCKTAKING_ORDER_IN_PROGRESS_FOR_WAREHOUSE`, `WAREHOUSE_LOT_IS_USING_BY_PRODUCTION_ORDER_PACKAGING`, `WAREHOUSE_INVALID_QUANTITY` · Giao dịch `LOT_SEPARATION` |
| Ghi chú | Logic tách được dùng lại cho soạn một phần (D-05, US-052) |

**Phát biểu:** Là **Thủ kho**, tôi muốn chia một kiện thành nhiều kiện con với số lượng xác định, để cấp phát hoặc lưu trữ theo đơn vị nhỏ hơn mà vẫn giữ nguồn gốc.

**Luồng:**
1. Quét hoặc chọn kiện cha. Hệ thống hiển thị item, lô gốc, remain, vị trí, QC, HSD.
2. Khai số kiện con, bằng một trong hai cách:
   - Nhập "số kiện × SL"; kiện cuối nhận phần lẻ.
   - Nhập từng SL.
3. Xác nhận, rồi in tem cho các kiện con.

**Định nghĩa màn hình**

| Thành phần | Mô tả |
|---|---|
| Thông tin kiện cha | Chỉ đọc: serial, item, lô gốc, remain, vị trí, QC, HSD |
| Lưới kiện con | Serial (tự sinh, chỉ đọc), SL (bắt buộc > 0) |
| Tổng | Σ SL con / remain cha — hiển thị đỏ khi lệch |
| Nút | *Xác nhận & In tem* |

**Acceptance criteria**

1. **Tách thành công** — *Given* S1 remain 100, *When* tách thành 3 kiện 40/40/20, *Then*:
   - Tạo `S1_001` (40), `S1_002` (40), `S1_003` (20). Mỗi kiện con kế thừa item, lô gốc, NCC, kho, vị trí, trạng thái QC, số phiếu kiểm nghiệm, HSD, **ngày nhập gốc**, và tham chiếu tới cha.
   - S1: remain = 0, vòng đời → `DISPOSED`; dòng tồn của S1 bị xóa; mỗi kiện con có dòng tồn riêng.
   - Ghi giao dịch `LOT_SEPARATION`: xuất 100 cho S1, nhập 40/40/20 cho các kiện con.
2. **Tổng lệch** — Σ con ≠ remain cha thì báo "Tổng kiện con (90) phải bằng số còn lại (100)".
3. **Ít hơn 2 kiện con** — báo "Phải tách thành ít nhất 2 kiện".
4. **SL con ≤ 0** — báo lỗi.
5. **Đang giữ chỗ** — S1 có reserve > 0 thì báo "Kiện đang được giữ chỗ cho phiếu XK-…".
6. **Đang soạn** — S1 có picking > 0 thì từ chối.
7. **Kho đang kiểm kê** — từ chối (BR-04).
8. **Vòng đời không ACTIVE** — từ chối.
9. **Serial con khi cha đã từng tách** — Hậu tố tiếp tục số lớn nhất hiện có. Ví dụ đã có `S1_003` thì kiện mới là `S1_004`. Tách kiện con thì sinh `S1_001_001`. *Inferred từ logic hậu tố của hệ thống cũ — cần xác nhận định dạng.*
10. **Tách kiện PENDING/FAILED** — Cho phép; kiện con kế thừa trạng thái QC. *Assumption* — hệ thống cũ chỉ chặn theo giữ chỗ, kiểm kê và lệnh SX.
11. **Tem** — Sau khi xác nhận, mở ngay màn in tem cho các kiện con.

---

## US-071 — Tra cứu cây cha – con của kiện

| Thuộc tính | Giá trị |
|---|---|
| Epic | E08 · Vai trò: QA, WHM · Should / S |
| Phụ thuộc | US-070 |
| Truy vết | C7.3 · BR-06 · O3 · Hệ thống cũ: `parentId`, `parentSerialNumbers`, `originalLotId` |

**Phát biểu:** Là **Nhân viên chất lượng**, tôi muốn xem từ một serial bất kỳ ra toàn bộ kiện cha, kiện con và lô gốc liên quan, để khoanh vùng nhanh khi có sự cố chất lượng.

**Acceptance criteria**

1. Nhập hoặc quét một serial. Hệ thống hiển thị dạng cây: lô gốc → kiện gốc (từ phiếu nhập) → các thế hệ kiện con. Mỗi nút có serial, SL hiện tại, vòng đời, QC, kho/vị trí.
2. Kiện đang xem được làm nổi bật trên cây.
3. Bấm vào một nút để mở lịch sử giao dịch của kiện đó (US-091).
4. Từ cây xuất được danh sách mọi kiện thuộc lô gốc kèm vị trí hiện tại, ra Excel — phục vụ thu hồi.
5. Kiện sinh ra từ gộp (R2) hiển thị nhiều cha.

---

## Phụ lục — Quy tắc gộp kiện (cho story R2, C7.2)

Lấy từ `LotServiceImpl.createMergeOfParcels` và `checkAvailableLotForMerge`. **Confirmed.**

| # | Quy tắc | Mã lỗi cũ |
|---|---|---|
| M1 | Tối thiểu 2 kiện | `WAREHOUSE_AT_LEAST_TWO_LOT_TO_MERGE` |
| M2 | Phải chọn kiện chính | `WAREHOUSE_NEED_A_MAIN_LOT_TO_MERGE` |
| M3 | Các kiện **cùng lô gốc** | `WAREHOUSE_SERIAL_NUMBERS_NOT_SAME_ORIGINAL_LOT` |
| M4 | Các kiện **cùng kho** | `WAREHOUSE_SERIAL_NUMBERS_NOT_SAME_WAREHOUSE` |
| M5 | Cùng lệnh sản xuất (không áp dụng trong WMS độc lập) | `WAREHOUSE_SERIAL_NUMBERS_NOT_SAME_PRODUCTION_ORDER_CODE` |
| M6 | Kiện bị gộp → `DISPOSED`; giao dịch `MERGING_OF_PARCELS` | — |

→ Câu hỏi #3 ở Functional Decomposition ("chỉ gộp cùng lô gốc?") **đã có câu trả lời: Có.** Còn mở: có bắt buộc cùng trạng thái QC không? Code cũ không kiểm tra điều này.
