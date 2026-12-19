# E16 — Giá vốn & định giá tồn kho *(v0.2)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ **không** định giá (có trường `unitPrice` nhưng không có logic). Phương pháp đã chọn: **bình quân gia quyền di động theo item trên toàn doanh nghiệp** — lý do ở [Product Brief §0.3](../../vision-scope/mes-api-warehouse/product-brief.md). Độ tin cậy *Inferred*. **v0.4:** khách hàng xác nhận phạm vi toàn doanh nghiệp (Q-33).

## Mô hình giá vốn (dùng chung cho E16)

**Bổ sung vào sổ giao dịch (E10):** mỗi giao dịch có thêm *Đơn giá vốn* (theo ĐVT cơ sở), *Giá trị*, và sau giao dịch: *SL tồn*, *Giá trị tồn*, *Giá BQ* của item trên toàn doanh nghiệp.

**Công thức**
- Giao dịch **nhập** có giá: `Giá BQ mới = (Giá trị tồn trước + Giá trị nhập) ÷ (SL tồn trước + SL nhập)`.
- Giao dịch **xuất**: `Giá vốn = SL xuất × Giá BQ hiện tại`; giá BQ không đổi.
- Khi SL tồn về 0: giá trị của lần xuất cuối = toàn bộ giá trị tồn còn lại, để không còn giá trị lơ lửng do làm tròn.
- Giá BQ lưu 4 chữ số thập phân; giá trị làm tròn theo số thập phân tiền (US-008).
- Thứ tự tính: theo **thời điểm nghiệp vụ**; cùng thời điểm thì nhập trước xuất.

**Ví dụ:** Tồn 100 Hộp, giá trị 1.000.000 đ (BQ 10.000). Nhập 200 Hộp giá 11.500 = 2.300.000 đ → BQ = 3.300.000 ÷ 300 = **11.000**. Xuất bán 150 Hộp → giá vốn 1.650.000 đ; còn 150 Hộp, giá trị 1.650.000 đ.

**Giá áp cho từng loại giao dịch**

| Giao dịch | Giá dùng | Ảnh hưởng giá BQ |
|---|---|---|
| Nhập theo PO (US-033) | Giá tạm tính từ PO (US-150) | Có |
| Nhập không theo PO — loại Khác (US-031) | Đơn giá người nhập khai, mặc định giá BQ hiện tại | Có |
| Nhập không theo PO — Trả về nội bộ (US-031) | Giá BQ hiện tại | Không đổi |
| Tồn đầu kỳ (US-036) | Đơn giá trong file (bắt buộc) | Có |
| Kiểm kê thừa, kiện lạ (US-083/084) | Giá BQ hiện tại | Không đổi |
| Hàng bán trả lại (US-124), giao thất bại nhận lại (US-133) | **Giá vốn lúc xuất** của dòng gốc | Có |
| Xuất bán (US-133), xuất nội bộ (US-062), kiểm kê thiếu, thất lạc, hủy hàng | Giá BQ hiện tại | Không đổi |
| Chuyển kho, đổi vị trí, tách/gộp kiện | Giá BQ hiện tại, ra và vào cùng giá trị | Không đổi |
| Điều chỉnh theo hóa đơn mua (US-142) | Chênh lệch giá trị, SL = 0 | Có |

---

## US-150 — Xác định giá nhập kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E16 Giá vốn |
| Vai trò | Hệ thống; ACC (xem, điều chỉnh) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-020, US-033, US-016, US-142 |
| Truy vết | C16.1 · F-53 · DC-04 |
| Trạng thái | Draft |

**Phát biểu:** Là **Kế toán**, tôi muốn mỗi lần nhập kho đều có giá nhập đúng — tạm tính theo đơn mua và điều chỉnh khi có hóa đơn — để giá vốn hàng xuất và giá trị tồn kho phản ánh đúng chi phí thực tế.

**Acceptance criteria**

1. **Giá tạm tính theo PO** — *Given* dòng PO 10 Thùng × 480.000 đ, CK 5%, Thùng = 48 Hộp, *When* quét nhận 1 kiện 48 Hộp, *Then* đơn giá vốn = 480.000 × 0,95 ÷ 48 = **9.500 đ/Hộp**, giá trị 456.000 đ. VAT không tính vào giá nhập.
2. **Nhập không theo PO** — Phiếu nhập loại *Khác* bắt buộc có đơn giá (mặc định giá BQ hiện tại, sửa được). Người không có quyền xem giá vốn thì trường bị ẩn và hệ thống dùng giá BQ hiện tại.
3. **Điều chỉnh theo hóa đơn mua** — Khi HĐ mua `POSTED` (US-142), chênh lệch = (giá HĐ quy về ĐVT cơ sở − giá tạm tính) × SL có HĐ. Chênh lệch được ghi thành giao dịch điều chỉnh giá trị **tại ngày nhập kho gốc**, và giá vốn được tính lại từ ngày đó (US-151 AC 4). Nếu ngày nhập thuộc kỳ đã khóa thì ghi vào ngày đầu tiên của kỳ chưa khóa.
4. **Tồn đầu kỳ** — File tồn đầu kỳ (US-036) có thêm cột *Đơn giá vốn* bắt buộc (≥ 0). Giá BQ đầu kỳ của item = Σ giá trị ÷ Σ SL.
5. **Giá 0** — Nhập kho với đơn giá 0 thì ghi nhận được nhưng hiện cảnh báo, và xuất hiện trong báo cáo "Hàng nhập chưa có giá".
6. **Tra cứu** — Màn kiện và màn phiếu nhập hiển thị đơn giá vốn khi nhập (với người có quyền xem giá vốn).

**Ngoài phạm vi:** phân bổ chi phí mua (vận chuyển, bảo hiểm, thuế nhập khẩu) vào giá nhập — **R2** (Q-29, v0.4).

---

## US-151 — Tính giá xuất bình quân gia quyền di động

| Thuộc tính | Giá trị |
|---|---|
| Epic | E16 · Vai trò: Hệ thống; ACC · Must / **L** |
| Phụ thuộc | US-150, E10 sổ giao dịch |
| Truy vết | C16.2 · F-53 · DC-04 |

**Phát biểu:** Là **Kế toán**, tôi muốn mọi giao dịch xuất kho có giá vốn ngay tại thời điểm xuất theo bình quân gia quyền di động, để biết lãi gộp từng đơn hàng mà không phải chờ cuối tháng.

**Acceptance criteria**

1. **Tính ngay** — Mỗi giao dịch xuất (bán, nội bộ, hủy, kiểm kê thiếu, thất lạc) ghi giá vốn theo công thức ở phần Mô hình, trong cùng transaction với giao dịch kho (D-04).
2. **Phạm vi item × doanh nghiệp** — Mọi kho của doanh nghiệp có cùng giá BQ cho một item; chuyển kho không làm đổi giá BQ.
3. **Ví dụ kiểm thử** — Chạy đúng ví dụ ở phần Mô hình: sau nhập BQ = 11.000; xuất 150 Hộp có giá vốn 1.650.000 đ.
4. **Ghi lùi ngày & tính lại** — Khi có giao dịch có thời điểm nghiệp vụ sớm hơn giao dịch mới nhất của item (phiếu nhập ghi ngày chứng từ cũ, điều chỉnh theo HĐ mua, hủy chứng từ), hệ thống **tính lại** giá BQ và giá vốn của mọi giao dịch sau thời điểm đó: cập nhật giá vốn trên sổ giao dịch, phiếu giao, báo cáo lãi gộp. Item đang tính lại được đánh dấu "Đang tính lại giá vốn". *Assumption NFR:* xong trong 1 phút cho item có 10.000 giao dịch.
5. **Hủy chứng từ** — Hủy phiếu nhập/HĐ mua đã ảnh hưởng giá vốn thì tính lại như AC 4.
6. **Không lùi vào kỳ khóa** — Mọi tính lại dừng ở ranh giới kỳ đã khóa; không giao dịch nào trong kỳ đã khóa bị đổi giá trị (R-11).
7. **Xuất không được ghi lùi ngày** — Giao dịch xuất luôn mang thời điểm thực hiện thực tế (quét). Chỉ nhập, điều chỉnh giá trị và hủy chứng từ mới có thể tác động quá khứ.
8. **Tồn âm tạm thời khi tính lại** — Nếu khi tính lại, SL tồn của item tại một thời điểm bị âm (do chứng từ nhập bị hủy), hệ thống dùng giá BQ gần nhất trước đó cho các giao dịch xuất trong khoảng âm và đưa item vào báo cáo cảnh báo cho ACC.
9. **Tính lại thủ công** — ACC chạy được *Tính lại giá vốn* cho một kỳ chưa khóa (một item, một nhóm hàng hoặc tất cả), có nhật ký thời điểm và người chạy. *Should.*
10. **Bảng kê giá vốn** — Báo cáo giá vốn hàng xuất theo chứng từ: ngày, chứng từ, item, SL, đơn giá vốn, giá trị, loại xuất; lọc theo kỳ, kho, loại.

---

## US-152 — Nhập–Xuất–Tồn có giá trị & giá trị tồn kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E16 · Vai trò: ACC, WHM (SL), người có quyền xem giá vốn (giá trị) · Must / M |
| Phụ thuộc | US-151, US-092 |
| Truy vết | C16.3 · F-54 · O5, O7 |

**Phát biểu:** Là **Kế toán**, tôi muốn báo cáo Nhập–Xuất–Tồn có cả số lượng và giá trị, và xem giá trị tồn kho tại một thời điểm, để đối chiếu với sổ sách và lập báo cáo quản trị.

**Acceptance criteria**

1. **NXT có giá trị** — Báo cáo US-092 có thêm cột giá trị cho Đầu kỳ, Nhập, Xuất, Cuối kỳ; theo item × kho; lọc nhóm hàng, kho, chi nhánh. Quy tắc tính Nhập/Xuất theo kho giữ nguyên bảng quy tắc ở E10 (chuyển kho tính xuất ở kho đi, nhập ở kho đến, cùng giá trị).
2. **Chốt sổ tháng** — Bản chốt sổ tháng (US-092) lưu cả SL và giá trị cuối kỳ. Sau khi tính lại giá vốn (US-151 AC 4) trong kỳ chưa khóa, bản chốt của các tháng bị ảnh hưởng được tính lại.
3. **Giá trị tồn tại thời điểm** — Màn *Giá trị tồn kho* tại ngày chọn: item, nhóm hàng, kho, SL, giá BQ, giá trị. Giá trị theo kho = SL tại kho × giá BQ của item.
4. **Khớp số** — Tổng giá trị cuối kỳ của NXT (mọi kho) = tổng giá trị tồn tại ngày cuối kỳ. Chênh lệch do làm tròn (nếu có) hiển thị ở một dòng riêng "Chênh lệch làm tròn".
5. **Phân quyền** — Cột giá trị ẩn với người không có quyền "Xem giá vốn & lãi gộp" (US-005 AC 9); WHM vẫn dùng báo cáo phần số lượng.
6. Xuất Excel (US-093).

---

## US-153 — Khóa sổ kỳ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E16 · Vai trò: ACC · Must / S |
| Phụ thuộc | US-151, US-008 (năm tài chính) |
| Truy vết | C16.4 · F-54 · R-11 · trả lời Q-19 |

**Phát biểu:** Là **Kế toán**, tôi muốn khóa sổ từng tháng sau khi đã đối chiếu, để số liệu kỳ đã báo cáo không bị thay đổi bởi chứng từ ghi lùi ngày.

**Acceptance criteria**

1. **Khóa tuần tự** — Chỉ khóa được tháng N khi tháng N−1 đã khóa (trừ tháng đầu tiên kể từ Ngày bắt đầu sử dụng).
2. **Kiểm tra trước khi khóa** — Hiển thị danh sách chứng từ còn `DRAFT` / chờ duyệt / `ISSUE_FAILED` có ngày trong kỳ và các item đang tính lại giá vốn. Còn item đang tính lại thì không khóa được; chứng từ dở dang chỉ cảnh báo, sau khi khóa chúng không ghi sổ được với ngày trong kỳ.
3. **Hiệu lực** — Sau khi khóa: không tạo, sửa, hủy, ghi sổ, phát hành bất kỳ chứng từ nào (kho, bán hàng, hóa đơn, công nợ) có ngày ≤ ngày cuối kỳ đã khóa; thông báo "Kỳ 10/2026 đã khóa sổ" (R-11).
4. **Mở khóa** — Người có quyền "Mở khóa sổ kỳ" mở được **kỳ khóa gần nhất**, bắt buộc lý do; ACC nhận thông báo; thao tác ghi audit. Mở khóa tháng N thì mọi tháng sau N cũng phải đang mở.
5. **Không ảnh hưởng thao tác hiện tại** — Giao dịch quét ở kho luôn mang ngày hiện tại nên không bị chặn bởi khóa sổ kỳ trước.
