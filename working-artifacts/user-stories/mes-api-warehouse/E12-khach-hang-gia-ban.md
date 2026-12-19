# E12 — Khách hàng & giá bán (Phân hệ Bán hàng) *(v0.2)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ **không có** bán hàng (chỉ có `ISSUE_TO_CRM` và API cho CRM). Mọi story ở đây là **future-state**, độ tin cậy *Inferred*, dựa trên yêu cầu bổ sung của khách hàng và thông lệ phần mềm bán hàng – phân phối tại Việt Nam.

---

## US-110 — Quản lý khách hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E12 Khách hàng & giá bán |
| Vai trò | SAL, SAM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-005 (phạm vi dữ liệu), US-010 (chi nhánh) |
| Truy vết | C12.1 · F-39 · O6, O7 |
| Trạng thái | Draft |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn lưu thông tin khách hàng gồm địa chỉ giao hàng, thông tin xuất hóa đơn và hạn mức công nợ, để lập đơn nhanh, xuất hóa đơn đúng và không bán vượt mức rủi ro cho phép.

**Định nghĩa màn hình — Khách hàng**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa | Sửa được |
|---|---|---|---|---|---|
| Mã KH | Text ≤ 30 | ✔ | Sinh theo US-003, cho sửa trước khi lưu | Duy nhất | Không sau khi lưu |
| Loại KH | Doanh nghiệp / Cá nhân | ✔ | Doanh nghiệp | — | ✔ |
| Tên KH | Text ≤ 200 | ✔ | — | — | ✔ |
| Mã số thuế | Text | Bắt buộc nếu Doanh nghiệp | — | 10 hoặc 13 chữ số. Trùng KH khác thì **cảnh báo** nhưng vẫn cho lưu (nhiều điểm giao của cùng một công ty) | ✔ |
| Tên & địa chỉ xuất hóa đơn | Text | Bắt buộc nếu Doanh nghiệp | = Tên KH | Dùng trên hóa đơn (US-123) | ✔ |
| Email nhận hóa đơn điện tử | Email, nhiều | | — | — | ✔ |
| Điện thoại | Text ≤ 15 | ✔ | — | — | ✔ |
| Người liên hệ | Bảng: tên, chức vụ, điện thoại, email | | — | — | ✔ |
| Địa chỉ giao hàng | Bảng: tên điểm giao, địa chỉ, tỉnh/thành, người nhận, điện thoại, mặc định | | — | Đúng một dòng mặc định nếu có dòng | ✔ |
| Nhóm KH | Chọn | ✔ | "Khách lẻ" | Kéo theo bảng giá, số ngày nợ, hạn mức mặc định của nhóm | ✔ |
| NV phụ trách | Chọn người dùng có vai trò bán hàng | ✔ | Người tạo | Dùng cho phạm vi dữ liệu "Của tôi" | ✔ (SAM) |
| Chi nhánh phụ trách | Chọn | ✔ | Chi nhánh của người tạo | Dùng cho phạm vi "Chi nhánh" | ✔ (SAM) |
| Bảng giá riêng | Chọn (US-112) | | — | Ưu tiên cao nhất khi lấy giá | ✔ (SAM) |
| Số ngày được nợ | Số nguyên ≥ 0 | ✔ | Theo nhóm | Hạn thanh toán = ngày hóa đơn + số ngày nợ | ✔ (SAM) |
| Hạn mức công nợ | Tiền ≥ 0 hoặc trống | | Theo nhóm | **Trống = không giới hạn**; 0 = không cho nợ | ✔ (SAM) |
| Trạng thái | Hoạt động / Chặn bán / Ngừng | ✔ | Hoạt động | — | ✔ (SAM) |
| Dư nợ hiện tại, Nợ quá hạn | Chỉ đọc | — | Từ US-140 | — | — |

**Nhóm KH** (danh mục đơn giản, SAM quản lý): Mã, Tên, Bảng giá mặc định, Số ngày nợ mặc định, Hạn mức mặc định, Trạng thái. Có sẵn nhóm "Khách lẻ" khi khởi tạo hệ thống (US-007).

**Acceptance criteria**

1. **Tạo** — *Given* nhập đủ trường bắt buộc, *When* lưu, *Then* KH dùng được ngay trên đơn bán.
2. **Trùng mã** — báo "Mã khách hàng đã tồn tại", không lưu.
3. **Trùng MST** — hiện cảnh báo "MST đã dùng cho KH: …" kèm nút *Vẫn lưu* / *Mở KH đã có*.
4. **Kế thừa từ nhóm** — Đổi nhóm KH thì hệ thống hỏi có áp số ngày nợ, hạn mức, bảng giá mặc định của nhóm mới không; không tự ghi đè giá trị đã sửa tay.
5. **Chặn bán** — KH `Chặn bán` không tạo được đơn bán mới; đơn đã duyệt vẫn giao và xuất hóa đơn được. KH `Ngừng` không chọn được ở mọi chứng từ mới.
6. **Phạm vi dữ liệu** — Người có phạm vi "Của tôi" chỉ thấy KH mình phụ trách; "Chi nhánh" thấy KH thuộc chi nhánh mình; "Toàn công ty" thấy tất cả (US-005).
7. **Quyền sửa điều khoản** — Số ngày nợ, hạn mức, bảng giá riêng, NV phụ trách chỉ sửa được bởi người có quyền *Sửa* ở chức năng "Điều khoản khách hàng" (mặc định SAM). Thay đổi được ghi audit.
8. **Không xóa** — KH đã có chứng từ chỉ ngừng được (D-03).
9. **Import** — Import danh sách KH từ Excel theo mẫu, nguyên tắc "tất cả hoặc không" (R-04), báo lỗi theo dòng. *Should* — cần cho go-live.

**Ngoài phạm vi:** tự tra cứu thông tin theo MST từ cổng thuế (R2), gộp hai KH trùng, phân cấp KH cha–con.

---

## US-111 — Lịch sử mua hàng & chăm sóc khách hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E12 · Vai trò: SAL, SAM · Should / M |
| Phụ thuộc | US-110, US-120, US-123, US-140 |
| Truy vết | C12.2 · F-40 · yêu cầu "lịch sử mua hàng và chăm sóc khách hàng" |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn xem toàn bộ lịch sử giao dịch và ghi lại các lần chăm sóc một khách hàng, để tư vấn đúng nhu cầu và không bỏ sót việc cần theo dõi.

**Màn chi tiết KH — các tab**

| Tab | Nội dung |
|---|---|
| Tổng quan | Doanh số 12 tháng gần nhất (biểu đồ theo tháng), số đơn, giá trị đơn trung bình, ngày mua gần nhất, 10 mặt hàng mua nhiều nhất, dư nợ, nợ quá hạn |
| Đơn hàng | Danh sách đơn bán của KH (US-120), lọc theo trạng thái, khoảng ngày |
| Hóa đơn & công nợ | Hóa đơn, phiếu thu, số còn nợ từng hóa đơn (US-140, US-141) |
| Hoạt động | Dòng thời gian các hoạt động chăm sóc và lịch hẹn |

**Hoạt động chăm sóc:** Loại (Gọi điện, Gặp mặt, Email, Tin nhắn, Khác), Thời điểm, Nội dung, Kết quả, Người thực hiện (mặc định người tạo).
**Lịch hẹn / việc cần làm:** Tiêu đề, Ngày giờ nhắc, Người được giao, Trạng thái (Chưa làm / Đã xong / Hủy).

**Acceptance criteria**

1. Số liệu tab *Tổng quan* tính từ hóa đơn đã phát hành, trừ hàng bán trả lại; giá trị theo tiền tệ hạch toán.
2. Thêm, sửa hoạt động của chính mình trong 24 giờ; sau đó chỉ đọc. Không xóa được hoạt động của người khác.
3. Đến giờ nhắc, người được giao nhận thông báo in-app (US-102, EV-15). Việc quá hạn mà chưa đóng thì hiện đỏ trong danh sách "Việc của tôi".
4. Báo cáo **KH lâu chưa mua**: liệt kê KH đang hoạt động không có đơn trong N ngày (N nhập được, mặc định 60), kèm NV phụ trách, ngày mua gần nhất, doanh số 12 tháng. Xuất Excel.
5. Phạm vi dữ liệu theo US-110 AC 6.

**Ngoài phạm vi:** chiến dịch marketing, gửi email/SMS hàng loạt, cơ hội bán hàng (pipeline), điểm tích lũy.

---

## US-112 — Template bảng giá bán

| Thuộc tính | Giá trị |
|---|---|
| Epic | E12 · Vai trò: SAM (lập), SAL (tra cứu) · Must / M |
| Phụ thuộc | US-012, US-016, US-110 |
| Truy vết | C12.3 · F-41 · yêu cầu "Cấu hình template giá bán" |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn lập các bảng giá theo đối tượng khách hàng, theo bậc số lượng và có thời hạn hiệu lực, để nhân viên bán hàng luôn lấy đúng giá mà không phải tra cứu thủ công.

**Định nghĩa màn hình — Bảng giá**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Mã, Tên bảng giá | Text | ✔ | — | Mã duy nhất |
| Tiền tệ | Chọn | ✔ | Tiền tệ hạch toán | R1 chỉ VND (Q-22) |
| Giá đã gồm VAT | Có / Không | ✔ | Theo US-008 | — |
| Hiệu lực từ / đến | Ngày | Từ: ✔ | Hôm nay / trống | Đến ≥ Từ; trống = vô thời hạn |
| Áp dụng cho | Tất cả KH / Nhóm KH (chọn nhiều) / KH cụ thể (chọn nhiều) | ✔ | Tất cả KH | — |
| Chi nhánh áp dụng | Tất cả / chọn nhiều | ✔ | Tất cả | — |
| Trạng thái | Nháp / Hoạt động / Ngừng | ✔ | Nháp | Chỉ bảng `Hoạt động` được dùng |
| **Dòng giá** | Item · ĐVT · SL từ · Đơn giá | ≥ 1 dòng | SL từ = 1 | Đơn giá ≥ 0; không trùng (Item, ĐVT, SL từ); ĐVT phải *Dùng khi bán* |

**Quy tắc lấy giá** — khi lập dòng đơn cho KH *X*, ngày đơn *D*, chi nhánh *B*, item *I*, ĐVT *U*, số lượng *Q*:

| Thứ tự | Nguồn giá |
|---|---|
| 1 | Bảng giá riêng trên hồ sơ KH, hoặc bảng giá có "Áp dụng cho" chứa KH *X* |
| 2 | Bảng giá áp dụng cho nhóm của KH *X* |
| 3 | Bảng giá áp dụng cho Tất cả KH |
| 4 | Giá bán mặc định của item × hệ số ĐVT (US-012) |

- Chỉ xét bảng giá `Hoạt động`, có hiệu lực tại ngày *D* và áp dụng cho chi nhánh *B*.
- Trong một bảng: lấy dòng (I, U) có *SL từ* lớn nhất mà ≤ *Q*. Nếu bảng có item *I* nhưng không có dòng ĐVT *U* thì lấy dòng ĐVT cơ sở × hệ số.
- Bảng ở một cấp không có item *I* thì xuống cấp tiếp theo.
- Nhiều bảng cùng cấp cùng khớp thì lấy bảng có *Hiệu lực từ* gần ngày *D* nhất.

**Ví dụ:** KH thuộc nhóm "Đại lý cấp 1". Bảng *Đại lý cấp 1* có Sữa 180 ml: Thùng, SL từ 1 = 300.000 đ; SL từ 10 = 290.000 đ. Đơn 12 Thùng → giá 290.000 đ/Thùng (nguồn: bảng *Đại lý cấp 1*, bậc ≥ 10).

**Acceptance criteria**

1. **Áp giá trên đơn** — Theo quy tắc trên; dòng đơn hiển thị nguồn giá (tên bảng giá, bậc). Đổi SL qua ngưỡng bậc thì giá tự cập nhật, trừ khi người dùng đã sửa giá tay.
2. **Giá lưu trên đơn** — Sửa hoặc ngừng bảng giá không làm đổi đơn đã lập.
3. **Sao chép** — Tạo bảng giá mới từ một bảng có sẵn.
4. **Điều chỉnh hàng loạt** — Chọn nhiều dòng (hoặc cả bảng, hoặc theo nhóm hàng), tăng/giảm theo % hoặc số tiền, làm tròn tới 1 / 100 / 1.000 đ.
5. **Excel** — Xuất và nhập dòng giá bằng Excel; nhập theo nguyên tắc "tất cả hoặc không" (R-04), báo lỗi theo dòng.
6. **Dưới giá tối thiểu** — Dòng có đơn giá (quy về ĐVT cơ sở) thấp hơn giá bán tối thiểu của item thì cảnh báo khi lưu bảng giá; vẫn lưu được.
7. **Chồng lấn** — Hai bảng `Hoạt động` cùng cấp, cùng đối tượng, cùng chi nhánh, có khoảng hiệu lực giao nhau thì cảnh báo khi kích hoạt.
8. **Tra giá** — Công cụ tra giá: chọn KH, item, ĐVT, SL, ngày → hiển thị giá áp dụng và nguồn. SAL dùng được.
9. **Giá gồm/chưa gồm VAT** — Đơn bán lấy giá từ bảng "đã gồm VAT" thì tách ngược giá chưa thuế = giá ÷ (1 + thuế suất), làm tròn theo CA-12.

**Ngoài phạm vi:** bảng giá theo ngoại tệ (Q-22: R2), giá theo công thức (giá vốn + %), giá theo khung giờ.

---

## US-113 — Chính sách chiết khấu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E12 · Vai trò: SAM · Should / M |
| Phụ thuộc | US-112, US-005 (quyền chiết khấu tay) |
| Truy vết | C12.4 · F-42 · yêu cầu "chính sách chiết khấu" |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn cấu hình chiết khấu theo mặt hàng, khách hàng và giá trị đơn, để chiết khấu được áp tự động và thống nhất thay vì mỗi nhân viên tự tính.

**Định nghĩa màn hình — Chính sách chiết khấu**

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Mã, Tên | Text | ✔ | — |
| Loại | CK theo dòng hàng / CK theo tổng đơn | ✔ | — |
| Điều kiện hàng | Tất cả / Nhóm hàng / Item (chọn nhiều) | Với CK dòng | — |
| Điều kiện KH | Tất cả / Nhóm KH / KH (chọn nhiều) | ✔ | — |
| Ngưỡng | SL tối thiểu theo ĐVT (CK dòng) hoặc Giá trị đơn tối thiểu (CK đơn) | | — |
| Mức chiết khấu | % hoặc Số tiền (trên mỗi ĐVT với CK dòng, trên đơn với CK đơn) | ✔ | % trong 0–100 |
| Hiệu lực từ / đến, Chi nhánh, Trạng thái | — | ✔ | Như bảng giá |

**Quy tắc áp chiết khấu**
1. Mỗi dòng nhận **tối đa một** CK dòng tự động: chọn chính sách thỏa điều kiện cho **số tiền chiết khấu lớn nhất**.
2. Mỗi đơn nhận **tối đa một** CK tổng đơn: chính sách thỏa ngưỡng cho số tiền lớn nhất. Tính trên tổng tiền hàng sau CK dòng, trước VAT.
3. **CK tay:** SAL được nhập thêm % CK trên dòng. Nếu tổng % CK của dòng (tự động + tay) vượt mức *Chiết khấu tay tối đa* trong quyền của SAL (US-005) thì đơn phải qua duyệt (US-121).
4. Trên hóa đơn, CK tổng đơn được **phân bổ vào từng dòng theo tỉ lệ giá trị dòng**, để tính đúng VAT khi đơn có nhiều thuế suất.

**Acceptance criteria**

1. *Given* chính sách "Sữa ≥ 10 Thùng giảm 3%" và "Đại lý giảm 2% mọi hàng", *When* đại lý mua 12 Thùng sữa, *Then* dòng nhận 3% (lớn hơn), hiển thị tên chính sách.
2. *Given* CK đơn "Đơn ≥ 20.000.000 đ giảm 1%", tổng sau CK dòng 25.000.000 đ, *Then* CK đơn 250.000 đ.
3. Sửa SL/giá/xóa dòng thì CK được tính lại ngay; CK tay giữ nguyên.
4. CK tay vượt mức cho phép: đơn vẫn lưu được nhưng *Gửi* sẽ chuyển sang duyệt, kèm lý do "Chiết khấu vượt mức".
5. Chính sách hết hiệu lực không áp cho đơn mới; đơn đã lập giữ nguyên CK.
6. Báo cáo tổng chiết khấu theo chính sách, KH, NV bán, kỳ.

**Ngoài phạm vi (R2):** khuyến mãi tặng hàng (mua X tặng Y), CK cộng dồn nhiều chính sách, voucher/mã giảm giá, CK thanh toán sớm.
