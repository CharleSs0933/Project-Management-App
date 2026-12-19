# E07 — Xuất kho

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `GoodsIssueServiceImpl`, `GoodsIssueExecutionServiceImpl`. Độ tin cậy: **Confirmed** trừ khi ghi khác.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-060 | Kiện `FAILED` / hết hạn chỉ chọn được ở phiếu **Trả NCC** và **Hủy hàng** — đã xác nhận. | Q-12 |
| US-061, US-062 | Định nghĩa **K5 đổi thành: kiện không nằm ở vị trí đang kiểm kê** (thay cho "kho không đang kiểm kê"). Kiểm kê chỉ khóa các vị trí thuộc lệnh (D-11). | Q-16 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| Phạm vi | **Bán hàng không dùng phiếu xuất nội bộ** — xuất theo đơn bán đi qua E13/E14. Câu "Ngoài phạm vi: xuất theo đơn bán (A-06)" không còn đúng: đã có ở E14. | DC-06 |
| US-060 | SL theo ĐVT bất kỳ của item. Phiếu loại **Hủy hàng (`DISPOSAL`)** phải qua luồng duyệt US-006 trước khi phát hành. Bỏ dòng "duyệt phiếu xuất nhiều cấp" khỏi Ngoài phạm vi. | DC-03, DC-07 |
| US-061 | Giữ chỗ kiện chỉ được trên phần khả dụng sau khi trừ giữ chỗ item của đơn bán (US-122 AC 2). | D-09 |
| US-062 | Mỗi lần thực xuất ghi **giá vốn BQ** (US-151). Ngày giao dịch là thời điểm quét (US-151 AC 7). | DC-04 |


## Loại phiếu xuất trong MVP

| Loại | Hệ thống cũ | MVP | Kiện được chọn |
|---|---|---|---|
| Xuất thông thường (`GENERIC`) | ✔ | ✔ | Khả dụng (K1–K5) |
| Trả nhà cung cấp (`RETURN_TO_SUPPLIER`) | ✔ | ✔ | Khả dụng **hoặc** `FAILED` / hết hạn |
| Hủy hàng (`DISPOSAL`) | — (mới) | ✔ | Khả dụng **hoặc** `FAILED` / hết hạn |
| `MANUFACTURING_CONSUMPTION`, `SAMPLING`, `DEDUCT_CANCELLED`, `ISSUE_TO_CRM`, `RECEIVING_FROM_CRM`, `RELEASE_LOT`, `CANCEL_LOT` | ✔ | ✘ (R3 hoặc không dùng) | — |

## Vòng đời phiếu xuất

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> RELEASED: Phát hành (giữ chỗ kiện chỉ định)
    NEW --> CANCELLED
    RELEASED --> IN_PROGRESS: Thực xuất một phần
    RELEASED --> COMPLETED: Thực xuất đủ
    RELEASED --> CANCELLED: Trả giữ chỗ
    IN_PROGRESS --> COMPLETED: Xuất đủ, hoặc đóng thủ công (lý do)
```

---

## US-060 — Lập phiếu xuất

| Thuộc tính | Giá trị |
|---|---|
| Epic | E07 Xuất kho |
| Vai trò | WHM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-041, US-014 |
| Truy vết | C6.1 · F-14 · BR-02 · Mã lỗi cũ: `WAREHOUSE_GOODS_ISSUE_ITEM_DUPLICATE_ITEM`, `…_ITEM_NOT_ENOUGH_QUANTITY`, `…_ITEM_DETAIL_DUPLICATE_LOT`, `…_ITEM_DETAIL_LOT_NOT_IN_WAREHOUSE`, `…_ITEM_DETAIL_LOT_NOT_ENOUGH_QUANTITY` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn lập phiếu xuất ghi rõ mặt hàng, số lượng và (nếu cần) kiện cụ thể phải xuất, để thủ kho có căn cứ lấy hàng và mọi lần xuất đều có chứng từ.

**Định nghĩa màn hình — Đầu phiếu**

| Trường | Kiểu | Bắt buộc | Kiểm tra | Sửa được |
|---|---|---|---|---|
| Mã | Chỉ đọc | — | Tự sinh | Không |
| Loại xuất | Chọn (bảng trên) | ✔ | — | Khi `NEW` |
| Kho xuất | Chọn | ✔ | Thuộc quyền | Khi `NEW` |
| NCC | Chọn | ✔ khi *Trả NCC* | — | Khi `NEW` |
| Lý do | Chọn (nhóm "Xuất kho") | ✔ khi *Hủy hàng*, *Xuất thông thường* | — | Khi `NEW` |
| Người / bộ phận nhận | Text ≤ 200 | ✔ khi *Xuất thông thường* | — | Khi `NEW` |
| Ngày xuất dự kiến | Ngày | ✔ | — | Khi `NEW` |
| Diễn giải | Text ≤ 500 | | — | Khi `NEW` |

**Định nghĩa màn hình — Dòng item & kiện chỉ định (tùy chọn)**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Item | Chọn | ✔ | Không trùng trong phiếu |
| SL xuất | Số > 0 | ✔ | ≤ tồn có thể xuất của item tại kho |
| Tồn có thể xuất | Chỉ đọc | — | Theo loại phiếu: khả dụng, hoặc khả dụng + `FAILED`/hết hạn |
| Kiện chỉ định | Chọn nhiều (lưới con) | | Kiện thuộc kho xuất, đủ SL, không trùng |
| SL theo kiện | Số > 0 | ✔ nếu chỉ định | ≤ `remain − reserve` |

**Acceptance criteria**

1. **Lưu không chỉ định kiện** — *Given* item X có tồn có thể xuất 100, *When* lập dòng X = 60 và lưu, *Then* phiếu ở `NEW`. Thủ kho được tự chọn kiện khi thực xuất.
2. **Lưu có chỉ định kiện** — *Given* dòng X = 60 chỉ định S1 = 40 và S2 = 20, *Then* lưu được. Tổng SL kiện chỉ định phải bằng SL dòng.
3. **Tổng kiện chỉ định ≠ SL dòng** — báo "Tổng SL kiện chỉ định (50) khác SL xuất (60)". *Assumption* — hệ thống cũ cho phép chỉ định một phần.
4. **Vượt tồn** — SL dòng > tồn có thể xuất thì báo lỗi "Không đủ tồn (100)".
5. **Trùng item / trùng kiện** — báo lỗi.
6. **Kiện không thuộc kho xuất** — báo lỗi.
7. **Loại phiếu quyết định kiện được chọn** — Phiếu *Xuất thông thường* không chọn được kiện `FAILED`/`PENDING`/hết hạn (US-041). Phiếu *Trả NCC* và *Hủy hàng* chọn được kiện `FAILED`/hết hạn, nhưng không chọn được kiện `PENDING`. *Assumption.*
8. **Trả NCC** — kiện chỉ định phải có NCC trùng NCC của phiếu. *Assumption.*
9. Phiếu `NEW` sửa được; hủy được kèm lý do (→ `CANCELLED`).

**Ngoài phạm vi:** xuất theo đơn bán (A-06), xuất cho Lệnh sản xuất (R3), duyệt phiếu xuất nhiều cấp.

---

## US-061 — Phát hành phiếu xuất và giữ chỗ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E07 · Vai trò: WHM · Must / M |
| Phụ thuộc | US-060 |
| Truy vết | C6.2 · `reserveQuantity` · Confirmed |

**Phát biểu:** Là **Quản lý kho**, tôi muốn phát hành phiếu xuất để giữ chỗ các kiện đã chỉ định, để không ai khác soạn hoặc xuất mất số hàng đó trước khi thủ kho lấy.

**Acceptance criteria**

1. *Given* phiếu `NEW` hợp lệ, *When* phát hành, *Then* hệ thống **kiểm tra lại tồn**. Với mỗi kiện chỉ định: `reserve += SL`. Phiếu → `RELEASED`; WHK của kho nhận thông báo.
2. *Given* tồn đã thay đổi kể từ lúc lập và không còn đủ, *When* phát hành, *Then* từ chối, chỉ rõ dòng hoặc kiện thiếu, và không giữ chỗ gì.
3. Dòng không chỉ định kiện thì **không giữ chỗ** (giống hệ thống cũ). Màn hình hiển thị cảnh báo "Dòng X không giữ chỗ, tồn có thể bị dùng bởi chứng từ khác". *Open:* có cần giữ chỗ ở mức item không?
4. Kiện đã giữ chỗ không còn khả dụng cho chứng từ khác ở phần đã giữ (K4).
5. Phiếu `RELEASED` không sửa được dòng; muốn sửa thì phải hủy rồi lập lại.

---

## US-062 — Thực xuất bằng quét

| Thuộc tính | Giá trị |
|---|---|
| Epic | E07 · Vai trò: WHK (PDA) · Must / **L** |
| Phụ thuộc | US-061 |
| Truy vết | C6.3 · F-15 · Mã lỗi cũ: `WAREHOUSE_GOODS_ISSUE_EXECUTION_ISSUE_DUPLICATE_LOT`, `…_ISSUE_MORE_THAN_ZERO`, `…_ITEM_NOT_IN_GOODS_ISSUE`, `…_LOT_NOT_IN_GOODS_ISSUE`, `…_ITEM_NOT_ENOUGH_ISSUE_QUANTITY`, `…_LOT_NOT_ENOUGH_AVAILABLE_QUANTITY` · Giao dịch `GOODS_ISSUE / GENERIC` |

**Phát biểu:** Là **Thủ kho**, tôi muốn quét các kiện và nhập số lượng thực xuất theo phiếu, có thể chia làm nhiều lần, để tồn được trừ đúng theo số hàng thực tế đã rời kho.

**Luồng (PDA):**
1. Chọn phiếu `RELEASED/IN_PROGRESS`. Hệ thống hiển thị dòng item: cần xuất / đã xuất / còn lại; kiện chỉ định (nếu có); gợi ý FIFO/FEFO cho dòng không chỉ định (dùng lại logic US-051).
2. Quét kiện. SL mặc định = min(còn lại của dòng, khả dụng của kiện + phần đã giữ cho phiếu này).
3. Xác nhận đợt xuất.

**Acceptance criteria**

1. **Xuất kiện chỉ định** — *Given* S1 giữ chỗ 40 cho phiếu, *When* xuất 40, *Then*:
   - S1: remain − 40, reserve − 40.
   - Tồn giảm 40.
   - Ghi giao dịch `GOODS_ISSUE / <loại phiếu>` xuất 40.
   - Nếu remain = 0 thì S1 → `STOCK_OUT` và dòng tồn bị xóa.
2. **Xuất kiện không chỉ định** — Dòng không chỉ định: quét kiện bất kỳ thỏa điều kiện của loại phiếu; trừ remain (không đụng reserve).
3. **Xuất một phần kiện** — *Given* S2 remain 50, xuất 20, *Then* S2 còn 30 tại chỗ. Xuất kho không tách kiện, vì hàng đã rời hệ thống. *Khác với soạn — D-05 không áp dụng.*
4. **Trạng thái phiếu** — Còn dòng chưa xuất đủ thì phiếu `IN_PROGRESS`; xuất đủ mọi dòng thì `COMPLETED` và hệ thống trả mọi phần giữ chỗ còn thừa.
5. **Xuất nhiều đợt** — Mỗi đợt xác nhận là một bản ghi *Thực xuất* (mã, người, thời điểm, danh sách kiện). Phiếu hiển thị lịch sử các đợt.
6. **Lỗi:**
   - Quét trùng kiện trong cùng đợt.
   - SL ≤ 0.
   - Item hoặc kiện không thuộc phiếu (khi dòng có chỉ định kiện).
   - Vượt "còn lại" của dòng.
   - Vượt khả dụng của kiện.
   - Kho đang kiểm kê.

   Mỗi trường hợp báo lỗi cụ thể và không ghi gì.
7. **Kiện chỉ định bị FAILED sau khi giữ chỗ** — Với phiếu *Xuất thông thường*: chặn và yêu cầu WHM xử lý. Với phiếu *Trả NCC* / *Hủy hàng*: cho xuất.
8. **Đồng thời** — Theo D-04.

**NFR:** Như US-052.

---

## US-063 — Hoàn tất / hủy phiếu xuất và trả giữ chỗ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E07 · Vai trò: WHM · Should / S |
| Phụ thuộc | US-061 |
| Truy vết | C6.4 · Confirmed (trả reserve khi hoàn tất/hủy) |

**Phát biểu:** Là **Quản lý kho**, tôi muốn hủy phiếu xuất chưa thực hiện hoặc đóng phiếu đang xuất dở, để các kiện đang bị giữ chỗ được giải phóng.

**Acceptance criteria**

1. *Given* phiếu `RELEASED` chưa có đợt xuất nào, *When* hủy kèm lý do, *Then* mọi reserve của phiếu được trả lại và phiếu → `CANCELLED`.
2. *Given* phiếu `IN_PROGRESS`, *When* WHM *Đóng phiếu* kèm lý do "Hoàn tất thiếu", *Then* phần reserve còn lại được trả, phiếu → `COMPLETED`, các đợt đã xuất giữ nguyên.
3. Phiếu `IN_PROGRESS` không hủy được (vì đã có hàng rời kho). Chỉ đóng được.
4. Sau khi trả reserve, các kiện liên quan trở lại khả dụng ngay.
5. Phiếu `RELEASED` quá ngày xuất dự kiến N ngày (cấu hình) thì WHM nhận nhắc nhở, để tránh giữ chỗ treo. *Mới.*
