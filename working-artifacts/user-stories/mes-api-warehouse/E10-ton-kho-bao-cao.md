# E10 — Tồn kho & báo cáo

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: `OnHandBalanceServiceImpl`, `TransactionHistory`, `InOutHistoryServiceImpl`, `CalculateInOutHistoryExecutor`. Độ tin cậy: **Confirmed** trừ khi ghi khác.

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-090 | Cột *Tồn an toàn* và trạng thái so với tồn an toàn tính theo **item × kho** (US-012). | Q-17 |
| US-090, US-091, US-092 | Item theo dõi hai ĐVT (US-017) hiển thị thêm cột SL theo ĐVT thứ hai ở tồn, lịch sử giao dịch và NXT. | Q-32 |
| US-093 | File xuất được lưu **30 ngày** rồi tự xóa; người dùng tải lại thì phải xuất mới. | Q-20 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| Sổ giao dịch | Thêm trường: **Chi nhánh**, SL luôn theo **ĐVT cơ sở** (kèm ĐVT và SL của chứng từ gốc), **Đơn giá vốn, Giá trị, SL tồn / Giá trị tồn / Giá BQ sau giao dịch** (E16). Hành động mới: `SALES_ISSUE`, `SALES_ISSUE_REVERT`, `SALES_RETURN`, `COST_ADJUSTMENT` (chỉ giá trị, SL = 0). Soạn theo đợt dùng `LOCATION_CHANGE`. | DC-03, DC-04, DC-06 |
| Quy tắc NXT | `COST_ADJUSTMENT`: SL = 0, giá trị tính vào cột **Nhập — giá trị**. `SALES_ISSUE_REVERT`, `SALES_RETURN`: tính vào Nhập. `LOCATION_CHANGE` sang vị trí đóng gói: không tính. | DC-04 |
| US-090 | **Công thức khả dụng mới** ở US-122. Thêm cột *Giữ cho đơn bán*, *Đang ở khu đóng gói*. Hiển thị theo ĐVT quy đổi (US-016 AC 7). Cột giá BQ, giá trị cho người có quyền. | DC-03, DC-04, D-09 |
| US-091 | Thêm cột đơn giá vốn, giá trị (ẩn nếu không có quyền). | DC-04 |
| US-092 | Phần giá trị: xem **US-152**. **Q-19 đã có hướng:** khóa sổ kỳ ở **US-153**; AC 8 áp dụng theo R-11. | DC-04 |
| US-093 | File xuất tuân thủ ẩn cột giá vốn theo quyền (US-005 AC 9). | US-005 |


## Sổ giao dịch (dùng chung cho E10)

Mọi story trước đều ghi vào **sổ giao dịch**. Đây là nguồn dữ liệu duy nhất cho US-091 và US-092.

| Trường | Ý nghĩa |
|---|---|
| Thời điểm giao dịch | Thời điểm nghiệp vụ |
| Loại giao dịch | `GOODS_RECEIPT`, `GOODS_ISSUE`, `GOODS_TRANSFER`, `INVENTORY_ADJUSTMENT` |
| Hành động | `PURCHASE_ORDER`, `OPENING_BALANCE`, `RETURN`, `STOCK_TRANSFER_PICKING/RECEIVING/REVERT`, `LOCATION_CHANGE`, `GENERIC`, `RETURN_TO_SUPPLIER`, `DISPOSAL`, `CANCEL_LOT`, `LOST_PACKAGES`, `LOT_SEPARATION`, `INVENTORY_ADJUSTMENT_INCREASE/DECREASE` |
| Nhập / Xuất | Hướng ảnh hưởng tồn |
| Số lượng, ĐVT | Luôn dương |
| Chứng từ | Loại + mã chứng từ gốc |
| Item, Lô gốc, Kiện | |
| Xưởng / Kho / Vị trí | Nơi phát sinh |
| Người thực hiện | |

Quy tắc **R-07**: sổ giao dịch chỉ được thêm, không sửa, không xóa. Muốn đảo một giao dịch thì phải ghi một giao dịch ngược.

**Quy tắc tính Nhập–Xuất–Tồn** (để tồn kho không đổi bị đếm thành nhập/xuất):

| Hành động | Tính vào Nhập/Xuất của báo cáo NXT theo kho? |
|---|---|
| `LOCATION_CHANGE` (cùng kho) | **Không** |
| `LOT_SEPARATION`, gộp kiện (cùng kho) | **Không** |
| `STOCK_TRANSFER_*` | **Có**: xuất ở kho đi, nhập ở kho đến |
| Còn lại | Có |

*Assumption* — cần đối chiếu với cách hệ thống cũ đang lọc giao dịch trong `InOutHistoryServiceImpl`.

---

## US-090 — Tra cứu tồn kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E10 Tồn kho & báo cáo |
| Vai trò | WHM, WHK, PUR, ACC |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-033 |
| Truy vết | C9.1 · F-21 · `/on-hand-balance/paging`, `/item-on-hand-available/warehouse/{id}` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn tra cứu tồn theo nhiều góc nhìn (kho, vị trí, item, lô gốc, kiện), có phân biệt tồn thực tế và tồn khả dụng, để trả lời ngay câu hỏi "còn bao nhiêu, ở đâu, dùng được bao nhiêu".

**Định nghĩa màn hình**

Có 3 chế độ xem, chuyển bằng tab:

| Chế độ | Cột |
|---|---|
| **Theo item** | Item, ĐVT, Kho, Tồn thực tế, Đang giữ chỗ, Chờ/không đạt QC, Hết hạn, **Khả dụng**, Tồn an toàn, Trạng thái so với tồn an toàn |
| **Theo lô gốc** | Item, Lô gốc, NCC, HSD, Số ngày còn hạn, Kho, Số kiện, Tồn, QC |
| **Theo kiện** | Serial, Item, Lô gốc, Kho, Vị trí, Remain, Reserve, Đang vận chuyển, QC, HSD, Ngày nhập, Lý do không khả dụng (US-041 AC 9) |

**Bộ lọc:** kho, vị trí, item (nhiều), loại item, lô gốc, NCC, trạng thái QC, khoảng HSD, khoảng ngày nhập, "Dưới tồn an toàn", "Từ tồn an toàn trở lên", "Chỉ khả dụng", "Sắp hết hạn trong N ngày".

**Acceptance criteria**

1. **Công thức** — Ở chế độ *Theo item*:
   - Tồn thực tế = Σ remain của các kiện `ACTIVE`.
   - Khả dụng = Σ (remain − reserve) của các kiện thỏa K1–K5.
   - Tồn thực tế = Khả dụng + Đang giữ chỗ + Chờ/không đạt QC + Hết hạn. Các cột này **không trùng nhau**; kiện thuộc nhiều nhóm được tính theo thứ tự ưu tiên Hết hạn → QC → Giữ chỗ.
2. **Hàng đang vận chuyển** (đã soạn, chưa nhận) **không** tính vào tồn của kho đi hay kho đến. Hiển thị ở cột riêng "Đang vận chuyển đến". *Inferred — hệ thống cũ trừ khỏi kho đi khi soạn.*
3. **Lọc tồn an toàn** — "Dưới tồn an toàn" trả về item có Khả dụng < Tồn an toàn (tồn an toàn > 0).
4. **Drill-down** — Từ dòng item bấm vào lô gốc, từ lô gốc bấm vào kiện, từ kiện bấm vào lịch sử giao dịch (US-091).
5. **Phân quyền** — Theo kho được gán (US-002).
6. **Tính đúng tức thời** — Số liệu phản ánh mọi giao dịch đã xác nhận, không có độ trễ.
7. **Xuất Excel** — Theo bộ lọc hiện tại (US-093).

**NFR:** 100.000 kiện, lọc và hiển thị trang đầu < 2 giây.

---

## US-091 — Tra cứu lịch sử giao dịch

| Thuộc tính | Giá trị |
|---|---|
| Epic | E10 · Vai trò: WHM, QA, ACC · Must / M |
| Phụ thuộc | US-033 |
| Truy vết | C9.2 · F-23 · BR-06 · R-07 · `TransactionHistoryController` |

**Phát biểu:** Là **Quản lý kho**, tôi muốn tra cứu mọi biến động tồn theo kiện, item, kho, chứng từ hoặc loại giao dịch, để giải trình bất kỳ con số tồn nào.

**Acceptance criteria**

1. Danh sách hiển thị các trường của sổ giao dịch (bảng đầu file). Mặc định mới nhất trước.
2. Lọc theo khoảng thời gian (**bắt buộc**, tối đa 12 tháng mỗi lần tra cứu), kho, vị trí, item, lô gốc, serial, loại giao dịch, hành động, mã chứng từ, người thực hiện.
3. Bấm vào mã chứng từ thì mở chứng từ gốc.
4. **Lịch sử theo kiện** — Từ một kiện, hiển thị dòng thời gian từ lúc nhập đến hiện tại, với cột *Tồn sau giao dịch* (số dư lũy kế). Số dư cuối phải bằng remain hiện tại.
5. **Nhất quán** — Với mọi kho và item: Σ nhập − Σ xuất (toàn bộ sổ) = Tồn thực tế hiện tại (US-090). Đây là kiểm thử bắt buộc trong DoD của epic.
6. Không có thao tác sửa hay xóa trên màn hình hoặc API.

---

## US-092 — Báo cáo Nhập – Xuất – Tồn theo kỳ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E10 · Vai trò: ACC, WHM · Must / **L** |
| Phụ thuộc | US-091 |
| Truy vết | C9.3, C9.4 · F-22 · O5 · `InOutHistoryServiceImpl` · Mã lỗi cũ `WAREHOUSE_DATE_RANGE_IS_REQUIRED` · Job: 23:59:59 ngày 1 hằng tháng |

**Phát biểu:** Là **Kế toán**, tôi muốn báo cáo tồn đầu kỳ, nhập, xuất, tồn cuối kỳ theo item × kho cho một khoảng thời gian bất kỳ, để đối soát với sổ kế toán.

**Cơ chế (giữ theo hệ thống cũ):**
- **Chốt sổ tháng** — Job chạy đầu mỗi tháng, lưu cho mỗi item × kho của tháng trước: đầu kỳ, nhập, xuất, cuối kỳ. Đầu kỳ tháng này = cuối kỳ tháng trước.
- **Khoảng ngày bất kỳ** — Lấy mốc chốt gần nhất trước ngày bắt đầu, cộng/trừ giao dịch từ mốc đó đến ngày bắt đầu để ra đầu kỳ, rồi cộng dồn giao dịch trong khoảng để ra nhập và xuất.
- **Lần chạy đầu tiên** — Đầu kỳ = tồn hiện tại + xuất − nhập trong tháng (hệ thống cũ có `calculateInOutHistoryForThisMonthByCurrentOnHand`).

**Định nghĩa màn hình**

| Thành phần | Mô tả |
|---|---|
| Bộ lọc | Từ ngày – Đến ngày (bắt buộc), Kho (nhiều), Item (nhiều), Loại item |
| Cột | Item, Tên, ĐVT, Kho, **Tồn đầu kỳ**, **Nhập**, **Xuất**, **Tồn cuối kỳ** |
| Mở rộng (tùy chọn) | Tách Nhập/Xuất theo hành động (mua hàng, chuyển đến, điều chỉnh tăng… / xuất, chuyển đi, điều chỉnh giảm, thất lạc…) |
| Tổng | Dòng tổng theo kho |

**Acceptance criteria**

1. **Công thức** — Với mọi dòng: Cuối kỳ = Đầu kỳ + Nhập − Xuất.
2. **Liên tục** — Cuối kỳ của khoảng [A, B] = Đầu kỳ của khoảng [B+1, C].
3. **Khớp tồn** — Báo cáo đến hôm nay có Cuối kỳ = Tồn thực tế hiện tại (US-090) cho mọi item × kho.
4. **Không chọn ngày** — báo "Phải chọn khoảng thời gian".
5. **Quy tắc tính** — Giao dịch nội kho (đổi vị trí, tách/gộp) không được tính vào Nhập/Xuất (bảng đầu file).
6. **Chốt sổ tự động** — Job chạy lúc 00:05 ngày 1 hằng tháng *(hệ thống cũ: 23:59:59 ngày 1 — đề xuất chạy đầu ngày để tránh lệch số liệu của chính ngày 1)*. Job **chạy lại được (idempotent)**: chạy lần 2 cho cùng tháng ghi đè, không nhân đôi.
7. **Giao dịch lùi ngày** — Phát sinh giao dịch có thời điểm thuộc tháng đã chốt thì hệ thống tự tính lại số chốt của tháng đó và các tháng sau. *Assumption* — hiện chưa có giao dịch lùi ngày, ngoại trừ ngày nhập ở US-030 (cho phép chọn ngày quá khứ).
8. **Kỳ khóa sổ** — ACC khóa được một tháng. Sau khi khóa, không cho phát sinh giao dịch có ngày thuộc tháng đó. *Should — mới.*
9. Xuất Excel đúng như màn hình.

**NFR:** Báo cáo 1 tháng × 5.000 item × 20 kho < 10 giây.

---

## US-093 — Xuất Excel

| Thuộc tính | Giá trị |
|---|---|
| Epic | E10 · Vai trò: mọi vai trò có quyền xem · Should / S |
| Phụ thuộc | US-090, US-091, US-092 |
| Truy vết | C9.8 · Hệ thống cũ có export ở on-hand, lịch sử giao dịch, NXT, truy xuất |

**Phát biểu:** Là **người dùng**, tôi muốn xuất mọi danh sách tra cứu và báo cáo ra Excel đúng theo bộ lọc đang chọn, để phân tích tiếp hoặc gửi cho bộ phận khác.

**Acceptance criteria**

1. Áp dụng cho: tồn kho (3 chế độ xem), lịch sử giao dịch, NXT, danh sách mọi loại chứng từ, báo cáo kiểm kê, hàng thất lạc.
2. File gồm toàn bộ bản ghi thỏa bộ lọc (không chỉ trang đang xem), cột và thứ tự cột giống màn hình, có dòng tiêu đề ghi bộ lọc, người xuất và thời điểm xuất.
3. Số giữ kiểu số (không phải chuỗi), ngày giữ kiểu ngày.
4. ≤ 10.000 dòng: tải về ngay. > 10.000 dòng: chạy nền, báo khi xong, giữ file 7 ngày. Giới hạn tối đa 500.000 dòng. *Assumption.*
5. Mỗi lần xuất ghi audit (CA-02).
6. Dữ liệu xuất tuân theo phân quyền kho (US-002).
