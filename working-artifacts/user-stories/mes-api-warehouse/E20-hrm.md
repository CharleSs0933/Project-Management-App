# E20 — HRM: hồ sơ nhân viên, người thực hiện, năng suất *(v0.3 — đợt HRM-1, HRM-2, HRM-3)*

> **v0.3 (2026-12-14):** thêm đợt HRM-3: US-202 … US-209 (phòng ban nhiều cấp, hợp đồng, cảnh báo hết hạn, lịch sử công tác, nhập Excel, xuất cho phần mềm lương, năng suất giao hàng, bảng hiệu quả bán hàng). Sửa US-201: chuyển giao KH chỉ đổi **người theo dõi khoản phải thu** (`debt_item.sales_user_id`), không đổi người bán trên đơn/HĐ.
> **v0.2 (2026-12-14):** thêm đợt HRM-2: US-198 … US-201 (năng suất kho, xem chi tiết và xuất, chọn tài xế, chuyển giao việc dở).

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Nguồn: [Vision & Scope HRM v0.1](../../vision-scope/hrm-module/vision-scope.md) §5–§6 (đợt **HRM-1** = F02, F10, F11, F12, F13, F19, F21).
> Quyết định của chủ dự án 2026-12-14: D-HRM-01 (hồ sơ nhân sự), D-HRM-02 (báo cáo năng suất, không tính lương), D-HRM-03 (chấm công, lương ở hệ thống khác), D-HRM-04 (R2).
> Epic này **mở rộng US-001**. Nó dùng lại người dùng và phòng ban (US-001), kho được phép (US-002), mã chứng từ (US-003), audit (US-004), vai trò và phạm vi dữ liệu (US-005), duyệt theo quản lý trực tiếp (US-006), bật/tắt phân hệ (US-007), thông báo (US-102).

| Thuộc tính | Giá trị |
|---|---|
| Release | R2: viết mã sau khi M9 xong (gồm cả US-196, Q-HRM-08) |
| Story | HRM-1: US-190 … US-197 (8 story) · HRM-2: US-198 … US-201 (4 story) · HRM-3: US-202 … US-209 (8 story) — tổng 20 |
| Vai trò chính | HRA (**vai trò mới, đề xuất**, Q-HRM-07), ADM, WHM, SAM, PCK |
| Trạng thái | **Draft**: chờ PO duyệt. Đã trả lời 2026-12-14: Q-HRM-03 (chỉ quản lý xem), Q-HRM-09 (mỗi người một tài khoản PDA), Q-HRM-01 một phần (MISA). Câu còn lại dùng phương án BA đề xuất, đánh dấu *Inferred* |

## Khái niệm dùng chung của E20

| Khái niệm | Định nghĩa |
|---|---|
| **Nhân viên** | Người làm việc cho doanh nghiệp, có hồ sơ trong HRM. **Không bắt buộc** có tài khoản đăng nhập |
| **Tài khoản** | Người dùng của US-001, dùng để đăng nhập và phân quyền. Không đổi vai trò khi bật HRM |
| **Liên kết** | Quan hệ **0..1 ↔ 0..1** giữa nhân viên và tài khoản. Một tài khoản chỉ gắn một nhân viên và ngược lại. Tài khoản kỹ thuật (ví dụ ADM do đội triển khai tạo, tài khoản tích hợp) được phép không gắn nhân viên |
| **Trường do HRM quản lý** | Khi HRM bật và tài khoản đã liên kết, các trường *mã nhân viên, họ tên, SĐT, chức danh, phòng ban, chi nhánh làm việc, quản lý trực tiếp* chỉ sửa ở hồ sơ nhân viên. Màn Người dùng (US-001) hiện các trường này **chỉ đọc**, kèm liên kết "Sửa ở hồ sơ nhân viên" (Vision P-03). Dữ liệu lưu ở đâu do Solution Architect quyết định (Vision §4.3) |
| **Trường nhạy cảm** | Ngày sinh, giới tính, số CCCD, ngày cấp, nơi cấp, SĐT cá nhân. Xem, sửa và xuất phải có quyền riêng (US-194). Danh sách theo Q-HRM-04 (chỉ trường MISA cần) |
| **Thao tác nguồn** | Thao tác kho dùng cho báo cáo năng suất ở HRM-2 (bảng ở US-196) |
| **Người thực hiện** | Nhân viên được quy là đã làm một thao tác nguồn, xác định **tại thời điểm thao tác** (US-196) |

**Vòng đời làm việc** (US-193)

| Trạng thái | Ý nghĩa | Sang được |
|---|---|---|
| `PROBATION` | Thử việc | `OFFICIAL`, `SUSPENDED`, `TERMINATED` |
| `OFFICIAL` | Chính thức | `SUSPENDED`, `TERMINATED` |
| `SUSPENDED` | Tạm nghỉ (nghỉ không lương, thai sản, tạm hoãn hợp đồng…) | trạng thái trước khi tạm nghỉ, `TERMINATED` |
| `TERMINATED` | Đã nghỉ việc | `PROBATION`, `OFFICIAL` (tuyển lại) |

Mỗi lần chuyển trạng thái có **ngày hiệu lực** và ghi vào lịch sử trạng thái của nhân viên.

**Luồng tổng quát**

```
Bật HRM (US-195) --> hồ sơ cho mọi người dùng hiện có
Chức danh (US-190) --> Hồ sơ nhân viên (US-191) <--liên kết--> Tài khoản (US-192)
                              |                                       |
                     vòng đời (US-193)  -- nghỉ việc -->  khóa tài khoản (US-001 AC 4)
                              |
       dữ liệu nhạy cảm (US-194)
Thao tác kho --> người thực hiện (US-196); dữ liệu cũ (US-197) --> báo cáo năng suất (HRM-2)
```

---

## US-190 — Danh mục chức danh

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA, ADM · Must / S |
| Phụ thuộc | US-007 (phân hệ HRM) |
| Truy vết | HRM-F02 · Vision §2.4 |

**Phát biểu:** Là **Nhân sự**, tôi muốn chọn chức danh từ một danh mục thay vì gõ tự do, để báo cáo và bộ lọc theo chức danh không bị lệch vì sai chính tả.

**Định nghĩa màn hình — Chức danh**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Mã | Text 2–20 | ✔ | — | Duy nhất, không phân biệt hoa thường; chữ, số, `_-` |
| Tên | Text ≤ 100 | ✔ | — | Duy nhất |
| Nhóm công việc | Chọn: Kho / Giao hàng / Bán hàng / Văn phòng / Quản lý / Khác | ✔ | Khác | Dùng để lọc báo cáo năng suất (HRM-2) và chọn tài xế (HRM-F20) |
| Mô tả | Text ≤ 500 | | — | — |
| Trạng thái | Hoạt động / Ngừng dùng | ✔ | Hoạt động | — |

**Acceptance criteria**

1. **Tạo, sửa** — *Given* HRA nhập đủ trường hợp lệ, *When* lưu, *Then* chức danh có thể chọn ở hồ sơ nhân viên.
2. **Trùng** — Mã hoặc tên đã tồn tại thì báo lỗi tại trường, không lưu.
3. **Ngừng dùng** — Chức danh *Ngừng dùng* không hiện trong ô chọn khi tạo hoặc sửa hồ sơ. Nhân viên đang giữ chức danh đó vẫn hiện tên chức danh, kèm nhãn "Ngừng dùng".
4. **Không xóa** — Chức danh đã gán cho ít nhất một nhân viên (kể cả trong lịch sử) chỉ ngừng dùng được, không xóa được.
5. **Dữ liệu mặc định** — Khi bật HRM, hệ thống tạo các chức danh mặc định *(Inferred)*: Trưởng kho, Thủ kho, Nhân viên kho, Bốc xếp, Tài xế, Nhân viên bán hàng, Trưởng nhóm bán hàng, Kế toán, Nhân sự, Giám đốc. HRA sửa hoặc ngừng dùng được.

**Ngoài phạm vi:** khung năng lực, bậc chức danh, mô tả công việc chi tiết, định biên.

---

## US-191 — Hồ sơ nhân viên

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA (tạo, sửa), WHM và SAM (xem nhân viên trong phạm vi của mình) · Must / M |
| Phụ thuộc | US-001 (phòng ban), US-010 (chi nhánh), US-002 (kho), US-005, US-190, US-194 |
| Truy vết | HRM-F10, HRM-F11 · Vision §2.2 dòng 3, P-01, P-02 |

**Phát biểu:** Là **Nhân sự**, tôi muốn có hồ sơ cho mọi nhân viên, kể cả người không đăng nhập WMS, để có một danh sách nhân viên thống nhất cho kho, bán hàng và giao hàng.

**Giả định:**
- Doanh nghiệp cần quản lý người không đăng nhập: bốc xếp, tài xế, thời vụ (Q-HRM-02, *Inferred*).
- Mã nhân viên là mã dùng chung với phần mềm lương; mã chấm công có thể khác (A-HRM-03).
- Phòng ban vẫn là danh sách một cấp của US-001; phòng ban nhiều cấp để ở HRM-3 (HRM-F01).

**Định nghĩa màn hình — Nhân viên** *(cột "Nhạy cảm": xem US-194)*

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa | Nhạy cảm |
|---|---|---|---|---|---|
| Mã nhân viên | Text ≤ 20 | ✔ | Sinh theo US-003, tiền tố `NV` | Duy nhất, không phân biệt hoa thường. Sửa được khi chưa có thao tác nguồn nào (US-196) | |
| Họ và tên | Text ≤ 100 | ✔ | — | — | |
| Loại nhân viên | Chọn: Nội bộ / Thời vụ / Thuê ngoài | ✔ | Nội bộ | Thuê ngoài = người của đơn vị cung ứng lao động hoặc vận chuyển, làm việc tại kho | |
| Phòng ban | Chọn (US-001) | | — | — | |
| Chức danh | Chọn (US-190, đang hoạt động) | ✔ | — | — | |
| Chi nhánh làm việc | Chọn (US-010) | ✔ | Chi nhánh chính | Dùng cho phạm vi dữ liệu "Chi nhánh" | |
| Kho làm việc | Chọn nhiều (kho thuộc chi nhánh) | | — | Dùng để lọc báo cáo năng suất. **Không** cấp quyền vào kho; quyền vẫn là "Kho được phép" của tài khoản (US-002) | |
| Quản lý trực tiếp | Chọn nhân viên | | — | Không chọn chính mình; không tạo vòng; không chọn nhân viên `TERMINATED` | |
| Ngày vào làm | Ngày | ✔ | Hôm nay | Không sau hôm nay quá 90 ngày *(Inferred)* | |
| Trạng thái | Theo vòng đời | ✔ | `PROBATION` | Chỉ đổi qua US-193 | |
| SĐT công việc | Text ≤ 15 | | — | Chỉ số, `+`, khoảng trắng | |
| Email công việc | Email | | — | Duy nhất nếu nhập | |
| Mã chấm công | Text ≤ 30 | | — | Duy nhất nếu nhập (HRM-F41, chờ Q-HRM-01) | |
| Ngày sinh | Ngày | | — | Đủ 15 tuổi tại ngày vào làm (Bộ luật Lao động 2019) | ✔ |
| Giới tính | Chọn: Nam / Nữ / Khác / Không cung cấp | | Không cung cấp | — | ✔ |
| Số CCCD | Text 12 chữ số | | — | Đúng 12 chữ số; duy nhất nếu nhập | ✔ |
| Ngày cấp, Nơi cấp CCCD | Ngày / Text ≤ 200 | | — | Ngày cấp không sau hôm nay | ✔ |
| SĐT cá nhân | Text ≤ 15 | | — | — | ✔ |
| Ghi chú | Text ≤ 1000 | | — | — | |
| Tài khoản liên kết | Chỉ đọc + nút (US-192) | | — | — | |

**Acceptance criteria**

1. **Tạo** — *Given* HRA nhập đủ trường bắt buộc hợp lệ, *When* lưu, *Then* nhân viên được tạo ở `PROBATION` (hoặc trạng thái HRA chọn ở ô *Trạng thái ban đầu*: `PROBATION`/`OFFICIAL`), có mã, **không** có tài khoản liên kết.
2. **Trùng** — Mã nhân viên, email công việc, mã chấm công hoặc số CCCD trùng với nhân viên khác thì báo lỗi tại trường. Họ tên và ngày sinh trùng thì chỉ **cảnh báo** "Có thể trùng với <mã> <tên>", vẫn cho lưu.
3. **Quản lý trực tiếp** — Chọn tạo thành vòng (A quản lý B, B quản lý A, kể cả gián tiếp) thì báo "Không thể chọn: tạo vòng quản lý". Ảnh hưởng tới luồng duyệt: xem US-192 AC 6.
4. **Danh sách** — Cột: ảnh, mã, họ tên, chức danh, phòng ban, chi nhánh, loại, trạng thái, ngày vào làm, có tài khoản (có/không). Lọc theo chi nhánh, kho làm việc, phòng ban, chức danh, nhóm công việc, loại, trạng thái, có/không có tài khoản. Tìm theo mã, họ tên, SĐT công việc, mã chấm công. Mặc định **ẩn** nhân viên `TERMINATED`, có ô *Hiện cả người đã nghỉ*. Xuất Excel theo US-194 AC 5.
5. **Chi tiết** — Các tab: Thông tin, Tài khoản (US-192), Lịch sử trạng thái (US-193), Lịch sử thay đổi (US-004).
6. **Phạm vi dữ liệu** — Theo US-005: *Của tôi* = chính mình và nhân viên có mình là quản lý trực tiếp (trực tiếp hoặc gián tiếp); *Chi nhánh* = nhân viên có chi nhánh làm việc thuộc chi nhánh của người xem; *Toàn công ty*.
7. **Không xóa** — Nhân viên đã có thao tác nguồn, từng liên kết tài khoản, hoặc đã đổi trạng thái thì không xóa được, chỉ cho nghỉ việc (US-193). Nhân viên chưa phát sinh gì thì HRA xóa được trong 24 giờ sau khi tạo *(Inferred)*.
8. **Trường do HRM quản lý** — Sửa họ tên, SĐT công việc, chức danh, phòng ban, chi nhánh hoặc quản lý trực tiếp của nhân viên đã liên kết thì màn Người dùng của tài khoản đó hiện giá trị mới ngay lần mở kế tiếp.
9. **HRM tắt** — Menu Nhân viên bị ẩn (US-007 AC 7); US-001 chạy như trước khi có HRM.

**Ngoài phạm vi:** hợp đồng lao động, chứng chỉ (HRM-3); phòng ban nhiều cấp (HRM-3); người phụ thuộc, tài khoản ngân hàng, mức lương (ngoài phạm vi E20, Vision §6.2); nhập hồ sơ từ Excel (HRM-F18, HRM-3).

---

## US-192 — Liên kết nhân viên với tài khoản đăng nhập

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA (đề nghị), ADM (tạo tài khoản, gắn, gỡ) · Must / M |
| Phụ thuộc | US-001, US-005, US-006, US-191 |
| Truy vết | HRM-F10 · Vision P-01, P-02, P-03; R-HRM-02 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn tạo tài khoản từ hồ sơ nhân viên hoặc gắn tài khoản có sẵn vào nhân viên, để mỗi tài khoản ứng với đúng một người và thông tin nhân viên chỉ nhập một lần.

**Luồng**

1. Ở tab *Tài khoản* của nhân viên chưa liên kết, ADM chọn một trong hai:
   - **Tạo tài khoản mới:** mở form Người dùng của US-001, điền sẵn họ tên, email (= email công việc), chi nhánh, kho được phép (= kho làm việc). Các trường do HRM quản lý hiện chỉ đọc. ADM nhập tên đăng nhập, vai trò rồi lưu.
   - **Gắn tài khoản có sẵn:** chọn trong danh sách tài khoản **chưa liên kết**, đang hoạt động hoặc bị khóa.
2. Hệ thống lưu liên kết. Các trường do HRM quản lý của tài khoản lấy theo hồ sơ nhân viên (AC 3).
3. Ở màn Người dùng, tài khoản chưa liên kết có nút *Gắn với nhân viên* (thao tác ngược lại, cùng quy tắc).

**Acceptance criteria**

1. **Tạo tài khoản từ hồ sơ** — *Given* nhân viên chưa có tài khoản và không ở trạng thái `TERMINATED`, *When* ADM lưu form tài khoản, *Then* tài khoản được tạo theo đúng US-001 (email kích hoạt, đổi mật khẩu lần đầu) và liên kết với nhân viên.
2. **Một đối một** — Tài khoản đã gắn nhân viên khác thì không có trong danh sách chọn. Gọi trực tiếp thì báo "Tài khoản đã gắn với nhân viên <mã>".
3. **Khác biệt dữ liệu khi gắn** — *Given* tài khoản có sẵn có họ tên, mã NV, SĐT, chức danh, phòng ban, chi nhánh hoặc quản lý trực tiếp khác với hồ sơ, *When* ADM gắn, *Then* hệ thống hiện bảng so sánh từng trường và ghi rõ "Giá trị theo hồ sơ nhân viên sẽ được dùng". ADM xác nhận thì giá trị của tài khoản bị thay; audit ghi giá trị cũ.
4. **Gỡ liên kết** — ADM gỡ được liên kết. Sau khi gỡ, tài khoản giữ giá trị hiện tại của các trường và sửa lại được ở US-001. Nhân viên đã có thao tác nguồn thì vẫn gỡ được; quy tắc ghi nhận thao tác cũ xem US-196 AC 4.
5. **Không gắn lại sang người khác** — Tài khoản **đã có thao tác nguồn** khi đang gắn nhân viên A thì sau khi gỡ **không** gắn được cho nhân viên B. Báo "Tài khoản đã ghi nhận thao tác của <mã A>; hãy tạo tài khoản mới cho <mã B>" (tránh nhầm lẫn khi đọc lịch sử). Gắn lại cho chính A thì được.
6. **Duyệt theo quản lý trực tiếp** — Khi HRM bật, bước duyệt "Quản lý trực tiếp của người lập" (US-006) lấy **quản lý trực tiếp của nhân viên gắn với tài khoản người lập**, rồi dùng tài khoản của quản lý đó. Nếu người lập không gắn nhân viên, quản lý không có tài khoản, hoặc tài khoản của quản lý bị khóa, bước duyệt chuyển cho người dự phòng (US-001 AC 9).
7. **Không mất người duyệt đang chờ** — Đổi quản lý trực tiếp không đổi người duyệt của chứng từ **đã gửi duyệt**. Chỉ chứng từ gửi duyệt sau đó dùng quản lý mới.
8. **Tài khoản không gắn nhân viên** — Vẫn đăng nhập và thao tác bình thường. Màn Người dùng có bộ lọc *Chưa gắn nhân viên* để ADM rà soát.
9. **Quyền** — Tạo tài khoản, gắn và gỡ liên kết cần quyền `USER:UPDATE` (US-001). HRA chỉ có quyền nhân viên thì thấy tab Tài khoản ở chế độ chỉ đọc, kèm gợi ý "Nhờ quản trị hệ thống tạo tài khoản".

**Ngoài phạm vi:** HRA tự gửi yêu cầu cấp tài khoản cho ADM duyệt; một nhân viên có nhiều tài khoản (ví dụ một tài khoản web, một tài khoản PDA).

---

## US-193 — Vòng đời làm việc: thử việc, chính thức, tạm nghỉ, nghỉ việc

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA · Must / M |
| Phụ thuộc | US-001 AC 4, AC 5; US-102; US-191; US-192 |
| Truy vết | HRM-F12 · Vision §2.2 dòng 4 |

**Phát biểu:** Là **Nhân sự**, tôi muốn ghi nhận nhân viên chuyển chính thức, tạm nghỉ hay nghỉ việc vào đúng ngày hiệu lực, để người đã nghỉ không còn đăng nhập được và hồ sơ phản ánh đúng tình trạng làm việc.

**Định nghĩa màn hình — Đổi trạng thái** (hộp thoại)

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Trạng thái mới | Chọn theo bảng vòng đời | ✔ | — | Chỉ các bước hợp lệ |
| Ngày hiệu lực | Ngày | ✔ | Hôm nay | Không trước ngày vào làm; không trước ngày hiệu lực của lần đổi trước; tối đa 90 ngày sau hôm nay *(Inferred)* |
| Lý do | Chọn: Hết thử việc đạt / Xin nghỉ / Chấm dứt hợp đồng / Hết hạn hợp đồng / Nghỉ hưu / Tạm hoãn hợp đồng / Nghỉ thai sản / Khác | Khi sang `SUSPENDED`, `TERMINATED` | — | Danh mục cấu hình được |
| Ghi chú | Text ≤ 500 | | — | — |
| Khóa tài khoản khi tạm nghỉ | Ô chọn | | Bật | Chỉ hiện khi sang `SUSPENDED` |

**Acceptance criteria**

1. **Đổi trạng thái** — *Given* bước chuyển hợp lệ, *When* HRA lưu, *Then* nhân viên có trạng thái mới từ ngày hiệu lực; lịch sử trạng thái ghi trạng thái cũ, trạng thái mới, ngày hiệu lực, lý do, người thực hiện.
2. **Ngày hiệu lực trong tương lai** — Lần đổi được lưu ở dạng *Đã lên lịch*. Hồ sơ hiện "Sẽ <trạng thái> từ <ngày>". Job hằng ngày lúc 00:05 theo múi giờ doanh nghiệp *(Inferred)* áp dụng lần đổi. HRA hủy được lần đổi đã lên lịch trước ngày hiệu lực. Mỗi nhân viên có tối đa một lần đổi đang chờ.
3. **Nghỉ việc khóa tài khoản** — Khi `TERMINATED` có hiệu lực, tài khoản liên kết bị khóa theo US-001 AC 4: phiên đang mở bị chấm dứt ở lần thao tác kế tiếp. Audit ghi "Khóa do nghỉ việc (<mã NV>)".
4. **Tạm nghỉ** — Sang `SUSPENDED` với ô *Khóa tài khoản* bật thì khóa tài khoản như AC 3. Quay về trạng thái trước tạm nghỉ thì hệ thống **không tự mở khóa**; HRA thấy nhắc "Nhờ quản trị hệ thống mở khóa tài khoản <tên đăng nhập>", và ADM nhận thông báo EV-36.
5. **Quản trị viên cuối cùng** — Nhân viên gắn với tài khoản ADM đang hoạt động cuối cùng thì không cho nghỉ việc hoặc tạm nghỉ có khóa tài khoản. Báo như US-001 AC 5.
6. **Người đang là quản lý trực tiếp** — Cho nghỉ việc nhân viên đang là quản lý trực tiếp của người khác thì hệ thống liệt kê những người đó và cho chọn quản lý mới cho cả nhóm, hoặc để trống. Không chặn lưu.
7. **Việc dở** — Khi xác nhận nghỉ việc, hệ thống chỉ **cảnh báo** số đợt soạn, phiếu, chuyến giao, khách hàng, lead và cơ hội mà tài khoản liên kết đang phụ trách. Chuyển giao các việc này là HRM-F22 (HRM-2), không thuộc story này.
8. **Tuyển lại** — `TERMINATED` → `PROBATION`/`OFFICIAL` giữ nguyên mã và lịch sử. HRA nhập **ngày vào làm mới**; ngày vào làm cũ vẫn còn trong lịch sử. Tài khoản cũ vẫn khóa cho tới khi ADM mở.
9. **Nhắc hết thử việc** — Nhân viên ở `PROBATION` quá 60 ngày kể từ ngày vào làm *(Inferred, tham số `hrm.probation-reminder-days`)* xuất hiện trong bộ lọc *Quá hạn thử việc*. HRA và quản lý trực tiếp nhận EV-37 một lần. Thời hạn thử việc theo hợp đồng là HRM-F15 (HRM-3).
10. **Không sửa lịch sử** — Lần đổi đã có hiệu lực không sửa hay xóa được. Ghi sai thì tạo lần đổi mới, với lý do "Khác" và ghi chú.

**Ngoài phạm vi:** quy trình nghỉ việc nhiều bước (bàn giao tài sản, phỏng vấn nghỉ việc), tính ngày phép còn lại, quyết định nghỉ việc bằng văn bản.

---

## US-194 — Bảo vệ dữ liệu cá nhân của nhân viên

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA, ADM; mọi người xem hồ sơ · Must / M |
| Phụ thuộc | US-004, US-005, US-191 |
| Truy vết | HRM-F19 · Vision §7.3, R-HRM-04 |

**Phát biểu:** Là **Nhân sự**, tôi muốn chỉ những người được phép mới xem, sửa và xuất được thông tin cá nhân của nhân viên, và mọi lượt xem đều được ghi lại, để doanh nghiệp tuân thủ quy định bảo vệ dữ liệu cá nhân.

**Giả định:** Nghị định 13/2023/NĐ-CP áp dụng cho dữ liệu nhân viên. Danh sách trường nhạy cảm và căn cứ xử lý cần pháp chế của khách hàng xác nhận (Q-HRM-04). *Story này không phải tư vấn pháp lý.*

**Acceptance criteria**

1. **Quyền riêng** — Có hai quyền: `EMPLOYEE_SENSITIVE:VIEW` và `EMPLOYEE_SENSITIVE:UPDATE`. Mặc định chỉ HRA có cả hai; ADM **không** có mặc định *(Inferred)*.
2. **Che dữ liệu** — Người không có quyền xem thấy trường nhạy cảm ở dạng che: số CCCD `•••••••••123`, ngày sinh `••/••/1990`, địa chỉ và SĐT cá nhân `••••`. API trả về giá trị đã che, không trả giá trị thật rồi ẩn ở giao diện.
3. **Xem rõ có chủ đích** — Người có quyền xem cũng thấy trường ở dạng che theo mặc định. Bấm *Hiện thông tin cá nhân* thì mới thấy giá trị thật, trong 5 phút hoặc tới khi rời màn hình *(Inferred)*.
4. **Ghi nhật ký lượt xem** — Mỗi lần *Hiện thông tin cá nhân* ghi: người xem, nhân viên được xem, thời điểm, địa chỉ IP. Nhật ký xem được ở tab *Lượt xem dữ liệu cá nhân* của hồ sơ (chỉ HRA) và ở US-004 với loại sự kiện *Xem dữ liệu cá nhân*.
5. **Xuất Excel** — Danh sách nhân viên xuất ra **không** có trường nhạy cảm, trừ khi người xuất có `EMPLOYEE_SENSITIVE:VIEW` **và** chọn *Kèm thông tin cá nhân*. Lần xuất kèm thông tin cá nhân được ghi nhật ký như AC 4, kèm số nhân viên đã xuất.
6. **Sửa** — Không có `EMPLOYEE_SENSITIVE:UPDATE` thì trường nhạy cảm chỉ đọc (vẫn che theo AC 2). Audit của trường nhạy cảm (US-004) cũng hiện giá trị trước và sau ở dạng che với người không có quyền xem.
7. **Chính mình** — ~~Nhân viên xem hồ sơ của chính mình ở menu *Hồ sơ của tôi*.~~ **Bỏ** theo Q-HRM-03 (2026-12-14: chỉ quản lý xem). Không có menu *Hồ sơ của tôi*. Nhân viên không có quyền nhân viên thì không xem được hồ sơ nào, kể cả của mình.
8. **Lưu trữ** — Số CCCD được mã hóa khi lưu trữ. Không có trường nhạy cảm nào xuất hiện trong log ứng dụng, thông báo hay email.
9. **Không thu thập ngoài danh sách** — Hồ sơ không có ô tự do nào gợi ý nhập dữ liệu sức khỏe, tôn giáo hay các dữ liệu nhạy cảm khác. Ô *Ghi chú* có dòng gợi ý "Không ghi thông tin sức khỏe, tôn giáo, tiền án".

**Ngoài phạm vi:** quản lý sự đồng ý của chủ thể dữ liệu, yêu cầu xóa dữ liệu của nhân viên đã nghỉ theo thời hạn lưu trữ (cần quyết định pháp lý), che dữ liệu trong bản sao lưu CSDL.

---

## US-195 — Bật HRM: tạo hồ sơ từ người dùng hiện có

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: ADM · Must / M |
| Phụ thuộc | US-007, US-190, US-191, US-192 |
| Truy vết | HRM-F13 · Vision §2.4; Yêu cầu khác "Di chuyển dữ liệu" |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn khi bật HRM, hệ thống tạo sẵn hồ sơ nhân viên từ các tài khoản đang có, để không phải nhập lại thông tin nhân sự đã có trong US-001.

**Luồng**

1. ADM bật phân hệ HRM ở màn *Cấu hình phân hệ* (US-007 AC 5).
2. Hệ thống hiện bước *Tạo hồ sơ nhân viên*, liệt kê mọi tài khoản và đề xuất: **Tạo hồ sơ** (mặc định) hoặc **Không tạo** (tài khoản kỹ thuật).
3. Tài khoản không có mã NV được đề xuất mã theo US-003. Chức danh tự do được ghép vào danh mục (AC 3).
4. ADM xác nhận; hệ thống tạo hồ sơ và liên kết trong một lần, rồi hiện kết quả.

**Acceptance criteria**

1. **Ánh xạ trường** — Mỗi hồ sơ tạo ra lấy từ tài khoản: mã NV (hoặc mã đề xuất), họ tên, SĐT → SĐT công việc, email → email công việc, phòng ban, chi nhánh làm việc, kho được phép → kho làm việc, quản lý trực tiếp (quy về nhân viên của tài khoản quản lý), trạng thái `OFFICIAL`, loại Nội bộ, ngày vào làm = ngày tạo tài khoản. Hồ sơ được liên kết với tài khoản.
2. **Tài khoản bị khóa** — Được đề xuất *Tạo hồ sơ* ở trạng thái `TERMINATED`, ngày hiệu lực = ngày khóa gần nhất trong audit (không có thì = ngày bật HRM). ADM đổi được thành *Không tạo* hoặc `SUSPENDED`.
3. **Chức danh tự do** — Mỗi giá trị `job_title` khác nhau (bỏ khoảng trắng thừa, không phân biệt hoa thường) trở thành một chức danh, hoặc được ghép với chức danh mặc định trùng tên (US-190 AC 5). ADM xem và sửa bảng ghép trước khi xác nhận. Tài khoản không có chức danh nhận chức danh "Chưa xác định" *(Inferred)*.
4. **Quản lý trực tiếp không tạo hồ sơ** — Tài khoản quản lý được đánh dấu *Không tạo* thì nhân viên cấp dưới để trống quản lý trực tiếp. Danh sách kết quả liệt kê các trường hợp này.
5. **Tất cả hoặc không** — Một lỗi bất kỳ (ví dụ trùng mã NV sau khi chuẩn hóa) làm cả lần tạo không lưu gì, và lỗi được báo theo từng tài khoản (R-04). ADM sửa rồi chạy lại.
6. **Chạy lại** — Bước này chỉ tự mở ở lần bật HRM đầu tiên. Sau đó ADM mở lại được từ màn Nhân viên (*Tạo hồ sơ từ tài khoản chưa liên kết*), và chỉ các tài khoản chưa liên kết được liệt kê.
7. **Không đổi quyền** — Vai trò, kho được phép, mật khẩu, trạng thái khóa của tài khoản không thay đổi. Luồng duyệt đang chờ không đổi người duyệt (US-192 AC 7).
8. **Vai trò HRA** — Khi bật HRM, vai trò mặc định HRA được tạo qua `DefaultRoleSync`, chưa gán cho ai. ADM gán ở US-001.
9. **Hiệu năng** — Tạo được 1.000 hồ sơ trong một lần dưới 60 giây *(Inferred, chờ Q-HRM-05)*.

**Ngoài phạm vi:** nhập hồ sơ từ Excel hoặc từ phần mềm lương (HRM-F18, HRM-3).

---

## US-196 — Ghi nhận người thực hiện trên thao tác kho

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: WHM (người dùng số liệu); WHK, CNT, PCK (người thao tác, không phải làm thêm gì) · Must / L |
| Phụ thuộc | US-192; các story của thao tác nguồn (bảng dưới); ADR "cách ghi người thực hiện" (Vision §4.3) |
| Truy vết | HRM-F21 · Vision P-04, R-HRM-01; điều kiện của HRM-F30 (HRM-2) |

**Phát biểu:** Là **Trưởng kho**, tôi muốn mỗi thao tác nhận, soạn, đóng gói, xuất và đếm được quy về đúng nhân viên đã làm tại thời điểm làm, để báo cáo năng suất sau này vẫn đúng khi tài khoản được gỡ, gắn lại hoặc nhân viên đã nghỉ việc.

**Thao tác nguồn** (Q-HRM-06, đã chốt 2026-12-14)

| Mã | Thao tác | Story | Mức ghi nhận | Số lượng tính |
|---|---|---|---|---|
| OP-RCV | Quét nhận kiện vào vị trí | US-033 | Mỗi kiện nhận | SL kiện theo ĐVT cơ sở |
| OP-PCK-INT | Thực xuất bằng quét (phiếu xuất nội bộ) | US-062 | Mỗi kiện quét | SL theo ĐVT cơ sở |
| OP-PCK-SO | Soạn hàng theo đợt trên PDA | US-131 | Mỗi lần soạn (dòng soạn) | SL soạn theo ĐVT cơ sở |
| OP-PACK | Đóng gói và in nhãn thùng | US-132 | Mỗi thùng đóng | Số thùng; SL trong thùng |
| OP-SHIP | Xác nhận xuất trên phiếu giao | US-133 | Mỗi phiếu giao | Số kiện/thùng trên phiếu |
| OP-CNT | Quét đếm kiện tại vị trí | US-082, US-083 | Mỗi kiện đếm | Số kiện; SL đếm |

Không tính: lập chứng từ trên web, duyệt, in tem, in lại, hủy. Người **nhận hàng** của khách trên phiếu giao (`received_by` của US-133) là người ngoài, không phải người thực hiện.

**Acceptance criteria**

1. **Ghi nhận** — *Given* tài khoản đang gắn nhân viên A, *When* tài khoản đó làm một thao tác nguồn, *Then* thao tác được quy cho A, kèm thời điểm, kho, chứng từ, dòng, số lượng như bảng trên.
2. **Không làm thêm việc** — Thủ kho không phải chọn hay quét mã nhân viên. Màn PDA và thời gian một lần quét không đổi (CA-09).
3. **Tài khoản không gắn nhân viên** — Thao tác vẫn thực hiện bình thường và được ghi với người thực hiện *Không xác định*, kèm tên đăng nhập. Trên PDA, sau khi đăng nhập, hiện một lần nhắc "Tài khoản chưa gắn nhân viên; năng suất sẽ không được tính cho bạn" *(Inferred)*.
4. **Không đổi theo liên kết sau này** — Gỡ hoặc gắn liên kết (US-192) **không** đổi người thực hiện của thao tác đã ghi. Nhân viên nghỉ việc vẫn giữ các thao tác đã ghi.
5. **Hủy, hoàn tác** — Thao tác bị hủy hoặc hoàn tác (ví dụ bỏ kiện khỏi đợt soạn) được đánh dấu *Đã hủy* và không bị xóa. Người hủy được ghi riêng; báo cáo HRM-2 sẽ trừ thao tác đã hủy.
6. **Cùng giao dịch** — Việc ghi người thực hiện nằm trong cùng giao dịch với thao tác kho (D-04). Thao tác kho bị rollback thì không còn bản ghi người thực hiện.
7. **Tra cứu** — Màn chi tiết các chứng từ trên có cột *Người thực hiện* (mã NV, họ tên) ở mức dòng/kiện. Người không có quyền xem nhân viên vẫn thấy họ tên (không phải trường nhạy cảm).
8. **HRM tắt** — Thao tác vẫn ghi tên đăng nhập như hiện nay. Nếu cơ chế ghi nhân viên đã có (ADR), nó chạy ngầm để khi bật HRM không phải điền lại dữ liệu (Q-HRM-08: không bắt buộc trước go-live R1).
9. **Hiệu năng** — Thời gian phản hồi của các thao tác quét trên PDA tăng không quá 50 ms ở p95 so với trước khi có story này *(Inferred)*.

**Ngoài phạm vi:** báo cáo năng suất (HRM-F30, HRM-2); ghi nhận nhiều người cùng làm một thao tác (ví dụ hai người bốc một kiện); tài xế (HRM-F20).

---

## US-197 — Quy người thực hiện cho dữ liệu cũ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: ADM · Must / M |
| Phụ thuộc | US-195, US-196 |
| Truy vết | HRM-F21 · Vision R-HRM-01 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn các thao tác kho đã làm trước khi bật HRM cũng được quy về nhân viên, để báo cáo năng suất có số liệu từ ngày go-live chứ không chỉ từ ngày bật HRM.

**Giả định:** Các thao tác cũ đang lưu **tên đăng nhập** của người làm, và US-001 không cho đổi tên đăng nhập. Vì vậy tên đăng nhập xác định được đúng tài khoản. Chỗ không chắc chắn là **một tài khoản có thể đã được nhiều người dùng chung** (ví dụ một tài khoản PDA cho cả ca). Dữ liệu cũ không cho biết điều này.

**Acceptance criteria**

1. **Quy theo tài khoản** — Mỗi thao tác nguồn cũ (bảng US-196) có tên đăng nhập trùng một tài khoản đang gắn nhân viên được quy cho nhân viên đó, đánh dấu nguồn *Quy từ dữ liệu cũ*.
2. **Không quy được** — Tên đăng nhập không còn tài khoản, hoặc tài khoản không gắn nhân viên, thì thao tác giữ người thực hiện *Không xác định*.
3. **Tài khoản dùng chung** — ADM đánh dấu được tài khoản là *Dùng chung* ở màn kết quả. Thao tác cũ của tài khoản dùng chung được để *Không xác định* thay vì quy cho một người.
4. **Màn kết quả** — Bảng theo tài khoản: tên đăng nhập, nhân viên được quy, số thao tác theo mã OP, thao tác sớm nhất và muộn nhất, cờ *Dùng chung*. Dòng tổng ghi tỷ lệ thao tác đã quy được. ADM xuất được bảng ra Excel.
5. **Chạy lại** — ADM chạy lại được sau khi sửa liên kết hoặc cờ dùng chung. Lần chạy lại chỉ thay các thao tác có nguồn *Quy từ dữ liệu cũ* hoặc *Không xác định*, **không** đụng thao tác ghi theo US-196 AC 1.
6. **Chạy nền** — Chạy như một job nền, không khóa thao tác kho. Màn kết quả hiện tiến độ. Chạy được trên 1 triệu thao tác *(Inferred, chờ Q-HRM-05)*.
7. **Audit** — Mỗi lần chạy ghi người chạy, thời điểm, số thao tác đã quy, số thao tác không xác định.

**Ngoài phạm vi:** HRA sửa tay người thực hiện cho từng thao tác; quy thao tác cũ theo lịch ca làm (cần dữ liệu chấm công, HRM-F42).

---

# Đợt HRM-2: năng suất kho, tài xế, chuyển giao việc *(v0.2)*

> Nguồn: Vision §6.1, đợt **HRM-2** = F30, F34, F20, F22. Điều kiện: đã xong đợt HRM-1 (đặc biệt US-196, US-197).

**Khái niệm bổ sung**

| Khái niệm | Định nghĩa |
|---|---|
| **Chỉ số đếm** | Số đếm được cộng giữa các mặt hàng: số chứng từ, số dòng/kiện, số thùng. Đây là chỉ số chính của báo cáo năng suất |
| **Số lượng** | Tổng số lượng theo ĐVT cơ sở. Chỉ có nghĩa khi cùng một mặt hàng hoặc cùng ĐVT cơ sở, nên **chỉ hiện ở màn chi tiết**, nhóm theo mặt hàng (US-199), không cộng ở bảng tổng hợp |
| **Ngày có thao tác** | Số ngày (theo múi giờ doanh nghiệp, US-008) mà nhân viên có ít nhất một thao tác nguồn trong kỳ. Đây là cách ước lượng ngày làm việc khi chưa có dữ liệu chấm công (HRM-F42) |
| **Việc dở** | Việc đang có người phụ trách và chưa kết thúc (bảng ở US-201) |

---

## US-198 — Báo cáo năng suất kho theo nhân viên

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: WHM (xem kho của mình), giám đốc / ADM (toàn công ty). Nhân viên **không** xem được (Q-HRM-03) · Must / L |
| Phụ thuộc | US-196, US-197, US-191 (phòng ban, chức danh), US-002, US-005 |
| Truy vết | HRM-F30 · Vision §2.2 dòng 1, P-04, P-05, R-HRM-03 |

**Phát biểu:** Là **Trưởng kho**, tôi muốn xem mỗi nhân viên đã nhận, soạn, đóng gói, xuất và đếm bao nhiêu trong một kỳ, để chia việc và sắp người theo số liệu thay vì cảm tính.

**Giả định:**
- Ba chỉ số đếm (chứng từ, dòng/kiện, thùng) đều hiện, việc làm theo nhóm tính đủ cho mỗi người (Q-HRM-06, đã chốt 2026-12-14).
- Số liệu chỉ để tham khảo quản lý, **không** đi vào lương hay thưởng (D-HRM-02).

**Định nghĩa màn hình — Năng suất kho**

*Bộ lọc*

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Từ ngày – Đến ngày | Khoảng ngày | ✔ | Tháng hiện tại | Tối đa 12 tháng; không sau hôm nay |
| So sánh với | Chọn: Không / Kỳ trước cùng độ dài / Cùng kỳ năm trước | | Kỳ trước cùng độ dài | — |
| Chi nhánh, Kho | Chọn nhiều | | Kho được phép của người xem (US-002) | Là **kho nơi thao tác xảy ra**, không phải kho làm việc trên hồ sơ |
| Phòng ban, Chức danh, Nhóm công việc, Loại nhân viên | Chọn nhiều | | — | Theo hồ sơ **hiện tại** của nhân viên |
| Nhân viên | Chọn nhiều | | — | — |
| Loại thao tác | Chọn nhiều (OP-RCV … OP-CNT) | | Tất cả | — |
| Hiện nhân viên đã nghỉ | Ô chọn | | Bật | Nhân viên đã nghỉ chỉ hiện khi có thao tác trong kỳ |

*Bảng tổng hợp (mỗi dòng một nhân viên)*

| Cột | Ý nghĩa |
|---|---|
| Mã NV, Họ tên, Chức danh, Phòng ban, Trạng thái | Theo hồ sơ hiện tại; nhân viên đã nghỉ có nhãn "Đã nghỉ" |
| Mỗi loại thao tác: Số chứng từ · Số dòng/kiện | Theo bảng thao tác nguồn của US-196; đóng gói hiện thêm số thùng |
| Tổng dòng/kiện | Cộng các loại thao tác đang chọn |
| Ngày có thao tác | Như khái niệm ở trên |
| Dòng/kiện trung bình mỗi ngày có thao tác | Tổng dòng/kiện ÷ ngày có thao tác, làm tròn 1 chữ số thập phân |
| % so với kỳ so sánh | Theo Tổng dòng/kiện; kỳ so sánh bằng 0 thì hiện "—" |

Dòng **Không xác định** (thao tác không quy được về nhân viên, US-196 AC 3 và US-197 AC 2–3) luôn nằm ở cuối bảng, trước dòng **Tổng**.

**Acceptance criteria**

1. **Tính đúng** — *Given* nhân viên A có 3 lần quét nhận kiện trên 2 phiếu nhập và 1 lần quét đã bị hủy trong kỳ, *When* xem báo cáo, *Then* cột OP-RCV của A là 2 chứng từ · 3 kiện; thao tác đã hủy không được tính (US-196 AC 5).
2. **Thời điểm và kho** — Mỗi thao tác được tính vào ngày của **thời điểm thao tác** và vào **kho nơi thao tác xảy ra**, không theo ngày chứng từ hay kho trên hồ sơ nhân viên.
3. **Không xác định** — Dòng *Không xác định* hiện cùng tỷ lệ "N% thao tác chưa quy được về nhân viên", kèm liên kết tới màn kết quả của US-197 (nếu người xem có quyền).
4. **Ghép đúng dòng tổng** — Tổng của mọi dòng (gồm *Không xác định*) bằng dòng **Tổng**. Dòng Tổng bằng số thao tác không bị hủy trong kỳ, kho và loại thao tác đã chọn.
5. **Sắp xếp** — Mặc định sắp theo **mã nhân viên**, không theo khối lượng (R-HRM-03). Người xem tự sắp được theo bất kỳ cột nào. Báo cáo không có cột hạng hay huy hiệu "Top".
6. **Cách tính** — Nút *Cách tính* mở phần giải thích từng chỉ số, kèm các giới hạn: không phân biệt độ khó, không tính việc làm theo nhóm, không biết số giờ làm việc.
7. **Xu hướng** — Chọn một nhân viên thì hiện biểu đồ cột Tổng dòng/kiện theo tuần (hoặc theo ngày khi kỳ ≤ 31 ngày), xếp chồng theo loại thao tác.
8. **Phạm vi người xem** — Người xem chỉ thấy thao tác ở kho được phép của mình (US-002). Có thêm phạm vi dữ liệu theo US-005: *Chi nhánh* = kho của chi nhánh; *Toàn công ty*. Chỉ vai trò quản lý có quyền `PRODUCTIVITY_REPORT:VIEW`. **Không** có menu *Năng suất của tôi* cho nhân viên (Q-HRM-03, 2026-12-14).
9. **Độ trễ số liệu** — Báo cáo có số liệu tới tối đa 15 phút trước lúc xem *(Inferred)*. Đầu trang ghi "Số liệu tới <giờ>".
10. **Hiệu năng** — Kỳ 12 tháng, 200 nhân viên, 1 triệu thao tác: bảng tổng hợp hiện trong ≤ 10 giây ở p95 (Q-HRM-05, 2026-12-14: dưới 200 nhân viên, xem 12 tháng).
11. **HRM tắt** — Menu báo cáo bị ẩn (US-007 AC 7).

**Ngoài phạm vi:** năng suất giao hàng (HRM-F31) và bán hàng (HRM-F32); chỉ số chất lượng (HRM-F33); năng suất theo giờ công (HRM-F42); đặt định mức hay mục tiêu năng suất; tab trên Dashboard (HRM-F35).

---

## US-199 — Xem chi tiết và xuất báo cáo năng suất

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: như US-198 · Must / M |
| Phụ thuộc | US-198 |
| Truy vết | HRM-F34 · Vision P-04, §8 "Báo cáo" |

**Phát biểu:** Là **Trưởng kho**, tôi muốn bấm vào một con số để xem đúng các thao tác tạo nên nó và xuất được ra Excel, để kiểm tra lại khi nhân viên thắc mắc về số liệu của mình.

**Acceptance criteria**

1. **Mở chi tiết** — Bấm vào bất kỳ số nào ở bảng tổng hợp (một ô, một dòng nhân viên hoặc dòng Tổng) thì mở danh sách thao tác tạo nên số đó, với cùng bộ lọc.
2. **Cột chi tiết** — Thời điểm, Kho, Vị trí, Loại thao tác, Chứng từ (mã, bấm được để mở chứng từ), Dòng, Mặt hàng, Lô/Serial, Số lượng + ĐVT cơ sở, Thùng (nếu có), Tài khoản thực hiện, Nguồn ghi nhận (*Ghi trực tiếp* / *Quy từ dữ liệu cũ*). Có ô chọn *Hiện thao tác đã hủy* (mặc định tắt); thao tác đã hủy hiện gạch ngang kèm người hủy.
3. **Khớp số** — Số dòng của danh sách chi tiết (không tính thao tác đã hủy) bằng con số đã bấm.
4. **Nhóm theo mặt hàng** — Chế độ *Nhóm theo mặt hàng* hiện mỗi mặt hàng một dòng: số dòng/kiện và tổng số lượng theo ĐVT cơ sở. Đây là chỗ duy nhất có tổng số lượng.
5. **Quyền xem chứng từ** — Người xem không có quyền mở một loại chứng từ thì mã chứng từ hiện ở dạng chữ, không bấm được (CA-01).
6. **Xuất Excel** — Xuất được bảng tổng hợp (một sheet, kèm sheet *Cách tính* và *Bộ lọc*) và danh sách chi tiết. Danh sách chi tiết trên 100.000 dòng thì tạo file ở nền: người xuất nhận thông báo EV-41 kèm liên kết tải, liên kết còn hạn 7 ngày *(Inferred)*.
7. **Audit** — Mỗi lần xuất ghi người xuất, bộ lọc, số dòng (US-004).
8. **Không có trường nhạy cảm** — File xuất chỉ có mã NV, họ tên, chức danh, phòng ban; không có trường nhạy cảm (US-194).

**Ngoài phạm vi:** gửi báo cáo định kỳ qua email; tự thiết kế cột báo cáo.

---

## US-200 — Chọn tài xế từ danh sách nhân viên

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: PCK, WHM (phiếu giao, bàn giao chuyến) · Should / M |
| Phụ thuộc | US-133, US-172, US-190 (nhóm công việc *Giao hàng*), US-191 |
| Truy vết | HRM-F20 · Vision §2.2 dòng 2; điều kiện của HRM-F31 (HRM-3) |

**Phát biểu:** Là **Trưởng kho**, tôi muốn chọn tài xế xe nhà từ danh sách nhân viên thay vì gõ tên, để biết chính xác ai đã chở chuyến nào và sau này thống kê được theo tài xế.

**Giả định:**
- Chỉ áp dụng cho phương thức *Tự giao* (xe nhà). Tài xế của đơn vị vận chuyển không phải nhân viên, nên vẫn gõ tên như hiện nay.
- Tài xế thuê theo chuyến được tạo hồ sơ với loại *Thuê ngoài* (US-191).
- Biển số xe vẫn gõ tay; danh mục xe nằm ngoài phạm vi.

**Định nghĩa màn hình — thay đổi trên Phiếu giao (US-133) và Bàn giao chuyến (US-172)**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Tài xế (phương thức *Tự giao*) | Chọn nhân viên | Khi xác nhận xuất kho *(Inferred, tham số `hrm.driver-required`, mặc định Bật)* | Nhân viên của tài khoản đang thao tác, nếu thuộc nhóm *Giao hàng*; nếu không thì tài xế của phiếu giao gần nhất cùng chuyến | Chỉ nhân viên có chức danh thuộc nhóm *Giao hàng*, trạng thái `PROBATION`/`OFFICIAL`, chi nhánh làm việc chứa kho xuất. Tìm theo mã, tên, SĐT công việc |
| Tài xế phụ | Chọn nhân viên | | — | Cùng điều kiện; tối đa 1 người *(Inferred)* |
| Tài xế (phương thức *Đơn vị vận chuyển*) | Text ≤ 200 | | — | Giữ như hiện nay |
| Biển số xe | Text ≤ 20 | | Biển số của phiếu giao gần nhất có cùng tài xế | — |

**Acceptance criteria**

1. **Chọn trên phiếu giao** — *Given* phiếu giao *Tự giao* ở `READY`, *When* PCK chọn tài xế rồi xác nhận xuất kho (US-133 AC 2), *Then* phiếu lưu nhân viên tài xế (và tài xế phụ nếu có); màn chi tiết phiếu hiện mã NV và họ tên.
2. **Chọn cho cả chuyến** — Ở màn *Bàn giao chuyến* (US-172), với các lần giao *Tự giao*, chọn tài xế và biển số một lần cho cả chuyến; tất cả phiếu giao của chuyến nhận cùng giá trị. Sửa được từng phiếu trước khi xác nhận.
3. **Bắt buộc** — Tham số `hrm.driver-required` bật mà chưa chọn tài xế thì không xác nhận xuất kho được: "Chọn tài xế cho N phiếu giao tự giao".
4. **Tài xế không có trong danh sách** — Có lựa chọn *Người khác (nhập tên)*, chỉ dành cho người có quyền `DELIVERY:DRIVER_FREE_TEXT` (mặc định WHM). Phiếu giao này được đánh dấu *Tài xế ngoài danh sách* và không tính cho nhân viên nào.
5. **Sửa sau xuất kho** — Phiếu `SHIPPED` còn sửa được tài xế và biển số cho tới khi `DELIVERED`/`FAILED`; mỗi lần sửa được ghi audit. Sau đó chỉ đọc.
6. **PDA** — Trên PDA, ô tài xế điền sẵn theo mặc định và đổi được bằng cách chọn trong danh sách. Quét mã QR trên thẻ nhân viên **chưa làm** vì chưa có thẻ (2026-12-14); làm sau khi doanh nghiệp có thẻ nhân viên.
7. **Dữ liệu cũ** — Phiếu giao lập trước khi có story này giữ tên tài xế gõ tay. Màn chi tiết hiện tên đó kèm nhãn "Nhập tay".
8. **Tài xế nghỉ việc** — Nhân viên đã nghỉ việc không chọn được nữa; phiếu giao cũ vẫn hiện tên họ.
9. **HRM tắt** — Ô *Tài xế* trở lại dạng gõ tự do như US-133.

**Ngoài phạm vi:** báo cáo theo tài xế (HRM-F31, HRM-3); danh mục xe, tải trọng; lập tuyến; ứng dụng riêng cho tài xế.

---

## US-201 — Chuyển giao việc dở khi nhân viên nghỉ việc

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA (khởi động, theo dõi), WHM (việc kho), SAM (khách hàng, lead, cơ hội), người duyệt cấu hình US-006 · Should / L |
| Phụ thuộc | US-193, US-200; US-006, US-080, US-110, US-111, US-130, US-180, US-183, US-184 |
| Truy vết | HRM-F22 · Vision §2.2 dòng 4, §10 "Việc dở không có người nhận" |

**Phát biểu:** Là **Nhân sự**, tôi muốn khi một nhân viên nghỉ việc, mọi việc họ đang phụ trách đều được liệt kê và chuyển cho người khác, để không khách hàng, đợt soạn hay chứng từ chờ duyệt nào bị bỏ rơi.

**Việc dở được liệt kê** *(chỉ những phân hệ đang bật)*

> **Tách đợt (2026-12-14):** HRM-2 làm 6 loại việc: khách hàng, khoản phải thu, đợt soạn, lệnh kiểm kê, phiếu giao tự giao, nhân viên cấp dưới. Các loại đánh dấu *(HRM-3)* (lead, cơ hội, báo giá, việc cần làm, bước duyệt đang chờ) làm ở HRM-3. Các AC nhắc tới những loại này chỉ áp dụng từ HRM-3.

| Loại việc | Story | Được coi là dở khi | Chuyển gì | Ai chuyển được |
|---|---|---|---|---|
| Khách hàng phụ trách | US-110 | KH đang hoạt động | NV phụ trách KH | Quyền *Điều khoản khách hàng* (mặc định SAM) |
| Khoản phải thu còn nợ | US-140 | Khoản công nợ của KH được chuyển, còn nợ | **NV theo dõi khoản phải thu** (người nhận nhắc nợ, US-140). **Không** đổi NV bán hàng trên đơn và HĐ, nên doanh số đã ghi nhận không đổi người (US-209 AC 5). Mặc định **đi theo KH** *(Inferred)* | Như dòng trên |
| Lead *(HRM-3)* | US-180 | Chưa `CONVERTED`/`DISQUALIFIED` | NV phụ trách | `LEAD:ASSIGN` |
| Cơ hội *(HRM-3)* | US-183 | Giai đoạn loại `OPEN` | NV phụ trách | `OPPORTUNITY:ASSIGN` |
| Báo giá *(HRM-3)* | US-184 | `DRAFT`, `PENDING_APPROVAL`, `READY`, `SENT`, `ACCEPTED` | Người lập; mặc định **đi theo cơ hội** *(Inferred)* | Như dòng trên |
| Việc cần làm *(HRM-3)* | US-111 | Chưa làm | Người được giao | Người có quyền sửa đối tượng gốc |
| Đợt soạn | US-130 | `RELEASED` / đang soạn, nhân viên có trong danh sách người soạn | Thay người soạn | WHM của kho |
| Lệnh kiểm kê | US-080 | Chưa hoàn tất, nhân viên có trong danh sách người kiểm | Thay người kiểm | WHM của kho |
| Phiếu giao tự giao | US-200 | `READY` hoặc `SHIPPED`, nhân viên là tài xế | Tài xế | WHM của kho |
| Bước duyệt đang chờ *(HRM-3)* | US-006 | Chứng từ đang chờ đúng người này duyệt | Người duyệt của bước đó | Người có quyền cấu hình duyệt (ADM) |
| Nhân viên cấp dưới | US-191 | Có người nhận nhân viên này làm quản lý trực tiếp | Quản lý trực tiếp | HRA (đã có ở US-193 AC 6) |

**Luồng**

1. Khi HRA xác nhận cho nghỉ việc (US-193), hệ thống tạo **Phiếu chuyển giao** cho nhân viên đó, gồm danh sách việc dở tại thời điểm tạo. HRA cũng tạo được phiếu chuyển giao bất kỳ lúc nào từ hồ sơ (ví dụ khi nhân viên chuyển phòng ban).
2. Mỗi loại việc là một nhóm trên phiếu. Người có quyền của nhóm chọn **người nhận chung** cho cả nhóm, đổi được người nhận từng dòng, rồi bấm *Chuyển nhóm này*.
3. Người nhận được thông báo. Nhóm chuyển **Đã chuyển**.
4. Phiếu chuyển giao **Hoàn tất** khi mọi nhóm đã chuyển, hoặc được đánh dấu *Không cần chuyển* kèm lý do.

**Acceptance criteria**

1. **Danh sách đúng** — *Given* nhân viên A (tài khoản `a`) là NV phụ trách 12 KH đang hoạt động, có 2 cơ hội `OPEN` và có tên trong 1 đợt soạn `RELEASED`, *When* tạo phiếu chuyển giao, *Then* phiếu có 3 nhóm với đúng 12, 2 và 1 dòng. Loại việc không có dòng nào thì không hiện.
2. **Người nhận hợp lệ** — Người nhận phải là nhân viên `PROBATION`/`OFFICIAL` có tài khoản đang hoạt động, đủ điều kiện như khi gán bình thường ở story gốc (ví dụ: người soạn phải có quyền kho của đợt; NV phụ trách KH phải có vai trò bán hàng). Không hợp lệ thì báo tại dòng, ví dụ "B không có quyền kho HN01".
3. **Chuyển một nhóm** — Bấm *Chuyển nhóm này* thì cập nhật mọi dòng của nhóm trong một giao dịch: hoặc chuyển hết, hoặc không dòng nào. Mỗi dòng ghi audit trên đối tượng gốc với lý do "Chuyển giao từ <mã NV A> (phiếu <mã>)".
4. **Đi kèm** — Chuyển KH mặc định chuyển luôn người theo dõi các khoản phải thu còn nợ của KH đó; chuyển cơ hội mặc định chuyển luôn báo giá của cơ hội đó. Người chuyển bỏ chọn được.
5. **Thông báo** — Mỗi người nhận nhận **một** thông báo EV-39 cho mỗi nhóm, kèm số việc được giao. Lead và cơ hội vẫn gửi EV-33 như E18.
6. **Thiếu quyền** — Người mở phiếu không có quyền chuyển một nhóm thì thấy nhóm đó ở chế độ chỉ đọc, kèm dòng "Cần <vai trò> chuyển". Người có quyền của nhóm thấy phiếu này trong danh sách *Phiếu chuyển giao chờ tôi*.
7. **Việc phát sinh sau** — Việc gán cho A sau khi phiếu được tạo (ví dụ đơn mới tự gán NV phụ trách) được thêm vào phiếu khi bấm *Làm mới*. Job hằng ngày cũng tự làm mới mọi phiếu chưa hoàn tất.
8. **Không chặn nghỉ việc** — Nghỉ việc có hiệu lực dù phiếu chưa hoàn tất. Nhân viên đã nghỉ còn việc dở hiện trong bộ lọc *Đã nghỉ còn việc dở* ở danh sách nhân viên. HRA và quản lý trực tiếp cũ nhận EV-40 sau 3 ngày nếu phiếu chưa hoàn tất *(Inferred)*.
9. **Không đổi lịch sử** — Chuyển giao không đổi người lập chứng từ, người thực hiện của thao tác đã ghi (US-196 AC 4), hay người đã duyệt các bước trước.
10. **Đợt soạn đang chạy** — Thay người soạn không làm mất các lần soạn A đã ghi. Phần chưa soạn được người mới tiếp tục.
11. **Không có tài khoản** — Nhân viên không có tài khoản chỉ có thể có việc dở ở dòng *Phiếu giao tự giao* và *Nhân viên cấp dưới*.

**Ngoài phạm vi:** bàn giao tài sản (máy PDA, thẻ, xe); chuyển giao tạm thời khi nghỉ phép (ủy quyền duyệt); tự động chia đều việc cho nhiều người.

---

# Đợt HRM-3: hồ sơ đầy đủ, tích hợp phần mềm lương, năng suất giao hàng và bán hàng *(v0.3)*

> Nguồn: Vision §6.1, đợt **HRM-3** = F01, F14, F15, F16, F18, F31, F32, F40, F41. Điều kiện: đã xong HRM-1; US-208 cần US-200 (HRM-2).
> **Phụ thuộc chưa giải quyết hết:** phần mềm lương là **MISA** (Q-HRM-01, 2026-12-14), nhưng chưa có file mẫu nhập nhân viên. US-207 giữ dạng **mẫu xuất cấu hình được**; mẫu "MISA" được tạo bằng cấu hình khi có file mẫu, không viết mã riêng. HRM-F41 (mã chấm công) đã có trên hồ sơ ở US-191; HRM-3 chỉ bổ sung cách nhập hàng loạt (US-206) và xuất (US-207).
> Theo Q-HRM-13 (2026-12-14), đợt này **không** cảnh báo theo Bộ luật Lao động khi lưu hợp đồng. Chỉ còn kiểm tra tuổi tối thiểu ở US-191 và các nhắc hạn ở US-204.

**Khái niệm bổ sung**

| Khái niệm | Định nghĩa |
|---|---|
| **Hợp đồng đang hiệu lực** | Hợp đồng có *Từ ngày* ≤ hôm nay và (không có *Đến ngày* hoặc *Đến ngày* ≥ hôm nay), không bị chấm dứt. Mỗi nhân viên có **tối đa một** hợp đồng đang hiệu lực tại một ngày *(Inferred)* |
| **Thay đổi công tác** | Thay đổi phòng ban, chức danh, chi nhánh làm việc, quản lý trực tiếp hoặc loại nhân viên, **có ngày hiệu lực** |
| **Hồ sơ tại một ngày** | Phòng ban, chức danh, chi nhánh… của nhân viên đúng vào ngày đó, dựng lại từ lịch sử công tác (US-205) |

---

## US-202 — Phòng ban nhiều cấp

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA, ADM · Should / M |
| Phụ thuộc | US-001 (danh sách phòng ban hiện có), US-191 |
| Truy vết | HRM-F01 · Vision P-02 |

**Phát biểu:** Là **Nhân sự**, tôi muốn sắp phòng ban thành cây (khối → phòng → tổ) và chỉ định trưởng bộ phận, để báo cáo và danh sách nhân viên gộp được theo khối, và trưởng bộ phận thấy được người của mình.

**Định nghĩa màn hình — Phòng ban** *(mở rộng màn của US-001)*

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Mã, Tên, Trạng thái | Như hiện có | ✔ | — | Giữ quy tắc của US-001 |
| Phòng ban cha | Chọn phòng ban đang hoạt động | | — | Không chọn chính nó hay phòng ban con của nó; cây sâu tối đa 5 cấp *(Inferred)* |
| Trưởng bộ phận | Chọn nhân viên `PROBATION`/`OFFICIAL` | | — | Một người có thể là trưởng của nhiều phòng ban |
| Chi nhánh | Chọn (US-010) | | — | Để trống = dùng chung cho cả doanh nghiệp |
| Thứ tự hiển thị | Số nguyên | | 0 | — |

**Acceptance criteria**

1. **Dữ liệu cũ** — Khi triển khai story, mọi phòng ban hiện có thành phòng ban cấp 1 (không có cha); không đổi mã, tên hay nhân viên thuộc phòng ban.
2. **Hiển thị cây** — Màn Phòng ban hiện dạng cây, mở/đóng được từng nhánh, mỗi nút có số nhân viên đang làm (gồm cả phòng ban con). Kéo thả để đổi phòng ban cha, có hộp thoại xác nhận.
3. **Chống vòng** — Chọn phòng ban cha tạo vòng hoặc vượt 5 cấp thì báo lỗi tại trường, không lưu.
4. **Lọc gồm phòng ban con** — Mọi bộ lọc *Phòng ban* trong HRM (danh sách nhân viên, US-198, US-208, US-209) có ô *Gồm phòng ban con*, mặc định bật.
5. **Phạm vi của trưởng bộ phận** — Trưởng bộ phận có tài khoản thấy được nhân viên thuộc phòng ban mình phụ trách và mọi phòng ban con, ở danh sách nhân viên và báo cáo năng suất. Đây là phạm vi **cộng thêm** vào phạm vi của vai trò (US-191 AC 6), không thay phạm vi đó. Trường nhạy cảm vẫn theo US-194.
6. **Gợi ý quản lý trực tiếp** — Khi chọn phòng ban cho nhân viên chưa có quản lý trực tiếp, ô *Quản lý trực tiếp* được điền sẵn là trưởng bộ phận (nếu không phải chính nhân viên đó). HRA đổi được. Trưởng bộ phận **không** tự trở thành người duyệt (US-006 vẫn dùng quản lý trực tiếp).
7. **Ngừng dùng** — Phòng ban còn nhân viên đang làm, hoặc còn phòng ban con đang hoạt động, thì không ngừng dùng được. Báo "Còn N nhân viên, M phòng ban con".
8. **Trưởng bộ phận nghỉ việc** — Nhân viên đang là trưởng bộ phận được đưa vào phiếu chuyển giao (US-201) như một nhóm mới *Trưởng bộ phận*.

**Ngoài phạm vi:** sơ đồ tổ chức dạng hình (HRM-F03); định biên theo phòng ban; một nhân viên thuộc nhiều phòng ban.

---

## US-203 — Hợp đồng lao động

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA · Should / L |
| Phụ thuộc | US-191, US-193, US-194; tệp đính kèm dùng chung |
| Truy vết | HRM-F14 · Vision §2.2 dòng 5 |

**Phát biểu:** Là **Nhân sự**, tôi muốn lưu các hợp đồng lao động của từng nhân viên cùng thời hạn và bản scan, để biết ai đang theo loại hợp đồng nào và khi nào hết hạn.

**Giả định:**
- Hệ thống **không** lưu mức lương, phụ cấp hay điều khoản tài chính (Vision §6.2). Bản scan có thể chứa mức lương, nên tệp được bảo vệ như dữ liệu nhạy cảm (AC 7).
- Phụ lục hợp đồng chỉ lưu như một tệp đính kèm thêm, không có dữ liệu riêng.

**Danh mục loại hợp đồng** *(cấu hình được; giá trị mặc định là Inferred)*

| Loại mặc định | Có thời hạn | Là thử việc | Thời hạn tối đa (tham khảo, không kiểm tra) |
|---|---|---|---|
| Hợp đồng thử việc | Có | Có | 180 ngày |
| Hợp đồng xác định thời hạn | Có | Không | 36 tháng |
| Hợp đồng không xác định thời hạn | Không | Không | — |
| Hợp đồng dịch vụ / cộng tác | Có | Không | — |

**Định nghĩa màn hình — Hợp đồng** (tab *Hợp đồng* trên hồ sơ nhân viên)

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Số hợp đồng | Text ≤ 50 | ✔ | Sinh theo US-003, tiền tố `HDLD` | Duy nhất |
| Loại hợp đồng | Chọn | ✔ | — | — |
| Ngày ký | Ngày | ✔ | Hôm nay | ≤ Từ ngày |
| Từ ngày | Ngày | ✔ | — | Không trước ngày vào làm |
| Đến ngày | Ngày | Khi loại có thời hạn | — | > Từ ngày |
| Chức danh trên hợp đồng | Chọn (US-190) | | Chức danh hiện tại | Chỉ để ghi nhận; **không** đổi chức danh hồ sơ |
| Tệp đính kèm | PDF/JPG/PNG, mỗi tệp ≤ 10 MB, tối đa 5 tệp | | — | — |
| Ghi chú | Text ≤ 500 | | — | Không ghi mức lương |
| Trạng thái | Chỉ đọc: Sắp hiệu lực / Đang hiệu lực / Hết hạn / Đã chấm dứt | — | Tính theo ngày | — |

**Acceptance criteria**

1. **Thêm hợp đồng** — *Given* HRA nhập đủ trường hợp lệ, *When* lưu, *Then* hợp đồng hiện trên tab *Hợp đồng*, xếp theo *Từ ngày* mới nhất trước; danh sách nhân viên có cột *Hợp đồng hiện tại* (loại, đến ngày).
2. **Không chồng thời gian** — Hợp đồng mới có khoảng thời gian chồng lên một hợp đồng chưa chấm dứt thì báo lỗi, kèm số hợp đồng bị chồng. Có nút *Chấm dứt hợp đồng cũ từ ngày <Từ ngày mới − 1>*, giúp gia hạn hay chuyển loại hợp đồng trong một bước.
3. **Cảnh báo theo luật** — **Bỏ** theo Q-HRM-13 (2026-12-14): không cảnh báo theo Bộ luật Lao động khi lưu hợp đồng. Doanh nghiệp tự chịu trách nhiệm tuân thủ.
4. **Liên kết vòng đời** — Hợp đồng thử việc kết thúc thì nhân viên **không** tự chuyển chính thức. Ngày kết thúc thử việc được dùng cho nhắc ở US-204, thay tham số 60 ngày của US-193 AC 9 với những nhân viên có hợp đồng thử việc.
5. **Nghỉ việc** — Khi nghỉ việc có hiệu lực (US-193), hợp đồng đang hiệu lực chuyển *Đã chấm dứt* với ngày chấm dứt = ngày nghỉ việc. Hợp đồng *Sắp hiệu lực* cũng bị chấm dứt; HRA được nhắc để kiểm tra lại.
6. **Sửa, xóa** — Hợp đồng sửa được mọi trường, mỗi lần sửa ghi audit. Chỉ xóa được trong 24 giờ sau khi tạo; sau đó chỉ chấm dứt được (có ngày và lý do).
7. **Bảo vệ tệp** — Xem hoặc tải tệp hợp đồng cần quyền `EMPLOYEE_CONTRACT:VIEW_FILE` (mặc định chỉ HRA). Mỗi lần mở tệp được ghi như lượt xem dữ liệu cá nhân (US-194 AC 4). Người có `EMPLOYEE_CONTRACT:VIEW` mà không có quyền tệp chỉ thấy loại, số, thời hạn.
8. **Nhân viên tự xem** — **Bỏ** theo Q-HRM-03 (2026-12-14: chỉ quản lý xem). Nhân viên không xem hợp đồng qua WMS.

**Ngoài phạm vi:** lương, phụ cấp, bảo hiểm; soạn hợp đồng từ mẫu và in để ký; ký điện tử; phụ lục hợp đồng có dữ liệu riêng.

---

## US-204 — Cảnh báo hợp đồng và thử việc sắp hết hạn

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA (xử lý), quản lý trực tiếp (được báo) · Should / M |
| Phụ thuộc | US-203, US-193, US-102 (thông báo), gửi email dùng chung, US-100 (mẫu cảnh báo có chu kỳ nhắc lại) |
| Truy vết | HRM-F15 · Vision §2.2 dòng 5, §10 |

**Phát biểu:** Là **Nhân sự**, tôi muốn được nhắc trước khi hợp đồng hay thời gian thử việc của nhân viên hết hạn, để kịp gia hạn, chuyển chính thức hoặc báo trước cho nhân viên.

**Quy tắc cảnh báo** *(tham số cấu hình được; số mặc định là Inferred)*

| Mã | Trường hợp | Báo trước | Nhắc lại mỗi | Người nhận | Sự kiện |
|---|---|---|---|---|---|
| CB-01 | Hợp đồng có thời hạn (không phải thử việc) sắp hết hạn | 30 ngày | 7 ngày | HRA, quản lý trực tiếp | EV-42 |
| CB-02 | Hợp đồng thử việc sắp hết hạn | 7 ngày | 2 ngày | HRA, quản lý trực tiếp | EV-43 |
| CB-03 | Nhân viên `PROBATION` không có hợp đồng thử việc, quá N ngày kể từ ngày vào làm | N = 60 (US-193 AC 9) | 7 ngày | HRA, quản lý trực tiếp | EV-37 |
| CB-04 | Nhân viên đang làm mà **không có** hợp đồng đang hiệu lực | Ngay khi phát hiện | 7 ngày | HRA | EV-44 |

**Acceptance criteria**

1. **Job hằng ngày** — Chạy lúc 07:00 theo múi giờ doanh nghiệp *(Inferred)*. Mỗi trường hợp đang mở chỉ sinh **một** thông báo cho mỗi người nhận ở mỗi chu kỳ nhắc.
2. **Kênh** — Thông báo trong ứng dụng luôn gửi. Email gửi qua cơ chế gửi email dùng chung nếu HRA bật trong cấu hình cảnh báo; email chỉ có mã NV, họ tên, loại hợp đồng, ngày hết hạn, liên kết, **không** có trường nhạy cảm (US-194 AC 8).
3. **Màn "Hợp đồng cần xử lý"** — Danh sách các trường hợp đang mở: mã NV, họ tên, phòng ban, mã cảnh báo, ngày hết hạn, số ngày còn lại (âm nếu đã quá hạn), quản lý trực tiếp. Lọc theo mã cảnh báo, phòng ban, chi nhánh; xuất Excel.
4. **Thao tác xử lý** — Ở mỗi dòng có các nút:
   - *Gia hạn / Ký hợp đồng mới*: mở US-203 điền sẵn loại hiện tại, *Từ ngày* = ngày hết hạn + 1.
   - *Chuyển chính thức* (chỉ CB-02, CB-03): mở US-193 với trạng thái `OFFICIAL`, rồi mở form hợp đồng mới.
   - *Không gia hạn*: bắt buộc lý do; mở US-193 với `TERMINATED`, ngày hiệu lực = ngày hết hạn + 1, ở dạng đã lên lịch.
   - *Bỏ qua cảnh báo này*: bắt buộc lý do, ghi audit.
5. **Tự đóng** — Trường hợp tự hết khỏi danh sách khi điều kiện không còn đúng (ví dụ đã có hợp đồng mới bắt đầu ngay sau ngày hết hạn, hoặc nghỉ việc đã lên lịch đúng ngày đó). Thông báo nhắc lại dừng ngay ở chu kỳ kế tiếp.
6. **Đã quá hạn** — Hợp đồng đã hết hạn mà chưa có thao tác ở AC 4 thì chuyển thành CB-04, tô đỏ trong danh sách.
7. **Phạm vi** — Quản lý trực tiếp chỉ nhận cảnh báo của cấp dưới trực tiếp; không vào được màn *Hợp đồng cần xử lý* nếu không có `EMPLOYEE_CONTRACT:VIEW`.

**Ngoài phạm vi:** cảnh báo chứng chỉ, giấy tờ hết hạn (HRM-F17); gửi thông báo cho chính nhân viên; tự sinh thông báo không gia hạn hợp đồng gửi người lao động.

---

## US-205 — Lịch sử công tác và biến động nhân sự

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA; WHM, SAM, giám đốc (xem) · Should / L |
| Phụ thuộc | US-191, US-193, US-202, US-203, US-004 |
| Truy vết | HRM-F16 · Vision P-07 |

**Phát biểu:** Là **Nhân sự**, tôi muốn ghi lại mỗi lần nhân viên đổi phòng ban, chức danh hay chi nhánh kèm ngày hiệu lực, để tra lại quá trình làm việc và báo cáo đúng cơ cấu tại từng thời điểm.

**Luồng**

1. Trên hồ sơ, HRA bấm *Điều chuyển / Thay đổi công tác*, chọn những trường đổi (phòng ban, chức danh, chi nhánh làm việc, kho làm việc, quản lý trực tiếp, loại nhân viên), nhập ngày hiệu lực, lý do (Điều chuyển / Bổ nhiệm / Miễn nhiệm / Điều chỉnh cơ cấu / Sửa sai dữ liệu / Khác) và ghi chú.
2. Ngày hiệu lực ≤ hôm nay thì áp dụng ngay. Ngày trong tương lai thì lên lịch như US-193 AC 2.

**Acceptance criteria**

1. **Ghi nhận** — Mỗi lần thay đổi công tác tạo một dòng lịch sử: ngày hiệu lực, trường đổi, giá trị cũ, giá trị mới, lý do, người ghi, thời điểm ghi.
2. **Sửa trực tiếp trên form** — Sửa các trường trên ở form hồ sơ (US-191) cũng tạo dòng lịch sử, với ngày hiệu lực = hôm nay và lý do *Khác*. Form hiện nhắc "Dùng *Điều chuyển* nếu thay đổi có ngày hiệu lực khác hôm nay".
3. **Ngày hiệu lực trong quá khứ** — Cho phép lùi tối đa 90 ngày *(Inferred)*. Thay đổi lùi ngày **không** đổi các chứng từ hay người duyệt đã có trong khoảng đó; chỉ đổi cách báo cáo nhóm nhân viên (AC 5).
4. **Tab "Quá trình công tác"** — Hồ sơ có một dòng thời gian gộp: ngày vào làm, các thay đổi công tác, đổi trạng thái (US-193), các hợp đồng (US-203), ngày nghỉ việc. Có ô chọn *Ẩn các thay đổi "Sửa sai dữ liệu"*.
5. **Báo cáo theo hồ sơ tại thời điểm thao tác** — US-198, US-208, US-209 có thêm lựa chọn *Nhóm theo: Hồ sơ hiện tại* (mặc định) / *Hồ sơ tại thời điểm thao tác*. Với lựa chọn thứ hai, mỗi thao tác được tính cho phòng ban, chức danh của nhân viên **vào ngày thao tác**.
6. **Báo cáo biến động nhân sự** — Theo tháng và theo phòng ban (gồm phòng ban con): đầu kỳ, vào làm, nghỉ việc, chuyển đến, chuyển đi, cuối kỳ, tỷ lệ nghỉ việc = nghỉ việc ÷ bình quân (đầu kỳ, cuối kỳ). Kiểm: đầu kỳ + vào + chuyển đến − nghỉ − chuyển đi = cuối kỳ cho từng dòng. Lọc theo chi nhánh, loại nhân viên; bấm số để xem danh sách nhân viên; xuất Excel.
7. **Dữ liệu trước khi có story** — Nhân viên đã có từ trước được tạo một dòng lịch sử ban đầu với ngày hiệu lực = ngày vào làm và giá trị hiện tại; báo cáo ghi chú "Lịch sử trước <ngày triển khai> không đầy đủ".

**Ngoài phạm vi:** quyết định điều chuyển, bổ nhiệm bằng văn bản; luồng duyệt cho điều chuyển; quá trình công tác trước khi vào doanh nghiệp.

---

## US-206 — Nhập danh sách nhân viên từ Excel

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA · Should / M |
| Phụ thuộc | US-191, US-194, US-202, US-190 |
| Truy vết | HRM-F18, HRM-F41 · Vision §8 "Di chuyển dữ liệu" |

**Phát biểu:** Là **Nhân sự**, tôi muốn nhập hoặc cập nhật hàng loạt nhân viên từ file Excel, để khởi tạo nhanh những người không có tài khoản WMS và cập nhật mã chấm công một lần cho cả công ty.

**Acceptance criteria**

1. **File mẫu** — Tải được file mẫu `.xlsx`: mỗi cột một trường của US-191; ô Phòng ban, Chức danh, Chi nhánh, Loại nhân viên có danh sách chọn lấy từ danh mục hiện tại; một sheet *Hướng dẫn*. Cột nhạy cảm chỉ có trong file mẫu khi người tải có `EMPLOYEE_SENSITIVE:UPDATE`.
2. **Hai chế độ** — *Tạo mới*: mã NV trống hoặc chưa tồn tại thì tạo nhân viên. *Cập nhật*: theo mã NV đã có, chỉ ghi đè những ô **có giá trị**; ô trống giữ nguyên. Không có chế độ xóa.
3. **Kiểm tra** — Áp mọi quy tắc của US-191 (bắt buộc, trùng, vòng quản lý) cho từng dòng, kể cả trùng giữa các dòng trong cùng file. Phòng ban, chức danh, chi nhánh, quản lý trực tiếp được nhận theo **mã**.
4. **Tất cả hoặc không** — Có một dòng lỗi thì không lưu dòng nào (R-04). Kết quả liệt kê lỗi theo dòng và cột; tải được file gốc có thêm cột *Lỗi*.
5. **Xem trước** — Trước khi lưu, hiện số dòng sẽ tạo, số dòng sẽ cập nhật và bảng so sánh trước/sau cho các dòng cập nhật.
6. **Không đổi trạng thái** — Nhập file không đổi trạng thái làm việc của nhân viên đã có (phải qua US-193). Nhân viên tạo mới nhận trạng thái ở cột *Trạng thái ban đầu* (`PROBATION`/`OFFICIAL`). Nhập file **không** tạo tài khoản.
7. **Lịch sử** — Thay đổi phòng ban, chức danh… do nhập file tạo dòng lịch sử công tác (US-205) với lý do *Nhập từ Excel*, ngày hiệu lực lấy từ cột *Ngày hiệu lực thay đổi* (trống = hôm nay).
8. **Giới hạn** — Tối đa 2.000 dòng mỗi file *(Inferred)*. 2.000 dòng xử lý xong trong ≤ 60 giây.
9. **Audit** — Mỗi lần nhập ghi người nhập, tên file, số dòng tạo và cập nhật; từng nhân viên có audit thay đổi như khi sửa tay.

**Ngoài phạm vi:** nhập trực tiếp từ file của phần mềm lương với định dạng riêng (chờ Q-HRM-01); nhập hợp đồng hàng loạt.

---

## US-207 — Xuất danh sách nhân viên cho phần mềm lương

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: HRA (cấu hình mẫu, xuất); kế toán lương (dùng file) · Should / M |
| Phụ thuộc | US-191, US-193, US-194, US-205 |
| Truy vết | HRM-F40, HRM-F41 · Vision P-08, §10 "Nhân viên khớp phần mềm lương" |

**Phát biểu:** Là **Nhân sự**, tôi muốn xuất danh sách nhân viên đúng định dạng mà phần mềm lương nhận được, để phần mềm lương có cùng mã nhân viên, mã chấm công, phòng ban và ngày vào/nghỉ như WMS mà không phải nhập lại.

**Giả định:** Phần mềm lương nhận file Excel hoặc CSV (A-HRM-02). Khi biết tên phần mềm (Q-HRM-01), đội triển khai tạo sẵn một mẫu cho phần mềm đó bằng chính màn cấu hình này, không viết mã riêng (DC-05).

**Định nghĩa màn hình — Mẫu xuất**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Tên mẫu | Text ≤ 100 | ✔ | — | Duy nhất |
| Định dạng | `.xlsx` / `.csv` | ✔ | `.xlsx` | — |
| Ký tự phân cách, Bảng mã | `,` `;` Tab / UTF-8, UTF-8 có BOM | Khi `.csv` | `,` / UTF-8 có BOM | — |
| Định dạng ngày | `dd/MM/yyyy`, `yyyy-MM-dd`, `MM/dd/yyyy` | ✔ | `dd/MM/yyyy` | — |
| Dòng tiêu đề | Có / Không | ✔ | Có | — |
| Danh sách cột | Bảng: Trường nguồn, Tên cột trong file, Ánh xạ giá trị (tùy chọn) | ≥ 1 cột | — | Trường nguồn chọn từ các trường của US-191, US-193, US-203. Ánh xạ giá trị dùng cho danh mục, ví dụ `OFFICIAL → CT`, `PROBATION → TV` |

**Acceptance criteria**

1. **Xuất** — Chọn mẫu và phạm vi: *Toàn bộ nhân viên đang làm* / *Thay đổi từ <ngày>* (mặc định = lần xuất gần nhất với mẫu này) / *Chọn tay*. File tải xuống đúng thứ tự cột, tên cột, định dạng ngày, ký tự phân cách và bảng mã của mẫu.
2. **Thay đổi từ ngày** — Gồm nhân viên vào làm, nghỉ việc, đổi trạng thái hoặc có thay đổi công tác (US-205) với ngày hiệu lực **hoặc** thời điểm ghi từ ngày đó. Có thêm cột tùy chọn *Loại thay đổi* (Mới / Cập nhật / Nghỉ việc).
3. **Ánh xạ thiếu** — Giá trị danh mục không có trong bảng ánh xạ của cột thì giữ nguyên giá trị gốc, và màn xuất cảnh báo "N giá trị chưa có ánh xạ ở cột <tên>" trước khi tải.
4. **Mã chấm công thiếu** — Mẫu đánh dấu cột *Mã chấm công* là bắt buộc thì nhân viên thiếu mã được liệt kê trước khi tải; người xuất chọn *Bỏ qua các nhân viên này* hoặc *Vẫn xuất với ô trống*.
5. **Trường nhạy cảm** — Mẫu có cột nhạy cảm thì chỉ người có `EMPLOYEE_SENSITIVE:VIEW` dùng được mẫu đó; lần xuất được ghi như US-194 AC 5.
6. **Lịch sử xuất** — Mỗi lần xuất ghi mẫu, phạm vi, số nhân viên, người xuất, thời điểm; tải lại được đúng file đó trong 30 ngày *(Inferred)*.
7. **Mẫu có sẵn** — Có một mẫu mặc định *Danh sách nhân viên chuẩn*: mã NV, mã chấm công, họ tên, phòng ban (mã), chức danh (mã), chi nhánh, loại nhân viên, trạng thái, ngày vào làm, ngày nghỉ việc, email công việc, SĐT công việc *(Inferred)*.

**Ngoài phạm vi:** gửi file tự động theo lịch; kết nối API với phần mềm lương; nhận ngược dữ liệu lương, chấm công (HRM-F42).

---

## US-208 — Năng suất giao hàng theo tài xế

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: WHM, điều phối giao hàng. Tài xế không xem được (Q-HRM-03) · Should / M |
| Phụ thuộc | US-200, US-133, US-171, US-172, US-198 (bố cục, quyền), US-199 (chi tiết, xuất) |
| Truy vết | HRM-F31 · Vision §2.2 dòng 2 |

**Phát biểu:** Là **Trưởng kho**, tôi muốn xem mỗi tài xế xe nhà đã chạy bao nhiêu chuyến, giao bao nhiêu phiếu và tỷ lệ giao thành công, đúng hẹn, để sắp xếp tài xế và tìm nguyên nhân giao thất bại.

**Chỉ số** (mỗi dòng một tài xế; chỉ phiếu giao *Tự giao* có tài xế là nhân viên)

| Chỉ số | Định nghĩa |
|---|---|
| Số chuyến | Số chuyến (ngày × chuyến × kho, E17) có ít nhất một phiếu giao của tài xế |
| Số phiếu giao · Số thùng | Phiếu giao đã `SHIPPED` trong kỳ, theo ngày xuất kho |
| Thành công · Thất bại · Giao một phần | Theo kết quả cuối của phiếu (US-133 AC 4–6) |
| Tỷ lệ thành công | Thành công ÷ (Thành công + Thất bại + Giao một phần); phiếu chưa có kết quả không tính |
| Đúng hẹn | Phiếu giao `DELIVERED` vào đúng hoặc trước *Ngày giao dự kiến* của lần giao, và lần giao không có cờ *Trễ* (E17) |
| Lý do thất bại | Ba lý do nhiều nhất (nhóm "Giao hàng thất bại", US-014) |
| Chuyến làm tài xế phụ | Số chuyến có tài xế này ở ô *Tài xế phụ*. Chỉ hiện ở cột này, không cộng vào các chỉ số trên |

**Acceptance criteria**

1. **Gán đúng người** — Phiếu giao được tính cho tài xế ghi trên phiếu **lúc phiếu có kết quả cuối**. Đổi tài xế sau khi phiếu `SHIPPED` (US-200 AC 5) thì tính cho người sau cùng.
2. **Không xác định** — Phiếu giao *Tự giao* có tài xế nhập tay (dữ liệu cũ, *Tài xế ngoài danh sách*) nằm ở dòng *Không xác định*, kèm số phiếu. Phiếu của đơn vị vận chuyển và phiếu khách tự lấy không có trong báo cáo.
3. **Đối chiếu** — Tổng số phiếu giao của mọi dòng bằng số phiếu giao *Tự giao* đã `SHIPPED` trong kỳ và kho đã chọn.
4. **Bố cục và quyền** — Dùng chung bộ lọc, quy tắc sắp xếp (không xếp hạng), *Cách tính*, phạm vi người xem như US-198 AC 5–9 (chỉ quản lý); bấm số và xuất như US-199.
5. **Lý do thất bại** — Bấm vào số phiếu thất bại thì mở danh sách phiếu kèm lý do, khách hàng, địa chỉ, ngày.

**Ngoài phạm vi:** quãng đường, nhiên liệu, thời gian giao từng điểm (cần định vị); đánh giá của khách hàng; năng suất đơn vị vận chuyển (đã có ở US-177).

---

## US-209 — Bảng hiệu quả nhân viên bán hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E20 · Vai trò: SAM; giám đốc. SAL không xem được (Q-HRM-03) · Should / M |
| Phụ thuộc | US-125 (doanh số), US-144 (công nợ), US-111 (hoạt động), US-188 (CRM, nếu bật), US-191, US-202 |
| Truy vết | HRM-F32 · Vision §5 ghi chú F32 "chỉ gom theo người" |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn có một bảng gom doanh số, công nợ quá hạn, hoạt động chăm sóc và kết quả CRM theo từng nhân viên và phòng ban, để không phải mở bốn báo cáo khác nhau rồi ghép tay.

**Nguyên tắc:** Bảng này **không có công thức riêng**. Mỗi cột lấy đúng công thức của báo cáo gốc, và bấm vào số thì mở báo cáo gốc với cùng bộ lọc.

**Cột** (mỗi dòng một nhân viên có vai trò bán hàng hoặc đang là NV phụ trách KH trong kỳ)

| Cột | Lấy từ |
|---|---|
| Doanh thu thuần, Số HĐ, Số KH có mua | US-125, theo NV bán hàng của đơn/HĐ |
| Hàng bán trả lại | US-124 / US-125 |
| Công nợ quá hạn (cuối kỳ), Số KH có nợ quá hạn | US-144, theo NV theo dõi khoản phải thu (US-140) |
| Số KH phụ trách, KH lâu chưa mua | US-110, US-111 AC 4 |
| Số hoạt động chăm sóc, Việc quá hạn | US-111 |
| Cơ hội thắng/thua, Tỷ lệ thắng, Lead chuyển đổi (%) | US-188 *(chỉ khi CRM bật)* |

**Acceptance criteria**

1. **Khớp báo cáo gốc** — Với cùng kỳ, chi nhánh và nhân viên, mỗi cột bằng đúng con số của báo cáo gốc. Đây là test bắt buộc cho từng cột.
2. **Gộp theo phòng ban** — Chế độ *Nhóm theo phòng ban* (gồm phòng ban con, US-202) cộng các cột cộng được. Các cột tỷ lệ được **tính lại** từ tử số và mẫu số đã cộng, không lấy trung bình của các tỷ lệ.
3. **Không giá vốn** — Bảng không có giá vốn, lãi gộp (CA-12); muốn xem thì mở US-125 với quyền tương ứng.
4. **Phân hệ tắt** — Cột của phân hệ đang tắt (Công nợ, CRM) bị ẩn.
5. **Nhân viên đã nghỉ, đã chuyển giao** — Doanh số được tính cho **NV bán hàng của đơn/HĐ** như US-125. Công nợ quá hạn được tính cho **NV theo dõi khoản phải thu** (US-140). Chuyển giao KH (US-201) chỉ đổi người theo dõi khoản phải thu, nên sau khi chuyển, công nợ quá hạn chuyển sang người mới còn doanh số cũ vẫn ở người cũ. Bảng ghi rõ quy tắc này ở *Cách tính*.
6. **Bố cục và quyền** — Không xếp hạng mặc định; chỉ vai trò quản lý xem được (Q-HRM-03). SAL vẫn xem số của mình ở các báo cáo gốc (US-125, US-188) theo quyền hiện có; phạm vi người xem theo US-005 và US-202 AC 5; xuất Excel như US-199 AC 6–8.

**Ngoài phạm vi:** mục tiêu doanh số và % đạt (CRM-F07); hoa hồng, thưởng (D-HRM-02); xếp hạng thi đua.

---

## Phân quyền mới (ma trận US-005)

| Chức năng | Quyền | HRA | ADM | WHM | SAM |
|---|---|---|---|---|---|
| Chức danh | `JOB_TITLE:VIEW/CREATE/UPDATE` | tất cả | tất cả | VIEW | VIEW |
| Nhân viên | `EMPLOYEE:VIEW/CREATE/UPDATE/DELETE` | tất cả | VIEW | VIEW (phạm vi Chi nhánh) | VIEW (phạm vi Chi nhánh) |
| Vòng đời | `EMPLOYEE:CHANGE_STATUS` | ✔ | — | — | — |
| Dữ liệu cá nhân | `EMPLOYEE_SENSITIVE:VIEW/UPDATE` | tất cả | — | — | — |
| Liên kết tài khoản | dùng `USER:UPDATE` (US-001) | — | ✔ | — | — |
| Tạo hồ sơ từ tài khoản, quy dữ liệu cũ | `HRM_SETTING:UPDATE` | — | ✔ | — | — |
| Năng suất kho *(HRM-2)* | `PRODUCTIVITY_REPORT:VIEW`, `PRODUCTIVITY_REPORT:EXPORT` | — | tất cả (Toàn công ty) | tất cả (Chi nhánh) | — |
| Tài xế ngoài danh sách *(HRM-2)* | `DELIVERY:DRIVER_FREE_TEXT` | — | ✔ | ✔ | — |
| Phiếu chuyển giao *(HRM-2)* | `EMPLOYEE:HANDOVER` (tạo, theo dõi); chuyển từng nhóm dùng quyền của story gốc (US-201) | ✔ | ✔ | — | — |
| Phòng ban nhiều cấp *(HRM-3)* | `DEPARTMENT:UPDATE` (đã có ở US-001, mở rộng) | ✔ | ✔ | — | — |
| Hợp đồng *(HRM-3)* | `EMPLOYEE_CONTRACT:VIEW/CREATE/UPDATE/TERMINATE`, `EMPLOYEE_CONTRACT:VIEW_FILE` | tất cả | — | — | — |
| Thay đổi công tác *(HRM-3)* | `EMPLOYEE:TRANSFER` | ✔ | — | — | — |
| Biến động nhân sự *(HRM-3)* | `HR_REPORT:VIEW` | ✔ | ✔ | — | — |
| Nhập Excel, mẫu xuất, xuất cho phần mềm lương *(HRM-3)* | `EMPLOYEE:IMPORT`, `PAYROLL_EXPORT:CONFIGURE/RUN` | tất cả | — | — | — |
| Năng suất giao hàng *(HRM-3)* | dùng `PRODUCTIVITY_REPORT:*` như US-198 | — | ✔ | ✔ | — |
| Bảng hiệu quả bán hàng *(HRM-3)* | `SALES_PERFORMANCE:VIEW` | — | ✔ | — | ✔ (SAL không có) |

Vai trò HRA là **mới** (README §2). Vai trò mặc định nhận quyền qua `DefaultRoleSync`. Khi HRM tắt, các quyền này bị ẩn khỏi ma trận (US-007 AC 7).

## Sự kiện thông báo mới (bổ sung E11)

| Mã | Sự kiện | Người nhận | Kênh | Story |
|---|---|---|---|---|
| EV-36 | Nhân viên hết tạm nghỉ, tài khoản còn khóa | ADM | In-app | US-193 |
| EV-37 | Nhân viên quá hạn thử việc | HRA, quản lý trực tiếp | In-app | US-193 |
| EV-38 | Lần đổi trạng thái đã lên lịch có hiệu lực (nghỉ việc, tạm nghỉ) | HRA, quản lý trực tiếp | In-app | US-193 |
| EV-39 | Được chuyển giao việc từ nhân viên nghỉ việc (một thông báo cho mỗi nhóm) | Người nhận | In-app | US-201 |
| EV-40 | Phiếu chuyển giao chưa hoàn tất sau 3 ngày | HRA, quản lý trực tiếp cũ | In-app | US-201 |
| EV-41 | File xuất báo cáo năng suất đã sẵn sàng | Người xuất | In-app | US-199 |
| EV-42 | Hợp đồng có thời hạn sắp hết hạn (CB-01) | HRA, quản lý trực tiếp | In-app, email (tùy chọn) | US-204 |
| EV-43 | Hợp đồng thử việc sắp hết hạn (CB-02) | HRA, quản lý trực tiếp | In-app, email (tùy chọn) | US-204 |
| EV-44 | Nhân viên đang làm không có hợp đồng hiệu lực (CB-04) | HRA | In-app, email (tùy chọn) | US-204 |

EV-37 (quá hạn thử việc, US-193) được dùng cho CB-03 và chạy theo chu kỳ nhắc của US-204.

## Thay đổi kéo theo ở epic khác

| Story | Thay đổi |
|---|---|
| US-001 | Khi HRM bật: các trường do HRM quản lý hiện chỉ đọc trên tài khoản đã liên kết; thêm bộ lọc *Chưa gắn nhân viên*; nút *Gắn với nhân viên*. Ô *Chức danh* chuyển sang chọn từ danh mục (US-190) khi HRM bật |
| US-006 | Bước "Quản lý trực tiếp của người lập" lấy theo nhân viên khi HRM bật (US-192 AC 6, AC 7) |
| US-007 | Thêm phân hệ **HRM**: tùy chọn, không phụ thuộc phân hệ khác. Bật lần đầu thì mở bước tạo hồ sơ (US-195) |
| US-003 | Thêm mẫu mã *Nhân viên*, tiền tố `NV` |
| US-004 | Thêm loại sự kiện *Xem dữ liệu cá nhân* (US-194 AC 4) |
| US-033, 062, 131, 132, 133, 082, 083 | Ghi người thực hiện theo US-196; màn chi tiết có cột *Người thực hiện* |
| README §2 | Thêm vai trò HRA |
| US-133 *(HRM-2)* | Phương thức *Tự giao*: ô *Tài xế* chọn nhân viên, thêm *Tài xế phụ*; sửa được tới khi `DELIVERED`/`FAILED` (US-200) |
| US-172 *(HRM-2)* | Chọn tài xế và biển số một lần cho cả chuyến xe nhà (US-200 AC 2) |
| US-130 *(HRM-2)* | Cho thay người soạn khi đợt đang `RELEASED`/đang soạn (US-201 AC 10). Cần kiểm tra mã hiện tại có cho phép không |
| US-080 *(HRM-2)* | Cho thay người kiểm khi lệnh chưa hoàn tất (US-201) |
| US-006 *(HRM-2)* | Cho đổi người duyệt của bước đang chờ (US-201); hiện chưa có thao tác này |
| US-193 *(HRM-2)* | AC 7 (chỉ cảnh báo việc dở) được thay bằng việc tạo phiếu chuyển giao (US-201) |
| US-001 *(HRM-3)* | Màn Phòng ban có phòng ban cha, trưởng bộ phận, chi nhánh, thứ tự (US-202) |
| US-191 *(HRM-3)* | AC 6 cộng thêm phạm vi của trưởng bộ phận (US-202 AC 5); sửa trường công tác tạo dòng lịch sử (US-205 AC 2); danh sách có cột *Hợp đồng hiện tại* (US-203) |
| US-193 *(HRM-3)* | AC 9: với nhân viên có hợp đồng thử việc, ngày nhắc lấy theo hợp đồng (US-203 AC 4, US-204 CB-02); nghỉ việc chấm dứt hợp đồng đang hiệu lực (US-203 AC 5) |
| US-198 *(HRM-3)* | Thêm *Gồm phòng ban con* (US-202 AC 4) và *Nhóm theo hồ sơ tại thời điểm thao tác* (US-205 AC 5) |
| US-201 *(HRM-3)* | Thêm nhóm việc *Trưởng bộ phận* (US-202 AC 8) |
| US-201 *(HRM-3)* | Thêm 5 loại việc dở tách từ HRM-2 (2026-12-14): lead, cơ hội, báo giá, việc cần làm, bước duyệt đang chờ. Kèm AC 4 phần "chuyển cơ hội kèm báo giá" và thay đổi US-006 cho đổi người duyệt của bước đang chờ |
| US-003 *(HRM-3)* | Thêm mẫu mã *Hợp đồng lao động*, tiền tố `HDLD` |

## Định nghĩa xong của đợt HRM-1 (bổ sung DoD chung)

- Test hồi quy US-001, US-005, US-006 chạy xanh khi HRM **bật** và khi HRM **tắt** (Vision R-HRM-02).
- Bật HRM trên một bản sao CSDL có dữ liệu thật (SP-02): US-195 và US-197 chạy hết, tỷ lệ thao tác đã quy được ghi vào biên bản.
- Không có trường nhạy cảm trong log ứng dụng (US-194 AC 8), kiểm bằng tìm kiếm log sau khi chạy test.

## Định nghĩa xong của đợt HRM-2 (bổ sung DoD chung)

- Test đối chiếu số liệu: với bộ dữ liệu mẫu đã biết trước, mọi ô của báo cáo năng suất khớp số thao tác đếm tay; tổng các dòng bằng dòng Tổng (US-198 AC 4); mỗi con số khớp danh sách chi tiết (US-199 AC 3).
- Đo hiệu năng US-198 AC 10 trên PostgreSQL với khối lượng 1 triệu thao tác.
- Chạy thử chuyển giao trên một nhân viên có đủ các loại việc dở (US-201 AC 1) khi các phân hệ Bán hàng, Xuất kho theo đơn bán, CRM **đều bật** và khi chỉ bật Kho.

## Định nghĩa xong của đợt HRM-3 (bổ sung DoD chung)

- US-209 AC 1: test so khớp từng cột với báo cáo gốc (US-125, US-144, US-111, US-188) trên cùng bộ dữ liệu.
- US-205 AC 6: test cân đối đầu kỳ + vào + chuyển đến − nghỉ − chuyển đi = cuối kỳ cho mọi phòng ban, mọi tháng của bộ dữ liệu mẫu.
- US-207: file xuất mẫu mặc định mở được trong Excel (`.xlsx` và `.csv` UTF-8 có BOM, tiếng Việt có dấu hiển thị đúng). Nếu đã có Q-HRM-01, file nhập được vào phần mềm lương của khách hàng.
- Pháp chế của khách hàng xác nhận danh sách cảnh báo luật lao động ở US-203 AC 3, hoặc PO tắt các cảnh báo đó.

## Câu hỏi còn mở của E20 (không chặn viết story, cần trả lời trước khi viết mã)

| ID | Câu hỏi | Mặc định nếu chưa trả lời | Story |
|---|---|---|---|
| Q-HRM-02 | Có quản lý nhân viên không đăng nhập không? | **Đã trả lời 2026-12-14: có**, ngay từ HRM-1 | US-191, US-192 |
| Q-HRM-03 | Ai xem hồ sơ và năng suất; nhân viên có xem hồ sơ của mình không? | **Đã trả lời 2026-12-14: chỉ quản lý.** Bỏ *Hồ sơ của tôi*, *Năng suất của tôi*, nhân viên tự xem hợp đồng, SAL tự xem ở US-209 | US-194 AC 7, US-198 AC 8, US-203 AC 8, US-208, US-209 |
| Q-HRM-04 | Lưu những trường cá nhân nào; có ảnh không? | **Đã trả lời 2026-12-14: chỉ trường MISA cần.** Đã bỏ ảnh, địa chỉ, người liên hệ khẩn cấp khỏi bảng US-191; danh sách cuối đối chiếu lại khi có file mẫu MISA | US-191, US-194 |
| Q-HRM-05 | Số nhân viên, số thao tác dự kiến | **Đã trả lời 2026-12-14: dưới 200 nhân viên, xem 12 tháng.** Giữ 1 triệu thao tác cũ cho kiểm thử | US-195 AC 9, US-197 AC 6 |
| Q-HRM-06 | Thao tác nào tính năng suất? | **Đã trả lời 2026-12-14:** hiện cả ba chỉ số (chứng từ, dòng/kiện, thùng); việc làm theo nhóm tính đủ cho mỗi người. Thao tác nguồn như bảng ở US-196 | US-196 |
| Q-HRM-07 | Có bộ phận nhân sự dùng WMS không? | **Đã trả lời 2026-12-14: có, thêm vai trò HRA** | Toàn epic |
| Q-HRM-08 | Có làm US-196 trước go-live R1 không? | **Không** — hệ quả của Q-HRM-09: làm cùng HRM-1 trong R2, dữ liệu cũ quy lại bằng US-197 | US-196, US-197 |
| Q-HRM-09 | Kho có dùng chung một tài khoản PDA cho nhiều người không? | **Đã trả lời 2026-12-14: mỗi người một tài khoản.** US-197 AC 3 (cờ *Dùng chung*) giữ lại cho trường hợp ngoại lệ | US-196, US-197 |
| Tham số | Nhắc thử việc 60 ngày, ngày hiệu lực tối đa 90 ngày tới, xem rõ dữ liệu cá nhân 5 phút, xóa nhân viên mới tạo trong 24 giờ | Như đề xuất | US-191, 193, 194 |
| Q-HRM-10 *(HRM-2)* | Tài xế xe nhà có bắt buộc chọn khi xuất kho không? Có thuê tài xế theo chuyến không? | Bắt buộc; tài xế thuê tạo hồ sơ loại *Thuê ngoài* | US-200 |
| Q-HRM-11 *(HRM-2)* | Khi chuyển KH, người theo dõi khoản phải thu còn nợ (người nhận nhắc nợ) có đổi sang người mới không? Doanh số đã ghi nhận vẫn giữ người bán cũ | Có, đi theo KH | US-201 AC 4, US-209 AC 5 |
| Q-HRM-12 *(HRM-2)* | Doanh nghiệp có in thẻ nhân viên có mã QR không? | **Đã trả lời 2026-12-14: chưa có thẻ.** PDA chọn từ danh sách; quét QR làm sau | US-200 AC 6 |
| Tham số *(HRM-2)* | Độ trễ báo cáo 15 phút, kỳ tối đa 12 tháng, xuất nền trên 100.000 dòng, liên kết tải 7 ngày, nhắc phiếu chuyển giao sau 3 ngày | Như đề xuất | US-198, 199, 201 |
| Q-HRM-01 *(HRM-3, chặn một phần)* | Tên phần mềm lương và máy chấm công; file mẫu nhập nhân viên của phần mềm lương | **Đã trả lời một phần 2026-12-14: MISA (AMIS / SME).** Còn thiếu: AMIS hay SME (khách hàng chưa rõ, hỏi lại), file mẫu nhập nhân viên, tên máy chấm công. Đội triển khai tạo thêm mẫu xuất "MISA" bằng cấu hình US-207 khi có file mẫu | US-207 |
| Q-HRM-13 *(HRM-3)* | Danh sách loại hợp đồng doanh nghiệp đang dùng; có cần cảnh báo theo Bộ luật Lao động không? | **Đã trả lời 2026-12-14: 4 loại mặc định, không cảnh báo** theo Bộ luật Lao động | US-203 |
| Q-HRM-14 *(HRM-3)* | Bao lâu trước khi hết hạn thì cần nhắc? Có gửi email không? | **Đã trả lời 2026-12-14:** 30 ngày (HĐ), 7 ngày (thử việc); chỉ thông báo trong ứng dụng, email tắt mặc định | US-204 |
| Q-HRM-15 *(HRM-3)* | Mỗi nhân viên chỉ có một hợp đồng hiệu lực tại một thời điểm? | **Đã trả lời 2026-12-14: có**, chặn chồng thời gian | US-203 AC 2 |
| Tham số *(HRM-3)* | Cây phòng ban 5 cấp, tệp hợp đồng 10 MB × 5, lùi ngày thay đổi công tác 90 ngày, nhập 2.000 dòng, giữ file xuất 30 ngày, job cảnh báo 07:00 | Như đề xuất | US-202 … 207 |
