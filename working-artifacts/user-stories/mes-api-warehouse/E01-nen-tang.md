# E01 — Nền tảng (Phân hệ Admin)

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ không có các chức năng này (do gateway/service khác đảm nhận). Mọi story ở đây là **future-state**, độ tin cậy *Inferred*.
> **v0.2:** thêm hồ sơ nhân sự và chi nhánh vào US-001, loại chứng từ mới vào US-003; thêm US-005 (vai trò & ma trận quyền), US-006 (luồng duyệt nhiều cấp), US-007 (khởi tạo hệ thống & bật/tắt phân hệ), US-008 (thông tin doanh nghiệp). *v0.3: bỏ multi-tenant — mỗi doanh nghiệp một bản cài đặt riêng (DC-05).*

---

## US-001 — Quản lý người dùng & hồ sơ nhân sự

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 Nền tảng |
| Vai trò | ADM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-005 (vai trò), US-007 (khởi tạo hệ thống) |
| Truy vết | C0.1, C0.2 · O1–O5 (nền cho mọi story) |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn tạo người dùng và gán vai trò, để mỗi người chỉ làm được các chức năng thuộc trách nhiệm của mình.

**Giả định:**
- Đăng nhập bằng **tài khoản nội bộ** (tên đăng nhập + mật khẩu) — đã xác nhận (Q-08, v0.4).
- Hệ thống được khởi tạo sẵn các vai trò mặc định như README §2 (US-007); ADM tự thêm vai trò ở US-005.
- Một người dùng có thể có nhiều vai trò.

**Điều kiện tiên quyết:** Có tài khoản ADM khởi tạo khi cài đặt.

**Định nghĩa màn hình — Người dùng (Web)**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra | Sửa được |
|---|---|---|---|---|---|
| Tên đăng nhập | Text 3–50 | ✔ | — | Duy nhất, chỉ chữ/số/`._-` | Không sau khi tạo |
| Họ tên | Text ≤ 100 | ✔ | — | — | ✔ |
| Email | Email | ✔ | — | Đúng định dạng, duy nhất | ✔ |
| Mã nhân viên | Text ≤ 20 | | — | Duy nhất nếu nhập | ✔ |
| Số điện thoại | Text ≤ 15 | | — | Chỉ số, `+`, khoảng trắng | ✔ |
| Chức danh | Text ≤ 100 | | — | — | ✔ |
| Phòng ban | Chọn (danh mục đơn giản) | | — | — | ✔ |
| Chi nhánh làm việc | Chọn (US-010) | ✔ | Chi nhánh chính | Dùng để lọc người duyệt "cùng chi nhánh" (US-006) | ✔ |
| Quản lý trực tiếp | Chọn người dùng | | — | Không chọn chính mình, không tạo vòng | ✔ |
| Vai trò | Chọn nhiều (US-005) | ✔ | — | ≥ 1 vai trò đang hoạt động | ✔ |
| Kho được phép | Chọn nhiều | Xem US-002 | — | — | ✔ |
| Trạng thái | Hoạt động / Khóa | ✔ | Hoạt động | — | ✔ |

**Acceptance criteria**

1. **Tạo người dùng** — *Given* ADM nhập đủ trường hợp lệ, *When* lưu, *Then* người dùng được tạo, nhận email kích hoạt và phải đổi mật khẩu khi đăng nhập lần đầu.
2. **Trùng** — *Given* tên đăng nhập hoặc email đã tồn tại, *When* lưu, *Then* báo lỗi tại trường tương ứng, không tạo bản ghi.
3. **Thiếu vai trò** — *Given* chưa chọn vai trò nào, *When* lưu, *Then* báo "Phải chọn ít nhất một vai trò".
4. **Khóa người dùng** — *Given* người dùng đang đăng nhập, *When* ADM khóa, *Then* phiên làm việc bị chấm dứt ở lần thao tác kế tiếp và người dùng không đăng nhập lại được.
5. **Không tự khóa** — *Given* ADM là quản trị viên hoạt động cuối cùng, *When* tự khóa mình hoặc gỡ vai trò ADM của mình, *Then* hệ thống từ chối.
6. **Hiệu lực quyền** — *Given* vai trò của người dùng thay đổi, *When* người đó thao tác tiếp, *Then* quyền mới có hiệu lực mà không cần đăng nhập lại.
7. **Không xóa** — Người dùng đã từng thao tác chứng từ chỉ khóa được, không xóa được (D-03).
8. **Ma trận quyền** — Quản lý tại US-005 (v0.2: chỉnh được, không còn chỉ đọc).
9. **Quản lý trực tiếp** — Dùng làm người duyệt khi luồng duyệt có bước "Quản lý trực tiếp của người lập" (US-006). Người dùng không có quản lý trực tiếp thì bước đó chuyển sang người dự phòng của bước.

**Ngoài phạm vi:** SSO (Q-08: không làm), xác thực 2 lớp, chính sách độ phức tạp mật khẩu (NFR — chờ chính sách khách hàng).

---

## US-002 — Giới hạn người dùng theo kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM · Must / S |
| Phụ thuộc | US-001, US-010 |
| Truy vết | C0.2 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn gán cho mỗi người dùng danh sách kho được phép, để thủ kho chỉ xem và thao tác trên hàng hóa thuộc kho mình phụ trách.

**Acceptance criteria**

1. *Given* WHK được gán kho K1, *When* mở bất kỳ danh sách chứng từ/tồn kho nào, *Then* chỉ thấy dữ liệu của K1.
2. *Given* WHK được gán K1, *When* quét một kiện đang nằm ở K2, *Then* báo "Kiện thuộc kho K2, bạn không có quyền thao tác".
3. *Given* chứng từ chuyển kho từ K1 sang K2, *Then* người có quyền K1 làm được bước soạn, người có quyền K2 làm được bước nhận.
4. Vai trò WHM/ADM/ACC có tùy chọn "Tất cả kho". Kho tạo mới sau này được tự động bao gồm. *(v0.2: "Tất cả kho" cấu hình được cho bất kỳ vai trò nào ở US-005.)*
5. Người dùng không được gán kho nào (và không có "Tất cả kho") thì không thấy dữ liệu kho nào.
6. *(v0.2)* Có thể gán theo **chi nhánh**: chọn chi nhánh thì được mọi kho thuộc chi nhánh đó, kể cả kho tạo sau.
7. *(v0.2)* Dữ liệu bán hàng (đơn bán, hóa đơn, khách hàng) **không** lọc theo kho mà theo phạm vi dữ liệu của vai trò ở US-005 (Của tôi / Chi nhánh / Toàn công ty).

---

## US-003 — Cấu hình quy tắc sinh mã

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM · Should / S |
| Phụ thuộc | — |
| Truy vết | C0.3 · BR-05 · Hệ thống cũ: `IncrementalVariableClient` |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn cấu hình mẫu mã cho từng loại chứng từ và cho serial kiện, để mã sinh ra theo đúng quy ước của công ty.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Ví dụ / Kiểm tra |
|---|---|---|---|
| Loại đối tượng | Chọn: PO, Phiếu nhập, Yêu cầu chuyển, Phiếu soạn, Phiếu xuất, Lệnh kiểm kê, Kiện; *v0.2:* Khách hàng, Đơn bán, Đợt soạn, Phiếu giao, Hóa đơn bán (số nội bộ), Phiếu trả hàng, Hóa đơn mua, Phiếu thu, Phiếu chi | ✔ | Mỗi loại một cấu hình. Số hóa đơn điện tử do nhà cung cấp HĐĐT cấp, không thuộc cấu hình này |
| Tiền tố | Text ≤ 10 | ✔ | `NK` |
| Thành phần ngày | Không / `yyMM` / `yyMMdd` | ✔ | `yyMMdd` |
| Độ dài số thứ tự | 3–8 | ✔ | 4 |
| Chu kỳ đặt lại số | Không / Ngày / Tháng / Năm | ✔ | Tháng |
| Xem trước | Chỉ đọc | — | `NK2611080001` |

**Acceptance criteria**

*(v0.2)* Tùy chọn thêm mã chi nhánh vào mã (`{CN}`), khi đó mỗi chi nhánh có dãy số riêng.

1. *Given* cấu hình `NK` + `yyMMdd` + 4 + đặt lại theo ngày, *When* tạo phiếu nhập đầu tiên ngày 08/11/2026, *Then* mã là `NK2611080001`.
2. Hai người lưu cùng lúc không bao giờ nhận trùng mã.
3. Khi số thứ tự vượt độ dài, *Then* hệ thống từ chối tạo chứng từ và cảnh báo ADM (không tự cắt số).
4. Đổi cấu hình chỉ áp dụng cho chứng từ tạo sau đó; mã đã sinh giữ nguyên.
5. Mặc định có sẵn cấu hình cho mọi loại, để hệ thống chạy được mà không cần cấu hình thêm.

---

## US-004 — Xem nhật ký thay đổi (audit)

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: WHM, QA, ADM · Must / M |
| Phụ thuộc | — (là hạ tầng cho CA-02) |
| Truy vết | C0.5 · O3 · A-08 |

**Phát biểu:** Là **Quản lý kho**, tôi muốn xem ai đã thay đổi gì và khi nào trên một chứng từ hoặc danh mục, để giải trình khi kiểm toán hoặc điều tra sai lệch.

**Acceptance criteria**

1. Mỗi màn chi tiết (PO, phiếu nhập, kiện, item…) có tab **Lịch sử**: thời điểm, người thực hiện, hành động, trường thay đổi, giá trị trước → sau.
2. Đổi trạng thái được ghi rõ ràng, ví dụ "Chuyển trạng thái INPUTTING → LABELLING", kèm lý do nếu có.
3. Bản ghi audit **không sửa, không xóa được** bởi bất kỳ vai trò nào, kể cả ADM.
4. ADM có màn tra cứu audit toàn hệ thống: lọc theo người dùng, loại đối tượng, khoảng thời gian; xuất Excel.
5. Thao tác bị từ chối vì thiếu quyền cũng được ghi lại (người, thời điểm, chức năng).

**NFR:** Lưu audit **10 năm** (Q-20, v0.4). Ghi audit không làm thao tác chậm thêm quá 100 ms.

---

## US-005 — Vai trò tự định nghĩa & ma trận quyền *(v0.2)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM · Must / M |
| Phụ thuộc | US-007 (vai trò mặc định được nạp khi khởi tạo hệ thống) |
| Truy vết | C0.8 · F-35 · yêu cầu "Cấu hình phân quyền theo vị trí/vai trò" |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn tự tạo vai trò theo vị trí công việc của công ty (kế toán, thủ kho, nhân viên bán hàng…) và chọn quyền cho từng vai trò, để mỗi người chỉ thấy và làm đúng phần việc của mình.

**Định nghĩa màn hình — Vai trò**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Mã vai trò | Text ≤ 30 | ✔ | — | Duy nhất, không sửa sau khi tạo |
| Tên vai trò | Text ≤ 100 | ✔ | — | — |
| Mô tả | Text ≤ 500 | | — | — |
| Phạm vi dữ liệu bán hàng | Của tôi / Chi nhánh / Toàn công ty | ✔ | Của tôi | Áp dụng cho KH, đơn bán, hóa đơn, công nợ |
| Tất cả kho | Có / Không | ✔ | Không | Có → bỏ qua giới hạn kho ở US-002 |
| Trạng thái | Hoạt động / Ngừng | ✔ | Hoạt động | — |

**Ma trận quyền:** hàng là chức năng (nhóm theo phân hệ: Admin, Kho, Bán hàng, Outbound, Công nợ, Giá vốn), cột là hành động **Xem · Tạo · Sửa · Hủy · Duyệt · In · Xuất Excel**. Ô không có nghĩa với chức năng thì bị vô hiệu.

**Quyền đặc biệt** (bật/tắt riêng): Xem giá vốn & lãi gộp · Sửa đơn giá bán trên đơn · Chiết khấu tay tối đa (%) · Bán dưới giá tối thiểu · Nhập kho không theo PO · In lại tem · Mở khóa sổ kỳ · Quản trị người dùng & vai trò.

**Acceptance criteria**

1. **Tạo vai trò** — *Given* ADM nhập mã, tên và tích quyền, *When* lưu, *Then* vai trò dùng được ngay ở US-001.
2. **Sao chép** — ADM tạo vai trò mới bằng cách sao chép một vai trò có sẵn rồi chỉnh.
3. **Quyền phụ thuộc** — Tích bất kỳ hành động nào thì tự tích *Xem* của chức năng đó. Bỏ *Xem* thì bỏ mọi hành động khác của chức năng.
4. **Vai trò mặc định** — Các vai trò nạp sẵn khi khởi tạo hệ thống (README §2) không xóa được và không đổi mã được, nhưng chỉnh quyền được. Có nút *Khôi phục mặc định*.
5. **Nhiều vai trò** — Người dùng có nhiều vai trò thì quyền là **hợp** các vai trò; phạm vi dữ liệu lấy mức **rộng nhất**.
6. **Ngừng vai trò** — *Given* vai trò đang gán cho N người, *When* ngừng, *Then* hiện cảnh báo kèm danh sách. Nếu có người dùng chỉ có duy nhất vai trò này thì từ chối, với thông báo "N người dùng sẽ không còn vai trò nào".
7. **Không tự khóa hệ thống** — Phải luôn còn ít nhất một người dùng hoạt động có quyền *Quản trị người dùng & vai trò*. Thao tác làm mất điều này bị từ chối.
8. **Hiệu lực** — Thay đổi quyền có hiệu lực ở thao tác kế tiếp của người dùng, không cần đăng nhập lại (giống US-001 AC 6).
9. **Ẩn giá vốn** — Người không có quyền *Xem giá vốn & lãi gộp* thì cột giá vốn, giá trị tồn, lãi gộp bị ẩn ở mọi màn hình, báo cáo và file Excel, kể cả khi gọi API trực tiếp.
10. **Audit** — Mọi thay đổi quyền được ghi audit (US-004) theo dạng "Vai trò X: bật Duyệt ở Đơn bán".
11. Xuất ma trận vai trò × quyền ra Excel.

**Ngoài phạm vi:** quyền theo từng trường dữ liệu (field-level) ngoài các quyền đặc biệt ở trên; quyền theo khung giờ.

---

## US-006 — Luồng duyệt nhiều cấp cấu hình được *(v0.2)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM (cấu hình), APR (duyệt) · Must / **L** |
| Phụ thuộc | US-001 (quản lý trực tiếp), US-005 |
| Truy vết | C0.9 · F-36 · DC-07 · thay A-07 · dùng bởi US-022, US-084, US-060 (Hủy hàng), US-121, US-142, US-143 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn cấu hình luồng duyệt nhiều bước cho từng loại chứng từ, có điều kiện theo giá trị, để chứng từ giá trị lớn phải qua đủ cấp có thẩm quyền mà chứng từ nhỏ không bị chậm.

**Loại chứng từ áp dụng (R1):** Đơn mua hàng · Đơn bán hàng (khi có điều kiện kích hoạt ở US-121) · Kết quả kiểm kê · Phiếu xuất loại Hủy hàng · Hóa đơn mua lệch đối chiếu (US-142) · Phiếu chi.

**Định nghĩa màn hình — Luồng duyệt**

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Tên luồng | Text ≤ 100 | ✔ | — |
| Loại chứng từ | Chọn | ✔ | Danh sách ở trên |
| Chi nhánh áp dụng | Tất cả / chọn nhiều | ✔ | — |
| Điều kiện giá trị | Từ (≥) – Đến (<), theo tiền tệ hạch toán | | Để trống = mọi giá trị. Giá trị là tổng sau thuế của chứng từ (kiểm kê: tổng giá trị chênh lệch tuyệt đối) |
| Độ ưu tiên | Số nguyên | ✔ | Dùng khi nhiều luồng cùng khớp |
| Trạng thái | Hoạt động / Ngừng | ✔ | — |
| **Các bước** (bảng) | Thứ tự · Tên bước · Người duyệt · Quy tắc · Hạn xử lý (giờ) | ≥ 1 bước | Người duyệt: *Vai trò* (có thể giới hạn "cùng chi nhánh với chứng từ") / *Người cụ thể* / *Quản lý trực tiếp của người lập*. Quy tắc: *Một người duyệt là đủ* / *Tất cả phải duyệt* |

**Tham số theo loại chứng từ:** "Khi không có luồng nào khớp": **Tự duyệt** (mặc định) / **Không cho gửi**.

**Ví dụ:** Đơn mua hàng: luồng A — giá trị < 50.000.000 đ: 1 bước *Trưởng phòng mua hàng*. Luồng B — ≥ 50.000.000 đ: bước 1 *Trưởng phòng mua hàng*, bước 2 *Giám đốc*.

**Acceptance criteria**

1. **Chọn luồng** — *Given* PO 80.000.000 đ ở chi nhánh HN, *When* gửi duyệt, *Then* hệ thống chọn luồng đang hoạt động khớp loại chứng từ + chi nhánh + điều kiện giá trị, ưu tiên cao nhất (luồng B), và người duyệt bước 1 nhận thông báo.
2. **Không có luồng khớp** — Theo tham số của loại chứng từ: *Tự duyệt* thì chứng từ chuyển thẳng sang trạng thái đã duyệt và lịch sử ghi "Tự duyệt — không có luồng áp dụng"; *Không cho gửi* thì báo "Chưa cấu hình luồng duyệt cho chứng từ này".
3. **Tuần tự** — Bước 2 chỉ mở khi bước 1 đạt. Với quy tắc *Tất cả phải duyệt*, bước đạt khi mọi người duyệt của bước đã duyệt.
4. **Từ chối** — Từ chối ở bất kỳ bước nào thì chứng từ về trạng thái trả lại cho người lập, bắt buộc chọn mã lý do (US-014). Người lập sửa và gửi lại thì luồng chạy lại từ bước 1, chọn lại luồng theo giá trị mới.
5. **Bốn mắt** — Người lập không được duyệt chứng từ của mình ở bất kỳ bước nào. Nếu người lập là người duyệt duy nhất của một bước thì bước đó chuyển cho **Quản trị hệ thống**, và ADM nhận cảnh báo cấu hình.
6. **Cố định luồng khi gửi** — Chứng từ đang duyệt giữ nguyên luồng và danh sách người duyệt tại thời điểm gửi. Sửa hoặc ngừng luồng chỉ áp dụng cho lần gửi sau.
7. **Thu hồi** — Người lập rút lại được chứng từ khi chưa có bước nào duyệt. Chứng từ về trạng thái nháp.
8. **Lịch sử phê duyệt** — Mỗi chứng từ có tab *Phê duyệt*: các bước, người duyệt, kết quả, thời điểm, ý kiến, và đang chờ ai. *(Thay cho `HistoricalApproval` CRUD của hệ thống cũ.)*
9. **Hộp "Chờ tôi duyệt"** — Một danh sách chung cho mọi loại chứng từ, lọc theo loại; mở chứng từ để duyệt/từ chối kèm ý kiến. Duyệt hàng loạt các chứng từ cùng loại: *Should*.
10. **Quá hạn** — Bước quá *Hạn xử lý* thì nhắc người duyệt và người lập (sự kiện EV-14, US-102), nhắc lại mỗi 24 giờ.
11. **Người duyệt bị khóa** — Người duyệt cụ thể bị khóa tài khoản thì bước đó chuyển cho ADM; ADM nhận cảnh báo.
12. **Kiểm tra cấu hình** — Không lưu được hai luồng cùng loại chứng từ, cùng chi nhánh, cùng độ ưu tiên mà khoảng giá trị giao nhau.

**Ngoài phạm vi (R2):** ủy quyền duyệt khi vắng mặt, duyệt song song nhiều nhánh, điều kiện theo trường khác ngoài giá trị và chi nhánh, duyệt qua email.

---

## US-007 — Khởi tạo hệ thống & bật/tắt phân hệ *(v0.3)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM (thường do đội triển khai thực hiện cùng khách hàng) · Must / M |
| Phụ thuộc | — |
| Truy vết | C0.6 · F-33 · DC-05 (v0.3: mỗi doanh nghiệp một bản cài đặt riêng) · R-10 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn thiết lập hệ thống lần đầu sau khi cài đặt — thông tin doanh nghiệp, tài khoản quản trị, dữ liệu mặc định và các phân hệ sẽ dùng — để doanh nghiệp bắt đầu vận hành ngay mà không cần sửa mã nguồn.

**Bối cảnh (DC-05):** mỗi doanh nghiệp có **bản cài đặt và CSDL riêng**, dùng chung một mã nguồn sản phẩm. Một bản cài đặt phục vụ **một doanh nghiệp (một pháp nhân)**; doanh nghiệp có nhiều pháp nhân thì dùng nhiều bản cài đặt (Q-34 — đã xác nhận). Bộ cài đặt phải chạy được cả **on-premise tại khách hàng** lẫn **cloud riêng do nhà cung cấp vận hành** (Q-26 — đã xác nhận). Khác biệt giữa các khách hàng chỉ được thể hiện bằng cấu hình (R-10).

**Luồng — Trình hướng dẫn thiết lập lần đầu** (chỉ xuất hiện khi CSDL chưa được khởi tạo)
1. **Doanh nghiệp:** tên, MST, địa chỉ, điện thoại, email, tiền tệ hạch toán, múi giờ, ngày bắt đầu sử dụng (các trường của US-008).
2. **Chi nhánh chính:** mã, tên, địa chỉ (mặc định lấy từ bước 1).
3. **Tài khoản quản trị đầu tiên:** tên đăng nhập, họ tên, email, mật khẩu.
4. **Phân hệ sử dụng:** chọn các phân hệ bật (bảng dưới).
5. **Xác nhận:** hệ thống nạp dữ liệu mặc định và đăng nhập bằng tài khoản quản trị vừa tạo.

**Phân hệ bật/tắt được**

| Phân hệ | Bắt buộc | Phụ thuộc | Ghi chú |
|---|---|---|---|
| Admin, Kho (E01–E11), Giá vốn (E16) | Luôn bật | — | Giá vốn luôn được tính từ giao dịch đầu tiên để không phải dựng lại sau (D-06); nếu doanh nghiệp không cần thì chỉ ẩn màn hình/báo cáo giá vốn qua phân quyền (US-005) |
| Bán hàng (E12, E13) | Tùy chọn | — | — |
| Xuất kho theo đơn bán (E14) | Tùy chọn | Cần Bán hàng | Tắt thì đơn bán được xuất bằng **phiếu giao đơn giản**: thủ kho quét kiện trực tiếp vào phiếu giao rồi xác nhận xuất kho, không qua đợt soạn/đóng gói (US-133 AC 10) — đã xác nhận v0.4 |
| Công nợ (E15) | Tùy chọn | Công nợ phải thu cần Bán hàng | — |

**Acceptance criteria**

1. **Thiết lập lần đầu** — *Given* CSDL trống, *When* mở ứng dụng, *Then* chỉ hiện trình hướng dẫn thiết lập; không truy cập được chức năng nào khác cho tới khi hoàn tất.
2. **Dữ liệu mặc định** — Hoàn tất thiết lập thì hệ thống tạo: chi nhánh chính, vai trò và ma trận quyền mặc định (README §2), mã lý do, mẫu mã chứng từ, cấu hình cảnh báo, danh mục ĐVT thường dùng, thuế suất VAT, nhóm hàng "Chưa phân loại", nhóm KH "Khách lẻ".
3. **Chỉ chạy một lần** — Sau khi hoàn tất, trình hướng dẫn không mở lại được (kể cả gọi trực tiếp đường dẫn). Muốn khởi tạo lại phải cài đặt lại CSDL — thao tác ngoài ứng dụng của đội triển khai.
4. **Kiểm tra phụ thuộc** — Chọn Xuất kho theo đơn bán hoặc Công nợ phải thu mà không bật Bán hàng → báo "Phân hệ X cần bật Bán hàng".
5. **Bật phân hệ sau go-live** — ADM bật thêm phân hệ bất kỳ lúc nào ở màn *Cấu hình phân hệ*; dữ liệu mặc định của phân hệ đó được nạp lúc bật.
6. **Tắt phân hệ** — Chỉ tắt được phân hệ **chưa phát sinh chứng từ**; đã có chứng từ thì từ chối với thông báo "Phân hệ đã có N chứng từ, không thể tắt".
7. **Hiệu lực** — Phân hệ tắt thì menu, quyền trong ma trận (US-005), sự kiện thông báo và job liên quan bị ẩn hoặc không chạy; API của phân hệ trả lỗi "Phân hệ chưa được bật".
8. **Thông tin bản cài đặt** — Màn *Giới thiệu* hiển thị phiên bản sản phẩm, ngày cài đặt, các phân hệ đang bật — dùng khi liên hệ hỗ trợ.
9. **Audit** — Thiết lập lần đầu và mọi thay đổi bật/tắt phân hệ được ghi audit (US-004).
10. **Hai môi trường triển khai** — Cùng một bộ cài đặt chạy được on-premise và trên cloud riêng; có tài liệu hướng dẫn sao lưu, khôi phục và nâng cấp phiên bản cho cả hai. Nâng cấp phiên bản tự chạy migration CSDL, không cần chỉnh dữ liệu tay (D-08).

**Ngoài phạm vi:** nhiều doanh nghiệp/pháp nhân trong một bản cài đặt, hợp nhất số liệu giữa các bản cài đặt, quản lý giấy phép và kích hoạt bản quyền, cập nhật phiên bản tự động từ trong ứng dụng (đội triển khai thực hiện).

---

## US-008 — Thông tin doanh nghiệp & tham số hệ thống *(v0.2)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E01 · Vai trò: ADM · Must / S |
| Phụ thuộc | US-007 |
| Truy vết | C0.7, C1.9 · F-34 · DC-04 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn khai báo thông tin doanh nghiệp và các tham số dùng chung, để chứng từ in ra đúng thông tin công ty và các phép tính tiền, thuế, giá vốn chạy đúng.

**Định nghĩa màn hình**

| Nhóm | Trường | Kiểu | Bắt buộc | Mặc định | Ghi chú |
|---|---|---|---|---|---|
| Doanh nghiệp | Tên đầy đủ, Tên viết tắt, MST, Địa chỉ, Điện thoại, Email, Website, Người đại diện | Text | Tên, MST, Địa chỉ | Từ trình thiết lập (US-007) | In trên chứng từ |
| | Logo | Ảnh PNG/JPG ≤ 1 MB | | — | In trên chứng từ, hiện ở đầu trang |
| | Tài khoản ngân hàng (nhiều dòng: ngân hàng, số TK, chủ TK) | Bảng | | — | In trên hóa đơn và biên bản đối chiếu |
| Tiền & thuế | Tiền tệ hạch toán | Chọn | ✔ | VND | **Khóa sau giao dịch đầu tiên** |
| | Số chữ số thập phân của tiền | 0–2 | ✔ | 0 (VND) | Khóa sau giao dịch đầu tiên |
| | Thuế suất VAT mặc định | Chọn từ danh mục thuế suất | ✔ | 10% | Item có thể ghi đè (US-012) |
| | Giá bán mặc định đã gồm VAT | Có / Không | ✔ | Không | Bảng giá có thể ghi đè (US-112) |
| Giá vốn | Phương pháp tính giá vốn | Chỉ đọc | — | Bình quân gia quyền di động | DC-04 |
| Thời gian | Múi giờ | Chọn | ✔ | Asia/Ho_Chi_Minh | Áp dụng CA-07 và job |
| | Ngày bắt đầu sử dụng | Ngày | ✔ | — | Mốc của tồn đầu kỳ (US-036) và công nợ đầu kỳ (US-145). Khóa khi đã có giao dịch |
| | Tháng bắt đầu năm tài chính | 1–12 | ✔ | 1 | Dùng cho khóa sổ (US-153) |
| Khác | Ngôn ngữ mặc định | Tiếng Việt / English | ✔ | Tiếng Việt | Người dùng tự đổi được |

**Danh mục thuế suất (C1.9):** có sẵn 0%, 5%, 8%, 10%, Không chịu thuế, Không kê khai nộp thuế. ADM ngừng hoặc thêm được (ví dụ mức giảm thuế tạm thời). Thuế suất đã dùng chỉ ngừng được, không sửa được tỉ lệ.

**Acceptance criteria**

1. Lưu thành công thì mẫu in (PO, phiếu giao, hóa đơn, phiếu thu/chi, biên bản đối chiếu) dùng thông tin mới cho chứng từ in sau đó.
2. Chứng từ đã phát hành (hóa đơn, phiếu thu/chi) lưu bản chụp thông tin doanh nghiệp tại thời điểm phát hành; đổi thông tin không làm đổi chứng từ cũ.
3. *Given* hệ thống đã có giao dịch, *When* sửa Tiền tệ hạch toán / Số thập phân tiền / Ngày bắt đầu sử dụng, *Then* trường bị khóa, kèm chú thích lý do.
4. Logo sai định dạng hoặc quá 1 MB thì báo lỗi tại trường.
5. Làm tròn tiền theo số thập phân đã cấu hình, quy tắc làm tròn nửa lên, áp dụng ở **từng dòng** rồi mới cộng tổng (CA-12).
