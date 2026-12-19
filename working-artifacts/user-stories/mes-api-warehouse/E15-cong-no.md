# E15 — Công nợ phải thu & phải trả (Phân hệ Công nợ) *(v0.2)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ không có. Story **future-state**, độ tin cậy *Inferred*. Phạm vi là **quản lý công nợ theo chứng từ**, không phải kế toán tổng hợp (không có tài khoản kế toán, bút toán sổ cái, báo cáo tài chính — Q-21: khách hàng xác nhận không làm).

**Quy tắc chung của phân hệ**
- **R-12:** công nợ chỉ phát sinh từ chứng từ (hóa đơn, phiếu thu, phiếu chi, số dư đầu kỳ). Không sửa trực tiếp số dư.
- Công nợ theo dõi **theo từng hóa đơn** (open item): mỗi hóa đơn có số còn nợ và hạn thanh toán riêng; phiếu thu/chi được **cấn trừ** vào hóa đơn.
- Tiền thừa sau cấn trừ là **trả trước** của đối tượng, dùng để cấn trừ hóa đơn sau.
- Dư nợ của đối tượng = Σ còn nợ của hóa đơn − Σ trả trước chưa cấn trừ.
- Mọi số tiền theo tiền tệ hạch toán, làm tròn theo CA-12.

---

## US-140 — Ghi nhận công nợ phải thu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 Công nợ |
| Vai trò | Hệ thống; ACC, SAL (xem) |
| Ưu tiên / Cỡ | Must / S |
| Phụ thuộc | US-123 |
| Truy vết | C15.1 · F-50 · O7 · R-12 |
| Trạng thái | Draft |

**Phát biểu:** Là **Kế toán**, tôi muốn công nợ phải thu được ghi nhận tự động khi hóa đơn bán được phát hành, để luôn biết từng khách hàng đang nợ bao nhiêu, khoản nào sắp đến hạn hoặc đã quá hạn.

**Màn "Hóa đơn còn phải thu":** KH, Số HĐ, Ngày HĐ, Hạn thanh toán, Tổng tiền, Đã thu, **Còn nợ**, Số ngày quá hạn, NV phụ trách. Lọc theo KH, NV, chi nhánh, tình trạng (Chưa đến hạn / Quá hạn).

**Acceptance criteria**

1. **Phát sinh** — *Given* HĐ 11.000.000 đ phát hành ngày 08/11, KH được nợ 30 ngày, *Then* có khoản phải thu 11.000.000 đ, hạn 08/12, còn nợ 11.000.000 đ.
2. **HĐ điều chỉnh** — HĐ điều chỉnh giảm 1.000.000 đ → khoản phải thu của HĐ gốc giảm còn 10.000.000 đ. Nếu HĐ gốc đã thu đủ thì phần giảm thành trả trước của KH. HĐ điều chỉnh tăng → tạo khoản phải thu mới, hạn theo ngày HĐ điều chỉnh.
3. **Sổ chi tiết** — Mỗi KH có sổ chi tiết: ngày, chứng từ, diễn giải, phát sinh nợ, phát sinh có, số dư lũy kế; mở được chứng từ gốc.
4. **Không sửa tay** — Không có thao tác sửa số dư hay số còn nợ (R-12).
5. **Nhắc nợ** — Job hằng ngày gửi cho NV phụ trách và ACC: các HĐ đến hạn trong N ngày tới (mặc định 3) và các HĐ quá hạn, theo chu kỳ nhắc lại R ngày như US-100 (EV-23).
6. **Hiển thị ở nơi khác** — Dư nợ và nợ quá hạn hiển thị trên hồ sơ KH (US-110), màn lập đơn (US-120) và màn duyệt đơn (US-121).

---

## US-141 — Phiếu thu & cấn trừ công nợ phải thu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 · Vai trò: ACC · Must / M |
| Phụ thuộc | US-140, US-008 (tài khoản ngân hàng) |
| Truy vết | C15.2 · F-50 |

**Phát biểu:** Là **Kế toán**, tôi muốn lập phiếu thu và cấn trừ vào đúng hóa đơn khách đã trả, để biết hóa đơn nào đã thanh toán và số còn nợ chính xác.

**Vòng đời:** `DRAFT` → `POSTED` → `CANCELLED`.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Mã phiếu | Chỉ đọc | — | US-003 | — |
| Ngày thu | Ngày | ✔ | Hôm nay | Không thuộc kỳ đã khóa |
| Khách hàng | Chọn | ✔ | — | — |
| Hình thức | Tiền mặt / Chuyển khoản | ✔ | Chuyển khoản | — |
| Tài khoản nhận | Chọn từ US-008 | ✔ nếu Chuyển khoản | TK mặc định | — |
| Số tiền | Tiền > 0 | ✔ | — | — |
| Người nộp, Diễn giải, Mã giao dịch ngân hàng | Text | | — | — |
| **Bảng cấn trừ** | HĐ còn nợ của KH: Số HĐ, Ngày, Hạn, Còn nợ, **Cấn trừ lần này** | | Phân bổ tự động | Σ cấn trừ ≤ Số tiền; cấn trừ từng HĐ ≤ còn nợ |

**Acceptance criteria**

1. **Phân bổ tự động** — Nhập số tiền thì hệ thống phân bổ vào các HĐ theo **hạn thanh toán sớm nhất trước**; ACC sửa tay được từng dòng.
2. **Tiền thừa** — Σ cấn trừ < số tiền → phần chênh thành trả trước của KH, hiển thị rõ trước khi ghi sổ.
3. **Ghi sổ** — `POSTED` thì số còn nợ của các HĐ giảm, trạng thái thanh toán của đơn bán cập nhật (Chưa thu / Một phần / Đủ), sổ chi tiết KH ghi phát sinh có.
4. **Cấn trừ trả trước** — ACC dùng số trả trước của KH để cấn trừ HĐ mới bằng chức năng *Cấn trừ trả trước* (chứng từ cấn trừ riêng, có ngày, có audit).
5. **Hủy** — Phiếu `POSTED` hủy được khi ngày phiếu thuộc kỳ chưa khóa, bắt buộc lý do; mọi cấn trừ của phiếu bị gỡ, số còn nợ trở lại như trước.
6. **Thu ngay khi xuất HĐ** — Phiếu thu sinh từ US-123 AC 5 được ghi sổ ngay và cấn trừ đúng HĐ đó.
7. **In** — In phiếu thu theo mẫu (có thông tin doanh nghiệp, số tiền bằng chữ).
8. **Đặt cọc theo đơn** *(v0.4, Q-30)* — Phiếu thu có trường *Đơn bán* (tùy chọn). Có chọn đơn thì toàn bộ số tiền là **đặt cọc của đơn** (không cấn trừ HĐ khác); khi HĐ của đơn phát hành, đặt cọc tự cấn trừ vào HĐ đó (US-123 AC 5); phần dư sau khi đơn hoàn tất hoặc bị hủy chuyển thành trả trước của KH.

**Ngoài phạm vi:** đối soát sao kê ngân hàng tự động, thu bằng ngoại tệ. *(v0.4: thu đặt cọc theo đơn đã vào phạm vi — AC 8.)*

---

## US-142 — Hóa đơn mua, đối chiếu 3 chiều & công nợ phải trả

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 · Vai trò: ACC · Must / **L** |
| Phụ thuộc | US-020 (PO), US-033 (phiếu nhập hoàn tất), US-006, US-150 |
| Truy vết | C15.3 · F-51 · O5, O7 |

**Phát biểu:** Là **Kế toán**, tôi muốn nhập hóa đơn của nhà cung cấp và để hệ thống đối chiếu với đơn mua và phiếu nhập, để chỉ ghi nợ phải trả cho đúng số hàng đã nhận với đúng giá đã thỏa thuận.

**Vòng đời:** `DRAFT` → `PENDING_APPROVAL` (khi lệch đối chiếu) → `POSTED` → `CANCELLED`.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Nhà cung cấp | Chọn | ✔ | — | — |
| Ký hiệu, Số HĐ | Text | ✔ | — | **NCC + Ký hiệu + Số HĐ duy nhất** |
| Ngày HĐ | Ngày | ✔ | — | Không thuộc kỳ đã khóa |
| Hạn thanh toán | Ngày | ✔ | Ngày HĐ + số ngày nợ của NCC (US-013) | — |
| Phiếu nhập tham chiếu | Chọn nhiều phiếu nhập `FINISHED` của NCC còn SL chưa có HĐ | | — | Để trống = HĐ không theo phiếu nhập |
| Dòng hàng | Item, ĐVT, SL theo HĐ, Đơn giá theo HĐ, CK, Thuế suất, Thành tiền | ≥ 1 | Lấy từ phiếu nhập: SL nhận chưa có HĐ, đơn giá PO | SL ≤ SL nhận chưa có HĐ |
| Kết quả đối chiếu | Chỉ đọc theo từng dòng | — | — | Xem bảng dưới |

**Đối chiếu 3 chiều (theo từng dòng)**

| Kiểm tra | Điều kiện đạt | Không đạt |
|---|---|---|
| SL HĐ ↔ SL đã nhận | SL HĐ ≤ SL nhận chưa có HĐ | Không lưu được |
| Đơn giá HĐ ↔ đơn giá PO (cùng ĐVT) | Lệch trong dung sai giá (tham số, mặc định 0%) | Cần duyệt (loại chứng từ "HĐ mua lệch", US-006) |
| Thuế suất HĐ ↔ PO | Bằng nhau | Cảnh báo |

**Acceptance criteria**

1. **Lập từ phiếu nhập** — Chọn phiếu nhập → dòng được điền sẵn; ACC nhập đơn giá, thuế theo HĐ giấy/điện tử. Tổng tiền phải khớp tổng trên HĐ (ACC nhập tổng để đối chiếu; lệch → không ghi sổ được).
2. **Trùng HĐ** — Trùng NCC + Ký hiệu + Số → báo "Hóa đơn đã được nhập: …".
3. **Lệch giá** — *Given* giá PO 100.000 đ, giá HĐ 103.000 đ, dung sai 2%, *When* ghi sổ, *Then* HĐ → `PENDING_APPROVAL` với lý do "Lệch giá 3% dòng …".
4. **Ghi sổ** — `POSTED` thì: tạo khoản phải trả theo HĐ; SL đã có HĐ của các dòng phiếu nhập tăng; **giá nhập chính thức** của hàng được cập nhật và chênh lệch so với giá tạm tính được đưa vào giá vốn (US-150 AC 3).
5. **HĐ không theo phiếu nhập** — Cho phép lập HĐ chi phí (vận chuyển, dịch vụ) với dòng diễn giải tự do, không ảnh hưởng tồn kho; chỉ ghi công nợ phải trả. Phân bổ chi phí vào giá vốn: ngoài phạm vi R1 (Q-29).
6. **Hủy** — HĐ `POSTED` hủy được khi kỳ chưa khóa và chưa có phiếu chi cấn trừ; giá vốn được tính lại (US-151 AC 5).
7. **Theo dõi** — Màn PO và phiếu nhập hiển thị SL đã có HĐ / chưa có HĐ. Báo cáo "Hàng đã nhận chưa có hóa đơn".

**Ngoài phạm vi:** đọc tự động file XML hóa đơn điện tử của NCC (*Should* — đưa lên nếu PO thấy cần), HĐ ngoại tệ (Q-22: R1 chỉ VND), trả hàng NCC kèm HĐ điều chỉnh (R2, cùng US-060 loại `RETURN_TO_SUPPLIER`).

---

## US-143 — Phiếu chi & cấn trừ công nợ phải trả

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 · Vai trò: ACC (lập), APR (duyệt theo US-006) · Must / M |
| Phụ thuộc | US-142, US-006 |
| Truy vết | C15.4 · F-51 |

**Phát biểu:** Là **Kế toán**, tôi muốn lập phiếu chi trả nhà cung cấp, qua duyệt theo giá trị và cấn trừ vào đúng hóa đơn mua, để kiểm soát dòng tiền ra và biết còn nợ NCC bao nhiêu.

**Vòng đời:** `DRAFT` → `PENDING_APPROVAL` → `APPROVED` → `POSTED` (đã chi) → `CANCELLED`.

**Acceptance criteria**

1. **Trường** — Như phiếu thu (US-141), đối tượng là NCC; thêm *Tài khoản chi* (TK ngân hàng của doanh nghiệp) và *TK nhận* (TK của NCC, US-013).
2. **Cấn trừ** — Phân bổ vào HĐ mua theo hạn thanh toán sớm nhất, sửa tay được; tiền thừa thành trả trước cho NCC.
3. **Duyệt** — *Gửi duyệt* chạy luồng US-006 loại *Phiếu chi* (ví dụ < 20 triệu: Kế toán trưởng; ≥ 20 triệu: thêm Giám đốc). Không có luồng khớp thì theo tham số của US-006.
4. **Ghi sổ** — Chỉ phiếu `APPROVED` mới *Xác nhận đã chi* → `POSTED`; số còn nợ HĐ mua giảm, sổ chi tiết NCC cập nhật.
5. **Hoàn tiền cho KH** — Phiếu chi có thể chọn đối tượng là KH để hoàn số trả trước của KH (ví dụ sau khi hàng bán bị trả lại đã thanh toán); chỉ chi tối đa bằng số trả trước hiện có.
6. **Hủy** — Như US-141 AC 5.
7. **In** — In phiếu chi và ủy nhiệm chi theo mẫu.

---

## US-144 — Báo cáo công nợ, tuổi nợ & biên bản đối chiếu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 · Vai trò: ACC, SAM (phải thu), PUR (phải trả, xem) · Must / M |
| Phụ thuộc | US-140…US-143, US-145 |
| Truy vết | C15.5 · F-52 · O7 |

**Phát biểu:** Là **Kế toán**, tôi muốn xem tổng hợp, chi tiết và tuổi nợ của khách hàng và nhà cung cấp, và in biên bản đối chiếu, để đôn đốc thu nợ, lên kế hoạch trả tiền và xác nhận số dư với đối tác.

**Báo cáo**

| Báo cáo | Tham số | Cột |
|---|---|---|
| Tổng hợp công nợ | Loại (Phải thu / Phải trả), kỳ từ–đến, đối tượng, nhóm, NV, chi nhánh | Đối tượng · Đầu kỳ · Phát sinh nợ · Phát sinh có · Cuối kỳ |
| Sổ chi tiết công nợ | Một đối tượng, kỳ | Ngày · Chứng từ · Diễn giải · Nợ · Có · Số dư |
| Tuổi nợ | Loại, **tại ngày** | Đối tượng · Chưa đến hạn · Quá hạn 1–30 · 31–60 · 61–90 · > 90 ngày · Tổng |
| Biên bản đối chiếu | Một đối tượng, kỳ | Đầu kỳ · Danh sách chứng từ phát sinh · Cuối kỳ · Phần xác nhận và chữ ký hai bên |

**Acceptance criteria**

1. **Khớp số** — Cuối kỳ của tổng hợp tại một ngày = Σ còn nợ của hóa đơn − Σ trả trước tại ngày đó = tổng cột "Tổng" của báo cáo tuổi nợ cùng ngày.
2. **Đầu kỳ** — Đầu kỳ = cuối kỳ của ngày liền trước; tính từ số dư đầu kỳ (US-145) cộng mọi chứng từ `POSTED` trước kỳ.
3. **Tuổi nợ** — Tính theo hạn thanh toán của từng hóa đơn tại ngày chọn; số trả trước hiển thị ở cột riêng làm giảm tổng.
4. **Biên bản đối chiếu** — In PDF có logo, thông tin hai bên (US-008, US-110/US-013), số tiền bằng chữ; xuất Excel.
5. **Phân quyền** — Phạm vi dữ liệu theo vai trò (US-005); SAL chỉ thấy KH mình phụ trách nếu phạm vi "Của tôi".
6. Mọi báo cáo xuất Excel (US-093); mở được chứng từ gốc từ dòng báo cáo.

---

## US-145 — Số dư công nợ đầu kỳ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E15 · Vai trò: ACC · Must / S |
| Phụ thuộc | US-110, US-013, US-008 (Ngày bắt đầu sử dụng) |
| Truy vết | C15.6 · F-52 · R-04 |

**Phát biểu:** Là **Kế toán**, tôi muốn nhập công nợ còn tồn từ trước khi dùng hệ thống theo từng hóa đơn, để thu và trả tiếp trên hệ thống ngay từ ngày go-live.

**Mẫu file:** Loại (Phải thu / Phải trả) · Mã đối tượng · Số chứng từ gốc · Ngày chứng từ · Hạn thanh toán · Số tiền còn nợ · Diễn giải. Trả trước đầu kỳ: dòng có Số tiền âm.

**Acceptance criteria**

1. Import theo nguyên tắc "tất cả hoặc không" (R-04): một dòng lỗi (đối tượng không tồn tại, số tiền = 0, ngày ≥ Ngày bắt đầu sử dụng, trùng số chứng từ của cùng đối tượng) thì không dòng nào được nhập; báo lỗi theo dòng.
2. Mỗi dòng tạo một khoản công nợ đầu kỳ có ngày chứng từ, hạn và còn nợ; dùng được để cấn trừ như hóa đơn thường.
3. Nhập tay từng dòng cũng được, cùng kiểm tra như file.
4. Dòng đầu kỳ đã được cấn trừ thì không sửa, không xóa được; dòng chưa cấn trừ sửa/xóa được khi kỳ chưa khóa.
5. Báo cáo kiểm tra sau import: tổng phải thu, tổng phải trả theo đối tượng — để đối chiếu với số liệu cũ của khách hàng.
