# E19 — Số theo dõi xuyên suốt (GLOBAL_NO)

| Field | Value |
|---|---|
| Epic | E19 Truy vết xuyên suốt Báo giá → Đơn bán → Kho → Giao nhận |
| Story | US-189 |
| Phiên bản / Ngày | Draft v0.2 / 2026-12-13 |
| Thay đổi v0.2 | PO xác nhận: **mã chứng từ cũ giữ nguyên**, chỉ thêm GLOBAL_NO; định dạng GLOBAL_NO **chứa ngày giao và mã khách hàng** (đóng Q-189.1, A-189.2 thành quy tắc R6) |
| Trạng thái | **Draft — quy tắc tạm thời do BA đề xuất, chờ PO duyệt** |
| Nguồn | Yêu cầu của PO (2026-12-13): "hệ thống cần GLOBAL_NO đi từ QT-SO-kho giao nhận để có thể tracking từ đầu đến cuối; GLOBAL_NO sẽ đến từ quy tắc sinh mã" |
| Liên quan | US-003 (quy tắc sinh mã), US-184/186 (báo giá, chuyển thành đơn), US-120 (đơn bán), US-130–133 (soạn, đóng gói, giao), US-171–173 (kế hoạch giao, bàn giao), US-123 (hóa đơn), US-125 (trả hàng) |

---

## Khái niệm

**GLOBAL_NO** là một số định danh **của cả giao dịch bán hàng**, sinh một lần ở chứng từ đầu tiên của chuỗi rồi đi theo mọi chứng từ phía sau. Tra một GLOBAL_NO là thấy toàn bộ hành trình: báo giá (mọi phiên bản), đơn bán, soạn hàng, đóng gói, thùng, bàn giao, mã vận đơn, giao xong, hóa đơn, trả hàng.

Mỗi chứng từ **giữ nguyên mã riêng** như hiện nay (BG, DB, DS, DG, GH, HD…), cả chứng từ cũ lẫn chứng từ mới. GLOBAL_NO chỉ là **một trường thêm vào**, không thay và không làm đổi mã chứng từ nào.

```
Báo giá BG2612xxxx (-2, -3)  ─┐
                              ├─► GLOBAL_NO GN261215-KH00012-001 ──► Đơn bán DB2612xxxx (1..n đơn)
Đơn bán tạo thẳng (không BG) ─┘                                 │
                                                                ├─ Kế hoạch giao / chuyến
                                                                ├─ Đợt soạn DS… (gom nhiều GN)
                                                                ├─ Phiếu đóng gói DG… (gom nhiều GN)
                                                                ├─ Thùng SO-…-01 (tem in GN)
                                                                ├─ Phiếu giao GH… / Bàn giao BG-n (gom nhiều GN)
                                                                ├─ Hóa đơn bán HD…
                                                                └─ Phiếu trả hàng TH…
```

---

## Quy tắc sinh mã tạm thời (đề xuất)

**Mẫu:** `GN{yyMMdd ngày giao}-{mã khách hàng}-{STT}`

| Thành phần | Giá trị | Ghi chú |
|---|---|---|
| Tiền tố | `GN` | Chưa trùng tiền tố nào đang dùng (BG, DB, DS, DG, GH, HD, TH, KH…) |
| Ngày giao | `yyMMdd` của **ngày giao dự kiến** lúc sinh số | Báo giá: *Ngày giao dự kiến* của báo giá; đơn tạo thẳng: *Ngày giao dự kiến* của đơn (R10) |
| Mã khách hàng | Mã KH nguyên dạng, ví dụ `KH00012` | Lấy từ danh mục khách hàng, không viết tắt |
| Số thứ tự | 3 chữ số, `001`–`999` | Đếm riêng cho **từng cặp (ngày giao, khách hàng)**; một khách có nhiều giao dịch cùng ngày giao thì tăng dần |
| Phân cách | `-` giữa ngày giao, mã KH và STT | Mã KH có thể dài ngắn khác nhau, dấu `-` giúp đọc và tách được |
| Ví dụ | **`GN261215-KH00012-001`** | Giao dịch đầu tiên của khách `KH00012` giao ngày 15/12/2026 |
| Ví dụ 2 | `GN261215-KH00012-002` | Giao dịch thứ hai của cùng khách, cùng ngày giao |

Cấu hình trên màn quy tắc sinh mã (US-003): thêm loại **Số theo dõi xuyên suốt (GLOBAL_NO)** với hai thành phần mới `{NGAYGIAO}` và `{MAKH}`. ADM được đổi tiền tố, độ dài STT và ký tự phân cách; không bỏ được `{NGAYGIAO}` và `{MAKH}`. Không theo chi nhánh: GLOBAL_NO duy nhất toàn công ty.

---

## US-189 — Gắn và tra cứu GLOBAL_NO xuyên suốt chuỗi bán hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E19 · Vai trò: SAL, SAM, WHM, WHS, ACC · Must / M |
| Phụ thuộc | US-003, US-184, US-186, US-120, US-132, US-133, US-172 |
| Truy vết | Yêu cầu PO 2026-12-13 |

**Phát biểu:** Là **nhân viên bán hàng, quản lý kho hoặc kế toán**, tôi muốn mọi chứng từ của cùng một giao dịch mang chung một số GLOBAL_NO sinh từ quy tắc sinh mã, để tra một số là thấy toàn bộ hành trình từ báo giá đến khi giao nhận xong, không phải dò từng mã chứng từ.

**Điều kiện tiên quyết**
- Có quy tắc sinh mã `GLOBAL_NO` (mặc định như bảng trên, US-003 AC 5).

### Quy tắc gắn GLOBAL_NO

| # | Tình huống | GLOBAL_NO |
|---|---|---|
| R1 | Lập báo giá mới (phiên bản đầu) | **Sinh mới** theo quy tắc |
| R2 | Tạo phiên bản mới của báo giá (`-2`, `-3`) | **Giữ nguyên** của phiên bản trước |
| R3 | Sao chép báo giá hết hạn thành báo giá mới (US-186 AC 4) | **Giữ nguyên** *(A-189.1)* |
| R4 | Chuyển báo giá thành đơn bán, toàn bộ hoặc một phần (US-186) | Đơn **kế thừa** GLOBAL_NO của báo giá; nhiều đơn từ một báo giá dùng chung một số |
| R5 | Tạo đơn bán trực tiếp, không từ báo giá | **Sinh mới** khi lưu đơn lần đầu |
| R6 | Đổi khách hàng trên đơn (bỏ liên kết báo giá, US-186 AC 3) | **Sinh mới** cho đơn đó, theo mã khách hàng mới |
| R7 | Chứng từ sinh từ một đơn: kế hoạch giao, thùng, phiếu giao, dòng bàn giao, hóa đơn bán, phiếu trả hàng | **Kế thừa** từ đơn |
| R8 | Chứng từ gom nhiều đơn: đợt soạn, phiếu đóng gói, biên bản bàn giao | Không có GLOBAL_NO riêng; **hiện GLOBAL_NO trên từng dòng đơn** |
| R9 | Hủy chứng từ | GLOBAL_NO **không cấp lại** cho giao dịch khác; số đã sinh không bao giờ dùng lại |
| R10 | Báo giá chưa nhập *Ngày giao dự kiến* | Chưa sinh; sinh khi báo giá được lưu có ngày giao, hoặc khi chuyển thành đơn (dùng ngày giao của đơn) *(A-189.5)* |
| R11 | Đổi ngày giao sau khi đã có GLOBAL_NO (sửa báo giá/đơn, hoãn giao, tách nhiều lần giao) | **Giữ nguyên** số; ngày trong số là ngày giao dự kiến lúc sinh, không phải ngày giao thực tế *(A-189.6)* |
| R12 | Mã chứng từ | Mọi mã chứng từ (BG, DB, DS, DG, GH, HD, TH…) **giữ nguyên**, kể cả chứng từ đã có trước khi bật GLOBAL_NO |

### Acceptance criteria

1. **Sinh từ quy tắc**
   *Given* quy tắc `GLOBAL_NO` = `GN{yyMMdd ngày giao}-{mã KH}-{STT 3}`,
   *When* lập báo giá cho khách `KH00012` với ngày giao dự kiến 15/12/2026, và đây là giao dịch đầu tiên của khách này cho ngày giao đó,
   *Then* báo giá có GLOBAL_NO `GN261215-KH00012-001`; mã báo giá `BG26120005` vẫn sinh như cũ.

2. **Số thứ tự theo khách và ngày giao**
   *Given* đã có `GN261215-KH00012-001`,
   *When* tạo giao dịch khác cho `KH00012` cùng ngày giao 15/12/2026, và một giao dịch cho `KH00020` cùng ngày,
   *Then* hai giao dịch nhận `GN261215-KH00012-002` và `GN261215-KH00020-001`; hai người lưu cùng lúc không nhận trùng số (như US-003 AC 2).

3. **Đi theo phiên bản báo giá**
   *Given* báo giá `BG26120005` có GLOBAL_NO `GN261215-KH00012-001`,
   *When* tạo phiên bản `BG26120005-2`, kể cả khi phiên bản mới đổi ngày giao,
   *Then* phiên bản mới vẫn mang `GN261215-KH00012-001`.

4. **Báo giá sang đơn**
   *Given* báo giá có GLOBAL_NO `GN261215-KH00012-001`,
   *When* chuyển một phần thành đơn `DB26120060` rồi chuyển phần còn lại thành đơn `DB26120071` giao ngày 18/12,
   *Then* cả hai đơn mang `GN261215-KH00012-001`; mã đơn giữ nguyên `DB…`.

4b. **Báo giá chưa có ngày giao**
   *Given* báo giá chưa nhập ngày giao dự kiến,
   *Then* báo giá chưa có GLOBAL_NO và hiện "Chưa có — cần ngày giao dự kiến";
   *When* nhập ngày giao rồi lưu, hoặc chuyển thành đơn,
   *Then* GLOBAL_NO được sinh theo ngày giao đó.

5. **Đơn tạo thẳng**
   *When* SAL tạo đơn không từ báo giá cho khách `KH00030`, ngày giao 16/12/2026, và lưu lần đầu,
   *Then* đơn được sinh `GN261216-KH00030-001` (hoặc STT tiếp theo); sửa đơn, đổi ngày giao hay gửi duyệt không đổi số.

5b. **Đổi khách hàng**
   *When* đổi khách trên đơn từ `KH00012` sang `KH00040`,
   *Then* đơn nhận GLOBAL_NO mới theo `KH00040`; số cũ không cấp lại cho ai.

6. **Đi theo kho và giao nhận**
   *Given* đơn mang `GN261215-KH00012-001`,
   *When* đơn được lập kế hoạch giao, soạn, đóng thùng, bàn giao, xuất hóa đơn hoặc trả hàng,
   *Then* kế hoạch giao, từng thùng, phiếu giao, dòng bàn giao, hóa đơn và phiếu trả hàng mang `GN261215-KH00012-001`; mã của từng chứng từ không đổi.

7. **In trên giấy tờ**
   GLOBAL_NO được in trên: báo giá, phiếu đơn bán, tem thùng (dạng chữ, cạnh mã thùng), phiếu đóng gói của đơn, danh sách phiếu đóng gói (cột mới), phiếu giao hàng, biên bản bàn giao (cột mới), hóa đơn bán.

8. **Tra cứu từ đầu đến cuối**
   *Given* người dùng có quyền xem đơn bán,
   *When* nhập hoặc quét `GN261215-KH00012-001` vào ô tìm kiếm "Theo dõi giao dịch",
   *Then* hệ thống hiện dòng thời gian theo thứ tự thời gian, mỗi mốc có mã chứng từ, trạng thái, người thực hiện, thời điểm và liên kết mở chứng từ:
   báo giá (các phiên bản) → đơn bán (tạo, duyệt) → kế hoạch giao/chuyến → đợt soạn → đóng gói (số thùng) → bàn giao (nhà vận chuyển, mã vận đơn) → giao xong → hóa đơn → trả hàng (nếu có).

9. **Tìm theo GLOBAL_NO ở danh sách**
   Các danh sách Báo giá, Đơn hàng, Phiếu giao hàng, Hóa đơn bán, Theo dõi giao hàng tìm được theo GLOBAL_NO và có cột GLOBAL_NO.

10. **Không sửa tay**
   GLOBAL_NO chỉ đọc trên mọi màn hình và API; không có thao tác nhập hoặc sửa.

11. **Số không tồn tại**
    *When* tra một GLOBAL_NO không có,
    *Then* báo "Không tìm thấy giao dịch <số>".

12. **Phạm vi dữ liệu**
    Dòng thời gian chỉ hiện chứng từ người dùng được xem theo phạm vi dữ liệu và kho được phân quyền (US-005); mốc không được xem hiện là "Có chứng từ ngoài phạm vi của bạn" và không có liên kết.

13. **Dữ liệu đã có**
    Khi bật tính năng, **mọi mã chứng từ cũ giữ nguyên**; chỉ gán bù trường GLOBAL_NO:
    - Đơn có liên kết báo giá nhận GLOBAL_NO của báo giá.
    - Báo giá và đơn còn lại sinh số theo **ngày giao dự kiến** và **mã khách hàng** của chính chứng từ; chứng từ không có ngày giao dùng ngày tạo. STT cấp theo thứ tự ngày tạo.
    - Chứng từ phía sau kế thừa từ đơn.
    - Việc gán bù chạy một lần và ghi nhật ký thao tác.

### Ngoài phạm vi

| ID | Nội dung |
|---|---|
| OOS-189.1 | Quét GLOBAL_NO trên PDA để thao tác kho (PDA vẫn quét mã phiếu, mã thùng, mã kiện như hiện nay) |
| OOS-189.2 | Gửi GLOBAL_NO cho hệ thống của nhà vận chuyển hoặc hóa đơn điện tử |
| OOS-189.3 | Đổi công thức mã vận đơn: vẫn là `mã đơn-mã nhà vận chuyển` *(xem Q-189.2)* |
| OOS-189.4 | Gắn GLOBAL_NO cho chuỗi mua hàng và nhập kho (PO, phiếu nhập) |
| OOS-189.5 | Gộp hoặc tách GLOBAL_NO giữa các giao dịch |

### Yêu cầu phi chức năng

| Mục | Yêu cầu |
|---|---|
| Duy nhất | GLOBAL_NO duy nhất toàn hệ thống; ràng buộc ở CSDL |
| Hiệu năng | Tra dòng thời gian một GLOBAL_NO: TBD — PO xác nhận ngưỡng |
| Nhật ký | Việc sinh GLOBAL_NO và gán bù ghi vào nhật ký thao tác |

### Giả định cần PO xác nhận

| ID | Giả định | Ảnh hưởng nếu sai |
|---|---|---|
| A-189.1 | Sao chép báo giá hết hạn thành báo giá mới vẫn là **cùng giao dịch**, giữ GLOBAL_NO | Nếu PO coi là giao dịch mới thì sinh số mới ở R3 |
| ~~A-189.2~~ | Đã chốt v0.2: đổi khách hàng → sinh số mới (R6), vì mã KH nằm trong GLOBAL_NO | — |
| A-189.3 | Chuỗi bắt đầu từ báo giá; lead và cơ hội (US-180–183) **không** mang GLOBAL_NO | Nếu cần truy về cơ hội thì sinh số từ cơ hội và báo giá kế thừa |
| A-189.4 | Định dạng `GN{yyMMdd}-{mã KH}-{STT 3}` là tạm thời; ADM đổi được tiền tố, độ dài STT, ký tự phân cách; số đã sinh giữ nguyên (US-003 AC 4) | — |
| A-189.5 | Ngày trong GLOBAL_NO là **ngày giao dự kiến**; báo giá chưa có ngày giao thì chưa sinh số (R10) | Nếu PO muốn báo giá luôn có số ngay khi lập thì dùng ngày lập báo giá khi chưa có ngày giao |
| A-189.6 | GLOBAL_NO **không đổi** khi ngày giao thay đổi về sau (R11), để các chứng từ đã in không lệch số | Nếu PO muốn số luôn khớp ngày giao mới thì phải in lại giấy tờ và tem thùng đã in |
| A-189.7 | STT 3 chữ số (tối đa 999 giao dịch / khách / ngày giao) là đủ | Vượt 999 thì từ chối và cảnh báo ADM (như US-003 AC 3) |

### Câu hỏi mở

| ID | Câu hỏi |
|---|---|
| ~~Q-189.1~~ | Đã trả lời v0.2: mã chứng từ giữ nguyên, GLOBAL_NO là trường thêm, định dạng có ngày giao và mã khách hàng |
| Q-189.2 | Mã vận đơn có nên đổi thành `GLOBAL_NO-mã nhà vận chuyển` thay cho `mã đơn-mã nhà vận chuyển`? Khi một báo giá tách thành nhiều đơn, mã theo GLOBAL_NO sẽ trùng giữa các đơn |
| Q-189.3 | Có cần in GLOBAL_NO dạng mã QR trên tem thùng và phiếu giao để khách quét tra cứu không? |

### Kiểm tra INVEST / DoR

| Tiêu chí | Kết quả |
|---|---|
| Độc lập | Đạt — chỉ cần các chứng từ hiện có |
| Thương lượng được | Đạt — R3, R10, R11 để ngỏ cho PO |
| Có giá trị | Đạt — truy vết đầu-cuối một giao dịch |
| Ước lượng được | Đạt — phạm vi rõ: sinh số, kế thừa, in, tra cứu, gán bù |
| Nhỏ | Cỡ M; nếu cần tách: (a) sinh và kế thừa + in giấy tờ, (b) màn tra cứu dòng thời gian, (c) gán bù dữ liệu cũ |
| Kiểm thử được | Đạt — AC 1–13 quan sát được |
