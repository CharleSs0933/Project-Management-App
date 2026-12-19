# E09 — Kiểm kê

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `StocktakingOrderServiceImpl`, `StocktakingResultServiceImpl`, `StocktakingAdjustment`. Module `StockTaking` cũ (`CREATED → INSPECTING → ADJUSTED`) không đưa vào. Độ tin cậy: **Confirmed** trừ khi ghi khác.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-080 | Thêm trường **Đếm mù** (Có / Không), mặc định **Có**. Có → màn đếm (US-082) và phiếu đếm giấy không hiện SL sổ sách. | Q-13 |
| US-081 | **Khóa theo vị trí (D-11):** bắt đầu kiểm kê chỉ khóa **các vị trí thuộc lệnh**, không khóa cả kho. Danh sách thao tác bị chặn (AC 4) áp dụng cho kiện đang nằm ở các vị trí đó và cho thao tác quét **vào** các vị trí đó. Kiểm tra chứng từ dở dang chỉ xét chứng từ có kiện ở các vị trí trong lệnh (gồm đợt soạn có dòng ở các vị trí đó). Phần còn lại của kho vẫn nhập, xuất, bán hàng bình thường. Hai lệnh `IN_PROGRESS` không được trùng vị trí. | Q-16 |
| US-082 (mới AC) | **Phiếu đếm giấy dự phòng:** in phiếu đếm theo vị trí (tôn trọng chế độ đếm mù) và nhập kết quả trên web khi PDA hỏng; kết quả nhập web ghi rõ nguồn "Phiếu giấy" và người nhập. | FD §9 câu 8 |
| US-083 | Kiện lạ: **tạo kiện (hoặc kích hoạt lại serial) khi duyệt kết quả** — đã xác nhận, bỏ nhãn *Assumption*. | Q-11 |
| US-085 | **Còn kiện chưa đếm:** cho phép hoàn tất; kiện chưa đếm **giữ nguyên tồn, không điều chỉnh**, được ghi "Chưa kiểm" trong báo cáo kiểm kê. Khi hoàn tất phải xác nhận hộp thoại nêu số kiện chưa kiểm. | Q-14 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-080 | Trường *Người duyệt kết quả* chỉ dùng khi **không có luồng duyệt** khớp cho loại *Kết quả kiểm kê* (US-006). | DC-07 |
| US-081 | Chứng từ dở dang chặn bắt đầu kiểm kê thêm: **đợt soạn** `RELEASED/PICKING/PICKED` và **phiếu giao** `READY` của kho (E14). | DC-06 |
| US-084 | Duyệt theo luồng US-006; giá trị dùng để chọn luồng = **tổng giá trị chênh lệch tuyệt đối theo giá BQ**. Màn duyệt hiển thị giá trị chênh lệch (người có quyền xem giá vốn). Điều chỉnh tăng/giảm ghi giá BQ hiện tại (E16). Thiếu hàng làm khả dụng âm thì giảm giữ chỗ đơn bán theo US-122 AC 8. | DC-04, DC-06, DC-07 |


## Vòng đời

```mermaid
stateDiagram-v2
    direction LR
    state "Lệnh kiểm kê" as O {
      [*] --> NEW
      NEW --> RELEASED: Phát hành
      RELEASED --> IN_PROGRESS: Bắt đầu (snapshot + khóa kho)
      IN_PROGRESS --> COMPLETED: Hoàn tất (mở khóa)
      NEW --> CANCELLED
      RELEASED --> CANCELLED
      IN_PROGRESS --> CANCELLED: Hủy (mở khóa)
    }
```

```mermaid
stateDiagram-v2
    direction LR
    state "Kết quả theo kiện" as RS {
      [*] --> NA: Snapshot lúc bắt đầu
      NA --> DRAFT: Quét / nhập SL thực tế
      DRAFT --> NA: Bỏ quét (chỉ người đã quét)
      DRAFT --> SUBMITTED: Gửi duyệt
      SUBMITTED --> COMPLETED: Duyệt → điều chỉnh tồn
      SUBMITTED --> CANCELLED: Từ chối (bắt buộc ghi chú)
      CANCELLED --> DRAFT: Đếm lại (mới)
    }
```

**Phạm vi khóa** (BR-04): MVP chỉ có **cấp kiểm = Kho**, tức là khóa toàn bộ kho có vị trí nằm trong lệnh. Hệ thống cũ có trường `checkedLevel` theo cây phân cấp, nhưng thực tế chỉ khóa ở cấp kho. Kiểm kê theo cấp vị trí (khóa một phần kho) để sau — *Open*.

---

## US-080 — Lập và phát hành lệnh kiểm kê

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 Kiểm kê |
| Vai trò | WHM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-010 |
| Truy vết | C8.1 · F-19 · Mã lỗi cũ: `STOCKTAKING_ORDER_PLANNED_IS_REQUIRED`, `STOCKTAKING_ORDER_DETAIL_REQUIRED`, `STOCKTAKING_ORDER_STUCK_LOCATIONS` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn lập lệnh kiểm kê cho một tập vị trí trong một khoảng thời gian và phân công người kiểm, để kiểm kê có kế hoạch và không chồng lấn với lệnh khác.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Kiểm tra | Sửa được |
|---|---|---|---|---|
| Mã | Chỉ đọc | — | Tự sinh | Không |
| Kho | Chọn | ✔ | Thuộc quyền | Khi `NEW` |
| Vị trí | Chọn nhiều / "Tất cả vị trí của kho" | ✔ | ≥ 1 | Khi `NEW` |
| Bắt đầu dự kiến / Kết thúc dự kiến | Ngày giờ | ✔ khi phát hành | Kết thúc > Bắt đầu | Khi `NEW` |
| Người kiểm | Chọn nhiều (vai trò CNT) | ✔ | ≥ 1 | Đến khi `IN_PROGRESS` |
| Người duyệt kết quả | Chọn (vai trò APR/WHM) | ✔ | ≠ người kiểm | Đến khi `IN_PROGRESS` |
| Ghi chú | Text ≤ 500 | | — | ✔ |

**Acceptance criteria**

1. *Given* đủ trường, *When* lưu, *Then* lệnh ở `NEW`.
2. **Phát hành thiếu ngày dự kiến** — báo "Phải nhập thời gian dự kiến".
3. **Trùng lịch** — *Given* vị trí V1 đã thuộc một lệnh `RELEASED/IN_PROGRESS` khác có khoảng thời gian giao nhau, *When* phát hành, *Then* từ chối và liệt kê các vị trí trùng cùng mã lệnh trùng.
4. **Phát hành thành công** — lệnh → `RELEASED`; người kiểm, người duyệt và mọi WHK của kho nhận thông báo kèm thời gian dự kiến khóa kho.
5. **Không có vị trí** — báo lỗi.
6. Hủy được lệnh `NEW/RELEASED` kèm lý do.
7. Có thể in danh sách vị trí kèm số kiện dự kiến làm phiếu đếm giấy (dự phòng — câu hỏi #8 ở Functional Decomposition). *Should.*

---

## US-081 — Bắt đầu kiểm kê: kiểm tra dở dang, chụp tồn, khóa kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 · Vai trò: WHM · Must / **L** |
| Phụ thuộc | US-080 |
| Truy vết | C8.2 · F-20 · BR-04 · Mã lỗi cũ: `STOCKTAKING_ORDER_LOCATIONS_IN_PROGRESS`, `STOCKTAKING_ORDER_STUCK_TRANSACTION` |

**Phát biểu:** Là **Quản lý kho**, tôi muốn bắt đầu kiểm kê khi kho không còn chứng từ đang dở dang, để hệ thống chụp đúng số tồn sổ sách và khóa mọi biến động trong lúc đếm.

**Acceptance criteria**

1. **Kiểm tra chứng từ dở dang** — *Given* tại kho còn một trong các chứng từ sau, *When* bắt đầu, *Then* từ chối và liệt kê từng chứng từ (loại, mã, trạng thái, người phụ trách):
   - Phiếu nhập `LABELLING`.
   - Phiếu soạn `NEW/PICKED` có kho đi hoặc kho đến là kho này.
   - Phiếu xuất `IN_PROGRESS`. *Mới — hệ thống cũ không kiểm.*
2. **Vị trí đang kiểm ở lệnh khác** — từ chối và liệt kê.
3. **Snapshot** — Bắt đầu thành công thì với **mỗi kiện `ACTIVE` có remain > 0** tại các vị trí trong lệnh, hệ thống tạo một kết quả `N/A` ghi: serial, lô gốc, item, vị trí, **SL sổ sách** tại thời điểm bắt đầu.
4. **Khóa kho** — Lệnh → `IN_PROGRESS`. Từ thời điểm này, mọi thao tác thay đổi tồn tại kho bị chặn với thông báo "Kho K đang kiểm kê (Lệnh KK-…)":
   - Chuyển In tem và quét nhận (US-032, US-033).
   - Soạn và nhận (US-052, US-054).
   - Thực xuất (US-062).
   - Tách kiện (US-070).
   - Đổi vị trí (US-056).
   - Cập nhật QC **không** bị chặn (không đổi số lượng). *Assumption.*
5. **Thông báo** — Người kiểm và WHK của kho nhận thông báo "Bắt đầu kiểm kê".
6. **Nguyên tử** — Snapshot và khóa kho xảy ra trong cùng một transaction: không có giao dịch nào được ghi xen giữa hai bước.
7. **Bắt đầu sớm/muộn** — Được bắt đầu trước hoặc sau thời gian dự kiến, kèm cảnh báo. *Assumption.*

**NFR:** Snapshot 50.000 kiện < 30 giây.

---

## US-082 — Quét đếm kiện tại vị trí

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 · Vai trò: CNT (PDA) · Must / **L** |
| Phụ thuộc | US-081 |
| Truy vết | C8.3 · Mã lỗi cũ: `WAREHOUSE_SCAN_VALUE_IS_NOT_EXIST_IN_LOCATION`, `…_NOT_EXIST_IN_STOCKTAKING`, `STOCKTAKING_ORDER_LOT_IS_CHECKED`, `STOCKTAKING_ORDER_WRONG_CHECKED_USER`, `LOT_IS_NOT_CHECKED_BY_YOU`, `ORIGINAL_LOT_UNFINISHED_STOCKTAKING` |

**Phát biểu:** Là **Nhân viên kiểm kê**, tôi muốn quét vị trí, quét từng kiện và nhập số lượng thực tế, để ghi nhận chính xác hàng đang có trên kệ.

**Luồng (PDA):**
1. Chọn lệnh `IN_PROGRESS` và quét vị trí. Hệ thống hiển thị danh sách kiện sổ sách tại vị trí, với các trạng thái: chưa đếm / đã đếm / người khác đã đếm. **SL sổ sách được ẩn** để tránh đếm theo số có sẵn. *Assumption — đếm mù, cần xác nhận.*
2. Quét kiện và nhập SL thực tế (mặc định trống).
3. *Lưu*. Kết quả → `DRAFT`.
4. Kiện có trong sổ nhưng không tìm thấy: chọn từ danh sách, bấm *Không tìm thấy* (SL thực tế = 0).

**Acceptance criteria**

1. **Đếm thành công** — *Given* kiện S1 `N/A` tại V1, *When* CNT quét S1 tại V1 và nhập 48, *Then* kết quả → `DRAFT`, SL thực tế 48, người kiểm = CNT, kèm thời điểm.
2. **Kiện không thuộc vị trí** — Kiện có trong lệnh nhưng ở vị trí khác thì báo "Kiện S1 thuộc vị trí V2". Kiện không có trong lệnh thì xử lý theo US-083.
3. **Một kiện một người** — Kiện đã được người khác đếm thì báo "Kiện đã được kiểm bởi <tên>". Chỉ người đã đếm mới sửa hoặc bỏ đếm được.
4. **Bỏ đếm** — Người đã đếm bấm *Bỏ đếm* thì kết quả quay về `N/A`.
5. **SL thực tế** — bắt buộc, ≥ 0, tối đa 3 chữ số thập phân.
6. **Đủ kiện của lô gốc tại vị trí** — *Given* lô gốc L1 có 5 kiện tại V1, *When* gửi duyệt (US-084) mà còn kiện của L1 tại V1 ở `N/A`, *Then* báo "Lô gốc L1 tại V1 còn N kiện chưa kiểm".
7. **Người không được phân công** — CNT không có trong danh sách người kiểm của lệnh thì không mở được lệnh.
8. **Tiến độ** — WHM xem được tiến độ theo vị trí (đã đếm x / y kiện) và theo người kiểm, cập nhật theo thời gian thực.
9. **Lệnh không IN_PROGRESS** — không đếm được.

**NFR:** Quét < 1 giây; PDA giữ được danh sách đếm chưa lưu nếu mất mạng tạm thời — *Open* (câu hỏi #9 ở Functional Decomposition).

---

## US-083 — Ghi nhận kiện lạ khi kiểm kê

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 · Vai trò: CNT · Must / M |
| Phụ thuộc | US-082 |
| Truy vết | C8.4 · **Mới** — hệ thống cũ báo lỗi `…_NOT_EXIST_IN_STOCKTAKING` và không ghi nhận · Câu hỏi #2 ở Functional Decomposition |

**Phát biểu:** Là **Nhân viên kiểm kê**, tôi muốn ghi nhận kiện tôi thấy trên kệ nhưng không có trong sổ, để chênh lệch thừa cũng được phát hiện và xử lý.

**Phân loại kiện lạ khi quét:**

| Trường hợp | Ví dụ | Xử lý |
|---|---|---|
| L1 — Serial tồn tại, đang ở **vị trí khác trong cùng lệnh** | Nằm nhầm kệ | Ghi nhận "Sai vị trí". Khi duyệt: đổi vị trí kiện về vị trí thực tế; SL xử lý như kiện thường |
| L2 — Serial tồn tại, ở **kho khác** hoặc vòng đời `STOCK_OUT/DISPOSED` | Chuyển chưa ghi nhận, xuất nhầm | Ghi nhận "Phát sinh — có serial"; khi duyệt: xem AC 3 |
| L3 — **Không có serial** (mất tem / hàng không rõ nguồn) | — | Nhập item, lô gốc (nếu biết), SL; ghi nhận "Phát sinh — không serial" |

**Acceptance criteria**

1. *When* quét một serial không có ở vị trí đang kiểm, *Then* hệ thống xác định trường hợp L1/L2 và hỏi "Ghi nhận kiện lạ?". Đồng ý thì tạo kết quả loại *Phát sinh* (`DRAFT`) kèm SL thực tế.
2. **L1 khi duyệt** — kiện được chuyển sang vị trí thực tế (giao dịch `LOCATION_CHANGE`). Kết quả gốc của kiện ở vị trí sổ sách được đóng lại, không tính là thiếu.
3. **L2/L3 khi duyệt** (*Assumption* — chờ câu hỏi #2):
   - L2: kiện được chuyển về kho/vị trí thực tế, remain = SL thực tế, vòng đời → `ACTIVE`, ghi giao dịch `INVENTORY_ADJUSTMENT_INCREASE`.
   - L3: tạo kiện mới (serial tự sinh, QC = `PENDING`), ghi giao dịch tăng; in tem.
4. Kiện lạ bắt buộc chọn lý do (nhóm "Điều chỉnh kiểm kê").

---

## US-084 — Gửi duyệt, duyệt / từ chối kết quả và điều chỉnh tồn

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 · Vai trò: CNT (gửi), APR/WHM (duyệt) · Must / **L** |
| Phụ thuộc | US-082, US-083 |
| Truy vết | C8.5, C8.6 · F-19 · Mã lỗi cũ: `REJECT_COMMENT_IS_REQUIRED`, `STOCKTAKING_RESULT_INVALID_STATUS`, `STOCKTAKING_ORDER_STATUS_INVALID` · Giao dịch `GOODS_RECEIPT / INVENTORY_ADJUSTMENT_INCREASE`, `GOODS_ISSUE / INVENTORY_ADJUSTMENT_DECREASE` · Entity `StocktakingAdjustment` |

**Phát biểu:** Là **Người duyệt kiểm kê**, tôi muốn xem chênh lệch giữa sổ sách và thực tế rồi duyệt hoặc yêu cầu đếm lại, để tồn kho chỉ được điều chỉnh khi chênh lệch đã được xác nhận.

**Định nghĩa màn hình — Duyệt kết quả**

| Cột | Ghi chú |
|---|---|
| Vị trí, Item, Lô gốc, Serial | |
| SL sổ sách / SL thực tế / **Chênh lệch** | Chênh lệch = thực tế − sổ sách; tô xanh khi dương, đỏ khi âm |
| Loại | Thường / Không tìm thấy / Sai vị trí / Phát sinh |
| Người kiểm, Thời điểm | |
| Lý do | Bắt buộc khi chênh lệch ≠ 0 |

Có bộ lọc "Chỉ dòng có chênh lệch" và tổng hợp chênh lệch theo item.

**Acceptance criteria**

1. **Gửi duyệt** — CNT chọn các kết quả `DRAFT` của mình (hoặc cả vị trí) và gửi. Kết quả → `SUBMITTED`; người duyệt nhận thông báo. Áp dụng kiểm tra US-082 AC 6.
2. **Chênh lệch ≠ 0 thiếu lý do** — báo lỗi khi gửi.
3. **Duyệt** — *Given* lệnh `IN_PROGRESS` và kết quả `SUBMITTED`, *When* duyệt, *Then* với mỗi kiện có chênh lệch:
   - remain = SL thực tế; dòng tồn được cập nhật (bị xóa nếu = 0, vòng đời → `STOCK_OUT`).
   - Thừa: ghi giao dịch `GOODS_RECEIPT / INVENTORY_ADJUSTMENT_INCREASE`.
   - Thiếu: ghi giao dịch `GOODS_ISSUE / INVENTORY_ADJUSTMENT_DECREASE`.
   - Theo từng lô gốc tại kho: tạo một **phiếu điều chỉnh** ghi SL cũ, SL mới, người duyệt, thời điểm.
   - Kết quả → `COMPLETED`.

   Kết quả không chênh lệch → `COMPLETED`, không có giao dịch.
4. **Kiện đang giữ chỗ bị thiếu** — *Given* S1 reserve 30, SL thực tế 20, *When* duyệt, *Then* reserve giảm còn 20 và người phụ trách phiếu xuất liên quan nhận cảnh báo. *Mới — hệ thống cũ không xử lý, có thể dẫn tới reserve > remain.*
5. **Từ chối** — Bắt buộc ghi chú. Kết quả → `CANCELLED`; CNT nhận thông báo và đếm lại được (kết quả → `DRAFT`). *Mới: hệ thống cũ không có bước đếm lại.*
6. **Người duyệt ≠ người kiểm** — Không tự duyệt kết quả của mình.
7. **Lệnh không IN_PROGRESS** — không duyệt được.
8. **Duyệt hàng loạt** — Duyệt được nhiều kết quả cùng lúc. Toàn bộ thao tác là nguyên tử: lỗi một dòng thì không dòng nào được duyệt.
9. **Ngưỡng chênh lệch lớn** — Chênh lệch > X% (cấu hình) được đánh dấu "Cần xem xét". *Should.*

---

## US-085 — Hoàn tất / hủy lệnh kiểm kê, mở khóa kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E09 · Vai trò: WHM · Should / S |
| Phụ thuộc | US-084 |
| Truy vết | C8.7 · `STOCKTAKING_RESULT_ARE_BEING_SUBMIT` |

**Phát biểu:** Là **Quản lý kho**, tôi muốn kết thúc lệnh kiểm kê, để kho được mở khóa và hoạt động lại bình thường.

**Acceptance criteria**

1. **Còn kết quả chờ duyệt** — Còn kết quả `SUBMITTED` thì từ chối hoàn tất hoặc hủy, kèm thông báo "Còn N kết quả chờ duyệt".
2. **Kiện chưa đếm** — Còn kết quả `N/A` hoặc `DRAFT` thì hiển thị cảnh báo kèm số lượng. WHM chọn một trong hai:
   - (a) Quay lại tiếp tục đếm.
   - (b) Hoàn tất. Kết quả `N/A/DRAFT` → `CANCELLED`, **không điều chỉnh**.

   *Assumption — hệ thống cũ chỉ chặn `SUBMITTED`.*
3. **Hoàn tất** — lệnh → `COMPLETED`, kho được mở khóa ngay, WHK của kho nhận thông báo "Kết thúc kiểm kê".
4. **Hủy lệnh IN_PROGRESS** — Bắt buộc lý do. Kết quả đã `COMPLETED` (đã điều chỉnh) **giữ nguyên**; còn lại → `CANCELLED`; mở khóa kho.
5. **Báo cáo kiểm kê** — Lệnh hoàn tất có báo cáo tổng hợp:
   - Số vị trí, số kiện đã đếm.
   - Độ chính xác = số kiện khớp / tổng số kiện.
   - Tổng chênh lệch theo item (thừa/thiếu).
   - Danh sách kiện lạ.

   Xuất Excel. Đây là nguồn đo mục tiêu O1 (≥ 99,5%).
