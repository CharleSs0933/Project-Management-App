# E13 — Bán hàng & hóa đơn (Phân hệ Bán hàng) *(v0.2)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ không có. Story **future-state**, độ tin cậy *Inferred*. **v0.4:** R1 phát hành hóa đơn điện tử bằng cách **ghi số thủ công** (Q-25); kết nối API nhà cung cấp HĐĐT ở R2. Nghiệp vụ hóa đơn tuân theo quy định hiện hành (Nghị định 123/2020/NĐ-CP, Thông tư 78/2021/TT-BTC) — cần kế toán của khách hàng xác nhận.

---

## Vòng đời đơn bán (dùng chung cho E13, E14)

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING_APPROVAL: Gửi (có lý do phải duyệt)
    DRAFT --> APPROVED: Gửi (không cần duyệt)
    PENDING_APPROVAL --> APPROVED: Duyệt đủ các bước
    PENDING_APPROVAL --> DRAFT: Từ chối / Thu hồi
    APPROVED --> DRAFT: Mở lại (chưa vào đợt soạn)
    APPROVED --> IN_FULFILLMENT: Vào đợt soạn
    IN_FULFILLMENT --> PARTIALLY_SHIPPED: Giao một phần
    IN_FULFILLMENT --> SHIPPED: Giao đủ
    PARTIALLY_SHIPPED --> SHIPPED: Giao nốt
    PARTIALLY_SHIPPED --> CLOSED: Đóng phần còn lại
    SHIPPED --> CLOSED: Đã xuất HĐ đủ
    DRAFT --> CANCELLED: Hủy
    PENDING_APPROVAL --> CANCELLED: Hủy
    APPROVED --> CANCELLED: Hủy
```

Ngoài trạng thái chính, đơn có hai trạng thái phụ chỉ đọc: **Hóa đơn** (Chưa xuất / Một phần / Đủ) và **Thanh toán** (Chưa thu / Một phần / Đủ — tính từ cấn trừ ở US-141).

---

## US-120 — Lập đơn bán hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 Bán hàng & hóa đơn |
| Vai trò | SAL |
| Ưu tiên / Cỡ | Must / **L** |
| Phụ thuộc | US-110, US-112, US-016, US-090 |
| Truy vết | C13.1 · F-43 · O6 |
| Trạng thái | Draft |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn lập đơn bán với giá, chiết khấu, thuế tự áp và thấy ngay tồn khả dụng, để báo khách đúng giá, đúng khả năng giao hàng.

**Định nghĩa màn hình — Đầu đơn**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra | Sửa được |
|---|---|---|---|---|---|
| Mã đơn | Chỉ đọc | — | US-003 | — | Không |
| Ngày đơn | Ngày | ✔ | Hôm nay | Không thuộc kỳ đã khóa (R-11) | Ở `DRAFT` |
| Khách hàng | Chọn | ✔ | — | KH `Hoạt động` | Ở `DRAFT` |
| Địa chỉ giao, Người nhận, Điện thoại | Chọn / Text | ✔ | Địa chỉ mặc định của KH | — | Ở `DRAFT` |
| Ngày giao dự kiến | Ngày | ✔ | Ngày đơn + 1 | ≥ Ngày đơn | Ở `DRAFT` |
| Chi nhánh | Chọn | ✔ | Chi nhánh của người lập | — | Ở `DRAFT` |
| Kho xuất | Chọn kho thuộc chi nhánh | ✔ | Kho mặc định của chi nhánh | Người lập không cần quyền kho | Ở `DRAFT` |
| Phương thức giao | Tự giao / Đơn vị vận chuyển / Khách tự lấy | ✔ | Tự giao | — | Đến khi vào đợt soạn |
| NV bán hàng | Chọn | ✔ | Người lập | — | Ở `DRAFT` |
| Số ngày được nợ | Số | ✔ | Từ KH | Sửa cần quyền "Điều khoản khách hàng" | Ở `DRAFT` |
| Ghi chú, Ghi chú giao hàng | Text ≤ 500 | | — | Ghi chú giao hàng in trên phiếu giao | ✔ |

**Dòng hàng**

| Cột | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Item | Chọn / quét mã vạch | ✔ | — | *Được bán* = Có, `Hoạt động` |
| ĐVT | Chọn | ✔ | ĐVT bán mặc định | *Dùng khi bán* (US-016) |
| Số lượng | Số > 0 | ✔ | 1 | Theo số thập phân của ĐVT; SL quy đổi phải hợp lệ |
| Tồn khả dụng | Chỉ đọc | — | Kho xuất, theo ĐVT của dòng | Công thức US-090 (v0.2) |
| Đơn giá | Tiền ≥ 0 | ✔ | Theo US-112 | Chỉ sửa được khi có quyền "Sửa đơn giá bán" |
| CK tự động | Chỉ đọc | — | Theo US-113 | — |
| CK tay (%) | 0–100 | | 0 | Xem US-113 quy tắc 3 |
| Thuế suất VAT | Chọn | ✔ | Từ item | — |
| Thành tiền trước thuế, Tiền thuế, Thành tiền | Chỉ đọc | — | Tính tự động, làm tròn từng dòng (CA-12) | — |
| Đã giao / Đã xuất HĐ | Chỉ đọc | — | — | — |

**Tổng đơn:** Tổng tiền hàng · CK dòng · CK đơn · Tiền trước thuế · VAT **theo từng thuế suất** · Tổng thanh toán.

**Acceptance criteria**

1. **Lập đơn** — *Given* chọn KH và thêm dòng, *When* lưu nháp, *Then* đơn ở `DRAFT`, giá/CK/thuế được áp theo US-112, US-113 và hiển thị nguồn giá trên từng dòng.
2. **Quét mã vạch** — Quét mã vạch thì thêm dòng với đúng item và ĐVT; quét lại item đã có (cùng ĐVT) thì cộng thêm 1 vào SL.
3. **Thiếu tồn** — *Given* SL quy đổi của dòng > tồn khả dụng, *Then* dòng được đánh dấu "Không đủ hàng (khả dụng X)". Vẫn lưu và gửi được; phần thiếu xử lý ở US-122.
4. **KH bị chặn** — KH `Chặn bán` → không chọn được, báo "Khách hàng đang bị chặn bán".
5. **Gửi** — *When* bấm *Gửi*, *Then* hệ thống kiểm tra các lý do phải duyệt (US-121). Không có lý do thì đơn → `APPROVED` ngay và giữ hàng (US-122); có thì → `PENDING_APPROVAL`.
6. **Không có dòng** — báo "Đơn phải có ít nhất một dòng hàng".
7. **Mở lại** — Đơn `APPROVED` chưa vào đợt soạn: SAL bấm *Mở lại* → `DRAFT`, giải phóng giữ hàng, phải gửi (và duyệt) lại. Đơn đã vào đợt soạn thì không mở lại được.
8. **Hủy** — Đơn `DRAFT`/`PENDING_APPROVAL`/`APPROVED` (chưa soạn kiện nào) hủy được, bắt buộc chọn lý do; giữ hàng được giải phóng.
9. **Đóng phần còn lại** — Đơn `PARTIALLY_SHIPPED`: SAM đóng phần chưa giao, chọn lý do → `CLOSED` (nếu đã xuất HĐ đủ phần đã giao) và giải phóng giữ hàng còn lại.
10. **Sao chép** — Tạo đơn mới từ đơn cũ; giá được lấy lại theo ngày đơn mới.
11. **In** — In đơn đặt hàng / báo giá PDF theo mẫu, có logo và thông tin doanh nghiệp (US-008).
12. **Phạm vi dữ liệu** — Theo US-110 AC 6, áp dụng cho đơn bán.
13. **Đặt cọc** *(v0.4, Q-30)* — Từ đơn `APPROVED` (hoặc đang giao), SAL/ACC bấm *Thu đặt cọc* → mở phiếu thu gắn với đơn (US-141 AC 8). Đơn hiển thị *Đã đặt cọc* và *Còn phải thu*. Hủy đơn có đặt cọc thì số đặt cọc chuyển thành trả trước của KH.

**Ngoài phạm vi:** báo giá như một chứng từ riêng có vòng đời (R2), đơn nhiều kho xuất, bán ngoại tệ (Q-22: R1 chỉ VND).

---

## US-121 — Duyệt đơn & kiểm tra hạn mức công nợ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 · Vai trò: SAM, APR · Must / M |
| Phụ thuộc | US-120, US-006, US-140 |
| Truy vết | C13.2 · F-43 · Q-24 (đã trả lời) |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn những đơn có rủi ro (vượt hạn mức, khách nợ quá hạn, giá thấp, chiết khấu cao) phải qua tôi duyệt, còn đơn bình thường được duyệt tự động, để vừa kiểm soát rủi ro vừa không làm chậm bán hàng.

**Lý do phải duyệt** — kiểm tra khi *Gửi*. Đơn có **ít nhất một** lý do thì phải duyệt:

| Mã | Lý do | Điều kiện |
|---|---|---|
| R-HM | Vượt hạn mức công nợ | Hạn mức không trống **và** (Dư nợ hiện tại + giá trị các đơn `APPROVED`/đang giao chưa xuất HĐ + giá trị đơn này) > Hạn mức |
| R-QH | Nợ quá hạn | KH có hóa đơn quá hạn thanh toán quá N ngày (tham số, mặc định 0 = có bất kỳ khoản quá hạn) |
| R-GT | Giá dưới tối thiểu | Có dòng có đơn giá sau CK (quy về ĐVT cơ sở) < giá bán tối thiểu của item, và người lập không có quyền "Bán dưới giá tối thiểu" |
| R-CK | Chiết khấu vượt mức | US-113 quy tắc 3 |
| R-GV | Theo giá trị | Tổng thanh toán ≥ ngưỡng cấu hình (để trống = không áp dụng) |

Luồng duyệt lấy từ US-006 với loại chứng từ *Đơn bán*.

**Acceptance criteria**

1. **Duyệt tự động** — *Given* đơn không có lý do nào, *When* gửi, *Then* → `APPROVED`, lịch sử phê duyệt ghi "Tự duyệt — không có lý do phải duyệt".
2. **Vượt hạn mức** — *Given* hạn mức 100 triệu, dư nợ 70 triệu, đơn đang mở chưa xuất HĐ 20 triệu, đơn mới 15 triệu, *When* gửi, *Then* → `PENDING_APPROVAL` với lý do R-HM "Vượt 5.000.000 đ".
3. **Màn duyệt** — Người duyệt thấy: các lý do kèm số liệu (hạn mức, dư nợ, nợ quá hạn và số ngày, dòng giá thấp, mức CK), lịch sử 5 đơn gần nhất của KH; duyệt hoặc từ chối kèm ý kiến.
4. **Từ chối** — Đơn về `DRAFT`, SAL nhận thông báo kèm lý do (US-006 AC 4).
5. **Không chặn cứng** — Vượt hạn mức chuyển sang duyệt, không chặn hẳn (Q-24 — đã xác nhận).
6. **Tính lại khi gửi lại** — Gửi lại sau khi sửa thì kiểm tra lại toàn bộ lý do với số liệu tại thời điểm gửi.
7. **Thông báo** — EV-16 (đơn chờ duyệt) cho người duyệt; EV-17 (đơn được duyệt / bị từ chối) cho người lập.

---

## US-122 — Giữ hàng cho đơn bán

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 · Vai trò: Hệ thống; SAL, SAM (xem, ưu tiên) · Must / M |
| Phụ thuộc | US-121, US-090 |
| Truy vết | C13.3 · D-09 · Q-15 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn hàng được giữ lại cho đơn đã duyệt, để hàng tôi đã hứa với khách không bị bán cho đơn khác hoặc bị chuyển đi kho khác.

**Quy tắc (D-09):** đơn bán giữ hàng ở mức **item × kho** (không chỉ định kiện). Kiện cụ thể chỉ được chọn khi soạn (US-131), theo FIFO/FEFO.

**Công thức khả dụng (thay US-090, v0.2):**
`Khả dụng (item, kho) = Σ (remain − reserve) của kiện đạt K1–K5 ở vị trí loại Lưu trữ − Σ giữ chỗ item của đơn bán chưa soạn`

**Acceptance criteria**

1. **Giữ khi duyệt** — *Given* đơn `APPROVED`, dòng 480 Hộp, khả dụng 300, *Then* giữ 300; dòng hiển thị "Đã giữ 300 / Chờ hàng 180".
2. **Chặn chứng từ khác** — Phiếu xuất nội bộ (US-060), yêu cầu chuyển kho (US-050/052) và đơn bán khác chỉ dùng được phần khả dụng sau khi trừ giữ chỗ item. Ví dụ tồn 500, đơn A giữ 300 → yêu cầu chuyển kho chỉ soạn được tối đa 200.
3. **Tự giữ thêm khi có hàng** — Khi có tồn khả dụng mới (quét nhận US-033, nhận chuyển kho US-054, QC chuyển `PASSED` US-040), hệ thống giữ cho các dòng "Chờ hàng" theo thứ tự **ngày giao dự kiến → thời điểm duyệt**.
4. **Giải phóng** — Hủy đơn, mở lại đơn, đóng phần còn lại thì giữ chỗ được trả ngay.
5. **Chuyển sang soạn** — Khi kiện được soạn cho đơn (US-131), giữ chỗ item giảm tương ứng và lượng đó chuyển thành kiện đang soạn; tồn khả dụng không bị trừ hai lần.
6. **Ưu tiên tay** — SAM chuyển được giữ chỗ từ đơn A sang đơn B cùng item, cùng kho, kèm lý do; cả hai NV bán nhận thông báo. *Should.*
7. **Giữ quá hạn** — Đơn `APPROVED` quá ngày giao dự kiến N ngày (mặc định 3) mà chưa vào đợt soạn thì cảnh báo SAL và WHM (EV-18). Không tự giải phóng.
8. **Hàng mất khả dụng** — Kiện đang được tính vào khả dụng bị chuyển `FAILED`/hết hạn/kiểm kê thiếu, làm khả dụng âm: giữ chỗ của đơn có ngày giao dự kiến muộn nhất bị giảm trước, dòng chuyển về "Chờ hàng", NV bán nhận cảnh báo.

---

## US-123 — Hóa đơn bán hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 · Vai trò: ACC (SAL lập nháp nếu được phân quyền) · Must / **L** |
| Phụ thuộc | US-133 (phiếu giao), US-008, US-140 |
| Truy vết | C13.4, C11.5 · F-44 · yêu cầu "Quản lý & hóa đơn bán hàng" |

**Phát biểu:** Là **Kế toán**, tôi muốn lập hóa đơn từ hàng đã giao và phát hành hóa đơn điện tử ngay trên hệ thống, để doanh thu và công nợ được ghi nhận đúng mà không phải nhập lại ở phần mềm khác.

**Tham số (ADM/ACC):** Thời điểm được lập hóa đơn: **Khi đã xuất kho** (mặc định) / **Khi giao thành công**. Chế độ phát hành: **R1 chỉ có Ghi số thủ công** — ACC phát hành trên cổng của nhà cung cấp HĐĐT rồi nhập lại ký hiệu, số HĐ, mã cơ quan thuế và đính kèm file PDF/XML. *Kết nối HĐĐT* là R2 (Q-25).

**Vòng đời R1:** `DRAFT` → `ISSUED` (khi nhập số HĐ) · `DRAFT` → `CANCELLED`. *R2 thêm:* `ISSUING`, `ISSUE_FAILED` khi kết nối HĐĐT. Hóa đơn `ISSUED` chỉ xử lý sai sót bằng **hóa đơn điều chỉnh** hoặc **hóa đơn thay thế**.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Mặc định | Ghi chú |
|---|---|---|---|---|
| Khách hàng | Chỉ đọc | — | Từ phiếu giao | — |
| Tên, địa chỉ, MST người mua | Text | Tên ✔; MST ✔ nếu KH doanh nghiệp | Từ hồ sơ KH | Lưu bản chụp, sửa được trước khi phát hành |
| Email nhận HĐ | Email | | Từ KH | — |
| Ngày hóa đơn | Ngày | ✔ | Hôm nay | Không thuộc kỳ đã khóa; ≥ ngày xuất kho của mọi phiếu giao |
| Hình thức thanh toán | TM / CK / TM-CK | ✔ | CK | — |
| Hạn thanh toán | Chỉ đọc | — | Ngày HĐ + số ngày nợ của đơn | — |
| Ký hiệu, Số HĐ, Mã cơ quan thuế | Chỉ đọc | — | Do nhà cung cấp HĐĐT trả về | Chế độ thủ công: nhập tay Số HĐ |
| Đã thu tiền ngay | Có / Không | ✔ | Không | Có → tạo phiếu thu khi phát hành (US-141) |
| Dòng hàng | Lấy từ phiếu giao | ≥ 1 | SL = đã giao − đã xuất HĐ | Đơn giá, CK (CK đơn phân bổ theo US-113 quy tắc 4), thuế từ đơn bán; SL chỉ giảm được |

**Acceptance criteria**

1. **Lập từ phiếu giao** — Chọn một hoặc nhiều phiếu giao **cùng KH**, đủ điều kiện theo tham số thời điểm, chưa xuất HĐ đủ → tạo HĐ `DRAFT` gộp các dòng.
2. **Không vượt SL** — SL trên HĐ ≤ SL đã giao − SL đã xuất HĐ − SL đã trả lại của từng dòng.
3. **Ghi số thủ công (R1)** — *When* ACC nhập ký hiệu, số HĐ, mã cơ quan thuế, ngày HĐ và bấm *Ghi nhận phát hành*, *Then* HĐ → `ISSUED`. Trùng ký hiệu + số HĐ với HĐ khác → báo lỗi. In bản xem trước theo mẫu để đối chiếu với HĐ trên cổng nhà cung cấp.
4. **Kết nối HĐĐT (R2)** — Phát hành trực tiếp qua API nhà cung cấp; lỗi → `ISSUE_FAILED`, *Thử lại* không tạo hai hóa đơn (khóa chống trùng). *Không làm ở R1.*
5. **Ghi nhận khi `ISSUED`** — Tạo công nợ phải thu (US-140); cập nhật SL đã xuất HĐ và trạng thái hóa đơn trên đơn bán; nếu "Đã thu tiền ngay" thì tạo phiếu thu và cấn trừ (US-141). Số **đặt cọc** của đơn (US-120 AC 13) được **tự cấn trừ** vào HĐ của chính đơn đó.
6. **Điều chỉnh / thay thế** — Từ HĐ `ISSUED`, ACC lập HĐ điều chỉnh (tăng/giảm tiền, SL) hoặc HĐ thay thế (R1: phát hành trên cổng nhà cung cấp rồi ghi số như AC 3); công nợ được điều chỉnh theo HĐ mới. *Chi tiết nghiệp vụ cần kế toán của khách hàng xác nhận.*
7. **Hủy nháp** — HĐ `DRAFT` hủy được; phiếu giao trở lại trạng thái chưa xuất HĐ.
8. **In / tải** — Tải file PDF/XML đã đính kèm khi ghi số (R1) hoặc lấy từ nhà cung cấp (R2).
9. **Kỳ đã khóa** — Không phát hành HĐ có ngày thuộc kỳ đã khóa (R-11).

**Ngoài phạm vi:** hóa đơn không qua giao hàng (bán dịch vụ), hóa đơn ngoại tệ, kết nối nhiều nhà cung cấp HĐĐT cùng lúc, máy tính tiền.

---

## US-124 — Hàng bán bị trả lại

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 · Vai trò: SAL (lập), WHK (nhận), ACC (điều chỉnh HĐ) · Should / M |
| Phụ thuộc | US-123, US-033, US-151 |
| Truy vết | C13.5 · F-45 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn ghi nhận hàng khách trả lại và để hệ thống tự nhập kho và giảm công nợ, để tồn kho và số tiền khách nợ đều đúng.

**Luồng:** SAL lập *Phiếu trả hàng bán* từ HĐ `ISSUED` (hoặc từ phiếu giao chưa xuất HĐ) → WHK nhận hàng vào kho trả về → ACC lập HĐ điều chỉnh giảm (nếu đã có HĐ).

**Acceptance criteria**

1. **Lập phiếu** — Chọn dòng, SL trả ≤ SL đã giao − SL đã trả; bắt buộc lý do (nhóm mới "Trả hàng bán" ở US-014); chọn kho nhận (mặc định kho loại *Hàng trả về* của chi nhánh).
2. **Nhận hàng** — WHK quét: nếu quét được tem kiện đã xuất thì hệ thống nhận diện lô gốc và tạo kiện mới liên kết với serial gốc; nếu không thì khai lô gốc như phiếu nhập không theo PO (US-031). Kiện nhận vào có QC `PENDING`.
3. **Giao dịch & giá vốn** — Ghi sổ giao dịch `GOODS_RECEIPT / SALES_RETURN`. Giá nhập lại = **giá vốn lúc xuất** của dòng giao tương ứng (không phải giá bình quân hiện tại) (US-151).
4. **Tài chính** — Đã xuất HĐ: phiếu trả chuyển sang ACC để lập HĐ điều chỉnh giảm (US-123 AC 6); công nợ giảm khi HĐ điều chỉnh `ISSUED`. Chưa xuất HĐ: giảm SL đã giao của đơn, không phát sinh HĐ.
5. **Báo cáo** — Doanh số và lãi gộp (US-125) trừ hàng trả lại theo ngày ghi nhận trả.

**Ngoài phạm vi:** đổi hàng (trả và giao hàng khác trong một chứng từ), hoàn tiền mặt trực tiếp không qua phiếu chi.

---

## US-125 — Báo cáo doanh số & lãi gộp

| Thuộc tính | Giá trị |
|---|---|
| Epic | E13 · Vai trò: SAM, ACC · Should / M |
| Phụ thuộc | US-123, US-124, US-151 |
| Truy vết | C13.6 · F-46 · O6, O7 |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn xem doanh số và lãi gộp theo khách hàng, nhân viên, mặt hàng và kỳ, để biết bán gì, cho ai thì có lãi.

**Acceptance criteria**

1. **Chiều phân tích** — Khách hàng, Nhóm KH, NV bán, Chi nhánh, Item, Nhóm hàng; kỳ theo ngày/tháng/quý/khoảng ngày bất kỳ; tính theo **ngày hóa đơn**.
2. **Chỉ số** — Doanh số (tiền hàng trước thuế) · Chiết khấu · Hàng trả lại · **Doanh thu thuần** · **Giá vốn hàng bán** (giá vốn của giao dịch xuất bán trừ hàng trả lại) · **Lãi gộp** · Tỉ suất lãi gộp · SL bán (ĐVT cơ sở).
3. **So sánh** — Cột so sánh cùng kỳ năm trước và kỳ trước, kèm % thay đổi.
4. **Phân quyền** — Giá vốn, lãi gộp ẩn với người không có quyền "Xem giá vốn & lãi gộp" (US-005 AC 9). Phạm vi dữ liệu theo vai trò.
5. **Đối chiếu** — Tổng doanh thu thuần của báo cáo bằng tổng tiền trước thuế của HĐ `ISSUED` (gồm HĐ điều chỉnh) trong kỳ.
6. Xuất Excel (US-093).
