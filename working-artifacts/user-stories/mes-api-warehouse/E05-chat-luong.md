# E05 — Kiểm soát chất lượng lô

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ: trạng thái QC do phân hệ Quality cập nhật qua Kafka (`lot.result`, `lot.status.in-process`, `quality-assignment-arno`). Có hơn 40 giá trị IQC/PQC/FQC/pooled/individual trộn trong `LotStatusEnum`.
> WMS mới (A-01): **QA cập nhật thủ công** trên mô hình 2 trục **D-01**. Tích hợp QMS để sang R3 (C11.3).

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| Chung | D-01 **đã duyệt**. Định nghĩa **K5 đổi thành: kiện không nằm ở vị trí đang kiểm kê** (thay cho "kho không đang kiểm kê"). Kiểm kê chỉ khóa các vị trí thuộc lệnh (D-11). | Q-02, Q-16 |
| US-041 | Kiện `FAILED` / hết hạn **chỉ** được xuất bằng phiếu **Trả NCC** và **Hủy hàng** — đã xác nhận, bỏ nhãn *Assumption*. | Q-12 |
| US-041 (mới AC) | **Tái kiểm theo ngày:** job hằng ngày chuyển mọi kiện có *ngày tái kiểm* ≤ hôm nay và đang `PASSED` sang **`PENDING`**; kiện bị chặn khỏi soạn/xuất/giữ hàng cho tới khi QA cập nhật lại (US-040). QA nhận thông báo EV-26. Chức năng C4.3 chuyển từ R2 lên R1. | FD §9 câu 5 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| Kiện khả dụng | Thêm **K6 — kiện nằm ở vị trí loại *Lưu trữ*** (kiện ở vị trí *Nhận hàng* hoặc *Đóng gói – xuất hàng* không được gợi ý/soạn/giữ cho chứng từ mới). Ngoài K1–K6 ở mức kiện, **tồn khả dụng ở mức item × kho** còn trừ giữ chỗ item của đơn bán (công thức US-122). | DC-06, D-09, US-010 AC 9 |
| US-040 | Chuyển QC sang `PASSED` làm tăng khả dụng → kích hoạt giữ thêm hàng cho đơn chờ (US-122 AC 3). Chuyển sang `FAILED` làm giảm khả dụng → có thể giảm giữ chỗ của đơn bán (US-122 AC 8); EV-04 gửi thêm cho NV bán có đơn bị ảnh hưởng. | DC-06 |
| US-041 | Chặn áp dụng thêm cho soạn theo đợt (US-131) và đóng gói (US-132). | DC-06 |


## Trục trạng thái QC (D-01)

```mermaid
stateDiagram-v2
    [*] --> PENDING: Nhập kho, item yêu cầu QC
    [*] --> EXEMPTED: Nhập kho, item không yêu cầu QC
    PENDING --> PASSED: QA đạt
    PENDING --> FAILED: QA không đạt
    PASSED --> FAILED: Phát hiện lỗi sau (lý do)
    FAILED --> PASSED: Xem xét lại (lý do, quyền riêng)
    PASSED --> PENDING: Tái kiểm (R2 — C4.3)
```

## Định nghĩa "kiện khả dụng" (dùng cho E06, E07, E08)

Một kiện được coi là **khả dụng** cho soạn và xuất thông thường khi **thỏa mãn đồng thời**:

| # | Điều kiện | Nguồn |
|---|---|---|
| K1 | Vòng đời = `ACTIVE` | D-01 |
| K2 | QC ∈ {`PASSED`, `EXEMPTED`} | BR-07 |
| K3 | Chưa hết hạn: HSD ≥ hôm nay, hoặc item không quản lý HSD | BR-07, mới — hệ thống cũ chỉ cảnh báo, không chặn |
| K4 | Số lượng khả dụng = `remain − reserve` > 0 | BR-02 · Confirmed (`LotRepository`) |
| K5 | Kho chứa kiện không đang kiểm kê | BR-04 |

---

## US-040 — Cập nhật kết quả QC

| Thuộc tính | Giá trị |
|---|---|
| Epic | E05 Chất lượng |
| Vai trò | QA |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-033 · **Q-02 (D-01)** |
| Truy vết | C4.1 · F-31 · BR-07 · Hệ thống cũ: `LotServiceImpl.updateLotResult`, `updateLotStatus` |
| Trạng thái | Draft |

**Phát biểu:** Là **Nhân viên chất lượng**, tôi muốn ghi nhận kết quả kiểm tra cho một lô gốc hoặc từng kiện, để chỉ hàng đạt chất lượng mới được đưa vào sử dụng.

**Giả định:**
- Kết quả thường áp dụng cho **cả lô gốc trong một kho**.
- Có thể ghi đè cho từng kiện (ví dụ một kiện bị ướt).
- Số phiếu kiểm nghiệm (AR No) là trường văn bản tùy chọn — hệ thống cũ có `qualityAssignmentArNo`.

**Luồng:**
1. QA mở *Chờ kiểm tra*: danh sách lô gốc có kiện `PENDING`, nhóm theo item + lô gốc + kho, có số kiện và tổng SL.
2. Chọn lô gốc (hoặc từng kiện) và nhập kết quả, số phiếu kiểm nghiệm, ghi chú, lý do (bắt buộc nếu FAILED).
3. Xác nhận. Hệ thống cập nhật trạng thái QC và thông báo cho WHM.

**Định nghĩa màn hình — Danh sách chờ kiểm tra**

| Cột | Ghi chú |
|---|---|
| Item, Số lô gốc, NCC, Kho | |
| Số kiện / Tổng SL | Chỉ đếm kiện `ACTIVE` |
| Ngày nhập, HSD | |
| Số ngày chờ | = hôm nay − ngày nhập; tô màu khi > N ngày (cấu hình) |

**Định nghĩa màn hình — Form kết quả**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Phạm vi | Cả lô gốc / Kiện đã chọn | ✔ | — |
| Kết quả | Đạt / Không đạt | ✔ | — |
| Số phiếu kiểm nghiệm | Text ≤ 50 | | — |
| Ngày kiểm | Ngày | ✔ | ≤ hôm nay |
| Lý do | Chọn (nhóm "Không đạt QC") | ✔ khi Không đạt | — |
| Ghi chú | Text ≤ 500 | ✔ khi lý do "Khác" | — |

**Acceptance criteria**

1. **Đạt cả lô gốc** — *Given* lô gốc L1 tại kho K có 5 kiện `PENDING`, *When* QA ghi "Đạt", *Then* cả 5 kiện → `PASSED` và trở thành khả dụng (nếu K1, K3–K5 thỏa).
2. **Không đạt** — *When* ghi "Không đạt" mà không chọn lý do, *Then* báo lỗi bắt buộc. Khi có lý do, *Then* kiện → `FAILED`, WHM nhận thông báo "Lô L1 không đạt QC".
3. **Phạm vi lô gốc** — Kết quả cả lô chỉ áp cho kiện `PENDING`. Kiện đã có kết quả khác giữ nguyên, kèm cảnh báo "N kiện đã có kết quả, không thay đổi".
4. **Ghi đè từng kiện** — *Given* kiện S1 đang `PASSED`, *When* QA đổi sang `FAILED` kèm lý do, *Then* chỉ S1 đổi trạng thái.
5. **FAILED → PASSED** — Chỉ người có quyền "Xem xét lại kết quả QC" làm được, bắt buộc lý do.
6. **Kiện đang giữ chỗ / đang soạn** — *Given* kiện chuyển sang `FAILED` khi đang được giữ chỗ trên phiếu xuất hoặc nằm trong phiếu soạn chưa nhận, *Then* hệ thống vẫn cập nhật và gửi cảnh báo cho người phụ trách các chứng từ đó. Việc trả giữ chỗ do người dùng quyết định, hệ thống không tự hủy. *Assumption.*
7. **Kiện không ở vòng đời ACTIVE** — Không cập nhật QC cho kiện `CANCELLED/VOID/DISPOSED`.
8. **Lịch sử** — Mỗi thay đổi QC ghi audit (CA-02). Tab "Lịch sử QC" của kiện liệt kê mọi lần thay đổi.
9. **Phân quyền** — Chỉ vai trò QA được cập nhật; WHK chỉ xem.

**Ngoài phạm vi:** lệnh lấy mẫu, tiêu hao mẫu, kiểm tra gộp/riêng lẻ (pooled/individual), Re-IQC liên xưởng, tích hợp QMS — tất cả ở R3.

---

## US-041 — Chặn kiện không khả dụng khi soạn và xuất

| Thuộc tính | Giá trị |
|---|---|
| Epic | E05 · Vai trò: WHK, WHM (hệ thống thực thi) · Must / M |
| Phụ thuộc | US-040 |
| Truy vết | C4.2 · BR-02, BR-04, BR-07 · Hệ thống cũ: điều kiện `status IN … AND (remain − reserve) > 0 AND production_order_code IS NULL` trong `LotRepository` |

**Phát biểu:** Là **Thủ kho**, tôi muốn hệ thống chặn ngay khi tôi quét một kiện chưa đạt QC, đã hết hạn hoặc đã bị giữ cho phiếu khác, để tôi không đưa nhầm hàng vào sử dụng.

**Acceptance criteria**

1. **Danh sách gợi ý** — Mọi danh sách gợi ý kiện (soạn US-051, chỉ định kiện khi xuất US-060) chỉ hiển thị kiện thỏa K1–K5.
2. **Quét kiện PENDING** — *When* quét kiện `PENDING` ở màn soạn/thực xuất, *Then* báo "Kiện S1 đang chờ kiểm tra chất lượng", tín hiệu lỗi.
3. **Quét kiện FAILED** — báo "Kiện S1 không đạt chất lượng".
4. **Ngoại lệ FAILED** — Kiện `FAILED` **chỉ** được chọn trên phiếu xuất loại *Trả nhà cung cấp* hoặc *Hủy hàng* (US-060). Ở các loại phiếu này, kiện `PASSED/EXEMPTED` vẫn chọn được. *Assumption* — chờ câu hỏi #7 ở Functional Decomposition.
5. **Hết hạn** — *Given* HSD < hôm nay, *When* quét, *Then* báo "Kiện S1 đã hết hạn ngày dd/MM/yyyy". Ngoại lệ giống AC 4.
6. **Đã giữ chỗ hết** — `remain − reserve` = 0 thì báo "Kiện S1 đã được giữ chỗ cho phiếu xuất XK-…".
7. **Kho kiểm kê** — Kho chứa kiện đang kiểm kê thì báo "Kho K đang kiểm kê".
8. **Kiểm tra lại khi xác nhận** — Điều kiện K1–K5 được kiểm tra lại lúc xác nhận, không chỉ lúc quét, để chặn trường hợp trạng thái thay đổi giữa chừng.
9. **Hiển thị lý do** — Ở màn tra cứu tồn (US-090), mỗi kiện không khả dụng có cột "Lý do không khả dụng".

**NFR:** Kiểm tra khả dụng khi quét < 300 ms.
