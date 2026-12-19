# E06 — Điều chuyển kho

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `GoodsTransferRequestServiceImpl` (~1.600 dòng), `PickingItemServiceImpl`, `PickingItemDetailServiceImpl`. Độ tin cậy: **Confirmed** trừ khi ghi khác.
> MVP chỉ có loại **STOCK_TRANSFER**. Các loại WORK_ORDER, REQUEST_MORE_MATERIAL, RETURN_MATERIAL, RECEIPT_FROM_PRODUCTION_ORDER, SAMPLING/INSPECTION, MAINTENANCE thuộc R3.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-052, US-053 | D-05 (soạn một phần tự tách kiện con) **đã duyệt** — hết vướng. | Q-09 |
| US-055 | **Thất lạc → kho ảo:** phần nhận thiếu được **chuyển sang kho ảo loại *Thất lạc*** của chi nhánh kho đến (giao dịch chuyển kho, cùng giá trị). Tìm lại được thì WHK quét kiện và chuyển về vị trí thực tế. Kiện nằm ở kho Thất lạc quá **N ngày** (tham số, mặc định 30) thì WHM nhận cảnh báo và xử lý bằng phiếu **Hủy hàng** với lý do nhóm "Thất lạc". Kho Thất lạc không bao giờ được tính vào tồn khả dụng. | Q-10 |
| US-051…US-056 | Định nghĩa **K5 đổi thành: kiện không nằm ở vị trí đang kiểm kê** (thay cho "kho không đang kiểm kê"). Kiểm kê chỉ khóa các vị trí thuộc lệnh (D-11). | Q-16 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-050 | SL yêu cầu nhập theo **ĐVT bất kỳ** của item; lưu kèm SL quy về ĐVT cơ sở. | DC-03 |
| US-051, US-052 | Gợi ý và soạn chỉ được dùng **phần khả dụng sau khi trừ giữ chỗ item của đơn bán** (US-122 AC 2) và kiện đạt K1–K6. | DC-06, D-09 |
| US-052, US-054 | Giao dịch xuất ở kho đi và nhập ở kho đến mang **cùng giá trị theo giá BQ**; giá BQ không đổi. | DC-04 |
| US-055 | Phần thất lạc ghi giao dịch xuất với giá vốn BQ (nếu đưa vào kho ảo *Thất lạc* thì là chuyển kho, cùng giá trị — tùy Q-10). | DC-04 |
| US-056 | Không đổi vị trí kiện sang vị trí loại *Đóng gói – xuất hàng* bằng story này; việc đó chỉ xảy ra qua soạn theo đợt (US-131). | DC-06 |


## Vòng đời

```mermaid
stateDiagram-v2
    direction LR
    state "Yêu cầu chuyển kho" as R {
      [*] --> NEW
      NEW --> RELEASED: Phát hành
      NEW --> CANCELLED
      RELEASED --> IN_PROGRESS: Phiếu soạn đầu tiên được xác nhận
      RELEASED --> CANCELLED
      IN_PROGRESS --> COMPLETED: Không còn phiếu soạn PICKED, và hết số phải cấp hoặc đóng thủ công
    }
```

| Phiếu soạn | Chi tiết soạn (từng kiện) |
|---|---|
| `NEW → PICKED → COMPLETED`, `NEW/PICKED → CANCELLED` (chỉ khi chưa nhận kiện nào) | `DRAFT → PICKED → RECEIVED` / `REPORTED` (nhận thiếu) / `CANCELLED` |

## D-05 — Soạn một phần kiện thì tự tách kiện (đề xuất)

- **Hệ thống cũ:** kiện NVL soạn được một phần (`remain −= x; picking += x`). Khi nhận, **cả bản ghi kiện** chuyển sang kho đến, trong khi phần còn lại về mặt vật lý vẫn nằm ở kho đi. Đây là lỗ hổng: một serial nằm ở hai nơi.
- **Đề xuất:**
  - Khi xác nhận soạn một phần, hệ thống tự **tách** kiện: kiện con `serial_NNN` mang phần đã soạn, kiện cha giữ phần còn lại tại chỗ (dùng chung logic US-070).
  - In tem cho kiện con ngay tại bước soạn.
- **Kiện BTP/TP:** bắt buộc soạn **nguyên kiện**, giữ quy tắc cũ (`WAREHOUSE_LOT_NEED_TO_BE_PICKED_FULL`).

---

## US-050 — Lập và phát hành yêu cầu chuyển kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 Điều chuyển |
| Vai trò | WHM (lập, phát hành); người yêu cầu ở kho đến (lập) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-010, US-012, US-002 |
| Truy vết | C5.1 · F-09 · Mã lỗi cũ: `GOODS_TRANSFER_REQUEST_DETAIL_REQUIRED`, `…_REQUIRE_REQUEST_QUANTITY`, `…_REQUEST_QUANTITY_IS_NOT_NEGATIVE_NUMBER`, `…_STATUS_INVALID` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn lập yêu cầu chuyển một danh sách mặt hàng từ kho này sang kho khác và phát hành cho kho đi, để việc di chuyển hàng có chứng từ, có người chịu trách nhiệm và theo dõi được tiến độ.

**Định nghĩa màn hình — Đầu yêu cầu**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra | Sửa được |
|---|---|---|---|---|---|
| Mã | Chỉ đọc | — | Tự sinh | — | Không |
| Loại | Chỉ đọc (MVP) | — | Chuyển kho nội bộ | — | Không |
| Kho đi | Chọn | ✔ | — | Đang hoạt động | Khi `NEW` |
| Kho đến | Chọn | ✔ | — | ≠ Kho đi | Khi `NEW` |
| Ngày cần hàng | Ngày giờ | ✔ | — | ≥ hiện tại | Khi `NEW` |
| Diễn giải | Text ≤ 500 | | — | — | Khi `NEW` |

**Định nghĩa màn hình — Dòng yêu cầu**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Item | Chọn | ✔ | Không trùng trong yêu cầu |
| SL yêu cầu | Số > 0 | ✔ | — |
| Tồn khả dụng tại kho đi | Chỉ đọc | — | Chỉ để tham khảo; không chặn khi lập |
| Đã soạn / Đã nhận / Còn phải cấp | Chỉ đọc | — | Cập nhật ở US-052, US-054 |

**Acceptance criteria**

1. **Lưu** — *Given* đủ trường hợp lệ, *When* lưu, *Then* yêu cầu ở `NEW`; "còn phải cấp" = SL yêu cầu.
2. **Phát hành** — *When* phát hành, *Then* yêu cầu → `RELEASED`, không sửa được, và người có quyền tại kho đi nhận thông báo.
3. **Không có dòng** — báo "Yêu cầu phải có ít nhất một dòng".
4. **SL ≤ 0 hoặc trống** — báo lỗi tại dòng.
5. **Kho đi = kho đến** — báo lỗi.
6. **Cảnh báo tồn** — *Given* SL yêu cầu > tồn khả dụng tại kho đi, *Then* hiển thị cảnh báo màu vàng nhưng vẫn cho lưu và phát hành. *Assumption* — hệ thống cũ không kiểm tra tồn ở bước này.
7. **Hủy** — Yêu cầu `NEW/RELEASED` hủy được kèm lý do. Yêu cầu `IN_PROGRESS` chỉ hủy được khi không còn phiếu soạn `PICKED` chưa nhận. Khi hủy, mọi phiếu soạn `NEW` bị hủy theo.
8. **Đóng thủ công** — Yêu cầu `IN_PROGRESS` chưa cấp đủ nhưng không còn phiếu soạn mở thì WHM đóng được (→ `COMPLETED`, lý do "Hoàn tất thiếu"). *Mới.*
9. **Phân quyền** — Người lập phải có quyền với kho đi hoặc kho đến (US-002).

---

## US-051 — Gợi ý kiện theo FIFO / FEFO / LIFO khi soạn

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: WHK · Must / M |
| Phụ thuộc | US-050, US-041, US-012 |
| Truy vết | C5.2 · F-10 · BR-08 · Confirmed: `LotRepository` sắp xếp `CASE removal_strategy WHEN 'FIFO' THEN receipt_date WHEN 'FEFO' THEN expired_date …` |

**Phát biểu:** Là **Thủ kho**, tôi muốn hệ thống đề xuất kiện nào cần lấy, ở vị trí nào, theo đúng chiến lược xuất của mặt hàng, để tôi lấy hàng đúng thứ tự mà không phải tự tra cứu.

**Quy tắc sắp xếp:**

| Chiến lược | Sắp theo | Hòa thì sắp tiếp theo |
|---|---|---|
| FIFO | Ngày nhập tăng dần | Serial tăng dần |
| FEFO | HSD tăng dần | Ngày nhập tăng dần |
| LIFO | Ngày nhập giảm dần | Serial giảm dần |

Ngày nhập = ngày của phiếu nhập gốc. Kiện con sinh ra từ tách/gộp **kế thừa ngày nhập của kiện cha**.

**Acceptance criteria**

1. *Given* yêu cầu `RELEASED` cần 100 item X (FEFO), tại kho đi có các kiện khả dụng A (HSD 01/12, SL 60), B (HSD 15/11, SL 30), C (HSD 20/12, SL 50), *When* mở màn soạn, *Then* gợi ý theo thứ tự **B 30 → A 60 → C 10**, mỗi dòng có vị trí, SL gợi ý và HSD.
2. Gợi ý chỉ gồm kiện khả dụng (K1–K5 ở E05).
3. Tổng SL gợi ý = min(còn phải cấp, tổng khả dụng). Nếu khả dụng < còn phải cấp, hiển thị "Thiếu N".
4. Item BTP/TP: gợi ý theo nguyên kiện, không gợi ý một phần (D-05).
5. **Lệch gợi ý** — *Given* WHK quét một kiện khả dụng nhưng không nằm trong gợi ý, *Then* cho phép, kèm cảnh báo "Không theo thứ tự FEFO", và ghi nhận việc lệch gợi ý để báo cáo. *Assumption* — hệ thống cũ không cảnh báo.
6. Gợi ý được tính lại mỗi khi mở màn (không lưu cố định), vì tồn có thể đã thay đổi.

---

## US-052 — Quét kiện và xác nhận soạn hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: WHK (PDA) · Must / **L** |
| Phụ thuộc | US-051, US-070 (logic tách cho D-05) |
| Truy vết | C5.3 · F-10 · BR-02, BR-04, BR-09 · Mã lỗi cũ: `WAREHOUSE_LOT_IS_PICKED`, `WAREHOUSE_LOT_IS_NOT_ENOUGH_QUANTITY`, `WAREHOUSE_PICKING_ITEM_DETAIL_PICKING_QUANTITY_INVALID`, `STOCKTAKING_ORDER_IN_PROGRESS_FOR_PICKING_WAREHOUSE`, `GOODS_TRANSFER_REQUEST_REMAINING_QUANTITY_NOT_ENOUGH` |

**Phát biểu:** Là **Thủ kho**, tôi muốn quét các kiện cần lấy, nhập số lượng lấy và xác nhận, để hàng được trừ khỏi kho đi và chuyển sang trạng thái đang vận chuyển.

**Luồng (PDA):**
1. Chọn yêu cầu `RELEASED/IN_PROGRESS`. Hệ thống hiển thị dòng item + gợi ý (US-051).
2. Quét kiện. SL mặc định = min(khả dụng của kiện, còn phải cấp của item); sửa được với NVL.
3. Lưu phiếu soạn (`NEW`, chi tiết `DRAFT`). Có thể dừng giữa chừng và quay lại sau.
4. *Xác nhận soạn*. Phiếu → `PICKED`.

**Acceptance criteria**

1. **Xác nhận thành công** — *Given* phiếu `NEW` có kiện S1 (NVL, remain 50) soạn **50**, *When* xác nhận, *Then*:
   - S1: remain = 0, picking = 50; S1 ở trạng thái điều chuyển *Đang vận chuyển*.
   - Dòng tồn tại kho đi giảm 50.
   - "Còn phải cấp" của item giảm 50.
   - Chi tiết → `PICKED`, phiếu → `PICKED`.
   - Yêu cầu `RELEASED` → `IN_PROGRESS`.
   - Ghi giao dịch `GOODS_TRANSFER / STOCK_TRANSFER_PICKING` (xuất 50 tại kho đi).
   - Kho đến nhận thông báo.
2. **Soạn một phần (D-05)** — *Given* S1 remain 50, soạn 20, *When* xác nhận, *Then* hệ thống tách S1 thành S1_001 (20, nằm trên phiếu soạn) và S1 giữ 30 tại chỗ. Giao dịch tách và giao dịch soạn được ghi trong cùng một transaction. Tem S1_001 được in.
3. **BTP/TP phải nguyên kiện** — *Given* kiện TP remain 10, *When* soạn 6, *Then* báo "Kiện thành phẩm phải soạn nguyên kiện".
4. **Vượt số phải cấp** — *Given* còn phải cấp 40, *When* tổng soạn của item = 41, *Then* báo "Vượt số còn phải cấp (40)". **Ngoại lệ:** item có "Cho phép xuất dư = Có" thì cho phép; "còn phải cấp" về 0, không âm (BR-09).
5. **Vượt khả dụng kiện** — SL soạn > `remain − reserve` của kiện thì báo lỗi.
6. **SL ≤ 0** — báo lỗi.
7. **Kiện đã nằm trên phiếu soạn khác chưa xác nhận** — báo "Kiện S1 đang ở phiếu soạn PS-…".
8. **Kiện không thuộc kho đi** — báo "Kiện S1 không thuộc kho đi K1".
9. **Kiện không khả dụng** — theo US-041.
10. **Kho đi đang kiểm kê** — từ chối xác nhận (BR-04).
11. **Item không có trong yêu cầu** — báo "Item X không có trong yêu cầu".
12. **Đồng thời** — Hai WHK cùng xác nhận soạn trùng một kiện thì người sau nhận lỗi, không có tồn âm (D-04).
13. Một yêu cầu có thể có nhiều phiếu soạn (soạn nhiều đợt).

**NFR:** Quét < 1 giây; xác nhận 100 kiện < 3 giây.

---

## US-053 — Hủy phiếu soạn chưa nhận

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: WHK, WHM · Should / S |
| Phụ thuộc | US-052 |
| Truy vết | C5.3 · Giao dịch `STOCK_TRANSFER_REVERT` · `WAREHOUSE_PICKING_ITEM_DETAIL_IS_RECEIVED` |

**Phát biểu:** Là **Thủ kho**, tôi muốn hủy phiếu soạn chưa được nhận, để trả hàng về đúng chỗ cũ khi soạn nhầm hoặc kế hoạch thay đổi.

**Acceptance criteria**

1. *Given* phiếu `NEW`, *When* hủy, *Then* phiếu → `CANCELLED`, chi tiết → `CANCELLED`, không có giao dịch kho (vì chưa trừ tồn).
2. *Given* phiếu `PICKED` chưa có kiện nào `RECEIVED/REPORTED`, *When* hủy kèm lý do, *Then*:
   - Mỗi kiện: remain + x, picking − x, tồn tại kho đi được khôi phục ở **vị trí cũ**.
   - "Còn phải cấp" của yêu cầu + x.
   - Ghi giao dịch `STOCK_TRANSFER_REVERT`.
3. *Given* phiếu có ít nhất một kiện đã nhận, *Then* từ chối với thông báo "Phiếu đã có kiện được nhận".
4. **Kiện con đã tách theo D-05** — Khi hủy, kiện con được **gộp trả lại** kiện cha nếu kiện cha còn tồn tại ở trạng thái `ACTIVE`. Nếu không, kiện con giữ nguyên và quay về vị trí cũ. *Assumption.*
5. Nếu yêu cầu không còn phiếu soạn nào `PICKED/COMPLETED`, yêu cầu quay về `RELEASED`. *Inferred.*

---

## US-054 — Quét nhận hàng tại kho đến

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: WHK kho đến (PDA) · Must / **L** |
| Phụ thuộc | US-052 |
| Truy vết | C5.4 · F-11 · Mã lỗi cũ: `STOCKTAKING_ORDER_IN_PROGRESS_FOR_RECEIVING_WAREHOUSE`, `WAREHOUSE_RECEIVING_ITEM_AT_LEAST_ONE_LOT`, `…_ACTUAL_RECEIVED_QUANTITY_INVALID`, `…_REQUIRED_ACTUAL_RECEIVED_QUANTITY` · Giao dịch `STOCK_TRANSFER_RECEIVING` |

**Phát biểu:** Là **Thủ kho kho đến**, tôi muốn quét vị trí và các kiện vừa được chuyển tới, nhập số lượng thực nhận, để hàng được ghi tăng vào kho của tôi.

**Luồng (PDA):**
1. Quét vị trí (thuộc kho đến).
2. Quét kiện. Hệ thống hiển thị phiếu soạn, item, SL đã soạn. SL thực nhận mặc định = SL đã soạn.
3. Sửa SL thực nhận nếu nhận thiếu.
4. Xác nhận.

**Acceptance criteria**

1. **Nhận đủ** — *Given* kiện S1_001 `PICKED` 20, *When* nhận đủ 20 tại vị trí V của kho đến, *Then*:
   - S1_001: kho = kho đến, vị trí = V, remain = 20, picking = 0, trạng thái điều chuyển trở lại bình thường.
   - Có dòng tồn tại kho đến.
   - Chi tiết → `RECEIVED`.
   - Ghi giao dịch `STOCK_TRANSFER_RECEIVING` (nhập 20 tại kho đến).
2. **Hoàn tất phiếu** — Mọi chi tiết đã `RECEIVED/REPORTED` thì phiếu soạn → `COMPLETED`.
3. **Hoàn tất yêu cầu** — Không còn phiếu soạn `PICKED` và "còn phải cấp" = 0 ở mọi dòng thì yêu cầu → `COMPLETED`. *Khác hệ thống cũ: cũ chỉ xét "không còn phiếu PICKED".*
4. **Nhận thiếu** — xem US-055.
5. **SL thực nhận > SL đã soạn** — báo lỗi "Không được nhận nhiều hơn số đã soạn".
6. **SL thực nhận trống** — báo lỗi bắt buộc.
7. **Danh sách trống** — xác nhận khi chưa quét kiện nào thì báo "Phải nhận ít nhất một kiện".
8. **Kiện chưa soạn / đã nhận** — báo lỗi theo trạng thái thực tế.
9. **Vị trí không thuộc kho đến** — báo lỗi.
10. **Kho đến đang kiểm kê** — từ chối (BR-04).
11. **Phân quyền** — Người nhận phải có quyền với kho đến (US-002).
12. **Trạng thái QC giữ nguyên** khi chuyển trong MVP. Re-IQC liên xưởng ở R3.

---

## US-055 — Ghi nhận và cảnh báo khi nhận thiếu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: hệ thống, WHM · Must / M |
| Phụ thuộc | US-054, US-010 (kho Thất lạc), US-014 |
| Truy vết | C5.5 · BR-10 · R-06 · Giao dịch cũ `GOODS_ISSUE / LOST_PACKAGES` · Câu hỏi #6 ở Functional Decomposition |

**Phát biểu:** Là **Quản lý kho**, tôi muốn mọi trường hợp nhận ít hơn số đã soạn đều được ghi nhận và báo cho tôi ngay, để điều tra thất thoát kịp thời.

**Acceptance criteria**

1. *Given* kiện soạn 20, *When* kho đến nhận 18, *Then*:
   - Bắt buộc chọn lý do (nhóm "Thất lạc").
   - Kiện vào kho đến với remain = 18.
   - Chi tiết → `REPORTED`.
   - Phần chênh 2 xử lý theo cấu hình dưới đây.
   - WHM của cả hai kho nhận cảnh báo (in-app + email): mã yêu cầu, kiện, SL soạn, SL nhận, người soạn, người nhận.
2. **Cấu hình xử lý chênh lệch** (*Assumption* — chờ câu hỏi #6):
   - (a) *Mặc định:* ghi xuất `LOST_PACKAGES` 2 khỏi tồn.
   - (b) Tạo kiện mới 2 đơn vị ở **kho Thất lạc** để theo dõi và tìm lại sau.
3. **Nhận 0 (mất cả kiện)** — Cho phép nhận SL 0 kèm lý do. Kiện → vòng đời `STOCK_OUT` (phương án a) hoặc chuyển nguyên kiện vào kho Thất lạc (phương án b).
4. **Tìm lại hàng (phương án b)** — Kiện trong kho Thất lạc được chuyển về kho thật bằng một yêu cầu chuyển kho thông thường.
5. Báo cáo "Hàng thất lạc" theo kỳ, kho, người soạn, người nhận, lý do; xuất Excel.
6. "Còn phải cấp" của yêu cầu **không** được hoàn lại phần thất lạc. Nếu cần cấp thêm thì WHM lập yêu cầu mới. *Assumption.*

---

## US-056 — Đổi vị trí kiện trong cùng kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E06 · Vai trò: WHK (PDA) · Should / S |
| Phụ thuộc | US-033, US-011 |
| Truy vết | C5.6 · Thay cho module `ChangeLocation` (hệ thống cũ chỉ có CRUD, không có logic) |

**Phát biểu:** Là **Thủ kho**, tôi muốn quét kiện rồi quét vị trí mới để chuyển kiện sang kệ khác trong cùng kho, mà không phải lập yêu cầu chuyển kho.

**Acceptance criteria**

1. *Given* kiện S1 `ACTIVE` ở vị trí V1 kho K, *When* quét S1 rồi quét vị trí V2 (thuộc K) và xác nhận, *Then* S1 chuyển sang V2, tồn theo vị trí được cập nhật, tồn tổng của kho không đổi. Ghi giao dịch `GOODS_TRANSFER / LOCATION_CHANGE` với một dòng xuất tại V1 và một dòng nhập tại V2.
2. Quét được nhiều kiện rồi chuyển chung sang một vị trí đích.
3. V2 thuộc kho khác thì báo "Dùng yêu cầu chuyển kho để chuyển sang kho khác".
4. V2 = V1 thì báo "Kiện đã ở vị trí này".
5. Chuyển được cả kiện **không khả dụng** (`PENDING/FAILED`/hết hạn), vì đây chỉ là di chuyển vật lý trong kho. Không chuyển được kiện đang soạn (picking > 0).
6. Kho đang kiểm kê thì từ chối (BR-04).
