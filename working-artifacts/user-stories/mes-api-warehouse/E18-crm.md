# E18 — CRM: khách tiềm năng, cơ hội, báo giá *(v0.1 — đợt CRM-1)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Nguồn: [Vision & Scope CRM v0.2](../../vision-scope/crm-module/vision-scope.md) §5–§6 (đợt **CRM-1** = F01, F02, F03, F04, F06 phần phễu + dự báo).
> Quyết định của chủ dự án 2026-12-12: Q-CRM-02 (viết story ngay, **viết mã sau khi M9 kiểm chứng xong R1**), Q-CRM-04 (lead lưu riêng), Q-CRM-05 (nhiều cơ hội/KH, chỉ giá trị tổng), Q-CRM-06 (giữ giá báo giá còn hiệu lực, báo giá không giữ hàng).
> Epic này **mở rộng E12/E13**: dùng lại hồ sơ KH (US-110), hoạt động và việc (US-111), lấy giá (US-112/113), luồng tạo và duyệt đơn (US-120/121), duyệt nhiều cấp (US-006), thông báo (US-102), phạm vi dữ liệu (US-005), bật/tắt phân hệ (US-007).

| Thuộc tính | Giá trị |
|---|---|
| Release | R2 — bắt đầu viết mã sau khi M9 xong |
| Story | US-180 … US-188 (9 story) |
| Vai trò chính | SAL, SAM, ADM |
| Trạng thái | **Draft** — chờ PO duyệt; các mục *Inferred* là đề xuất của BA |

## Khái niệm dùng chung của E18

| Khái niệm | Định nghĩa |
|---|---|
| **Lead (khách tiềm năng)** | Cá nhân/doanh nghiệp có thể mua, **chưa phải khách hàng**. Lưu ở bảng riêng, không xuất hiện ở ô chọn KH của đơn bán, bảng giá, công nợ (Q-CRM-04). Thành KH bằng thao tác *Chuyển đổi* (US-181) |
| **Cơ hội** | Một khả năng bán hàng với **một KH** (đã có hồ sơ US-110). Một KH có nhiều cơ hội đang mở cùng lúc. Cơ hội chỉ có **giá trị tổng dự kiến**, không có dòng mặt hàng; mặt hàng nằm trên báo giá lập từ cơ hội (Q-CRM-05) |
| **Giai đoạn** | Bước của cơ hội trong phễu, cấu hình được (US-182). Mỗi giai đoạn có xác suất mặc định và một trong ba loại: `OPEN`, `WON`, `LOST` |
| **Báo giá** | Chứng từ đề nghị giá gửi KH, có ngày hiệu lực và vòng đời riêng. **Không giữ hàng** (Q-CRM-06) |
| **Phiên bản báo giá** | Sửa báo giá đã gửi tạo phiên bản mới (`BG…-2`, `-3`); chỉ phiên bản mới nhất còn dùng được |
| **Dự báo** | Σ (giá trị dự kiến × xác suất) của cơ hội đang mở có ngày dự kiến chốt trong kỳ |

**Vòng đời lead**

| Trạng thái | Ý nghĩa | Sang được |
|---|---|---|
| `NEW` | Mới ghi nhận | `CONTACTING`, `DISQUALIFIED` |
| `CONTACTING` | Đang liên hệ | `QUALIFIED`, `DISQUALIFIED` |
| `QUALIFIED` | Có nhu cầu thật | `CONVERTED`, `DISQUALIFIED` |
| `CONVERTED` | Đã thành KH (cuối) | — |
| `DISQUALIFIED` | Không đạt, bắt buộc lý do | `CONTACTING` (mở lại) |

**Vòng đời báo giá**

| Trạng thái | Ý nghĩa | Sang được |
|---|---|---|
| `DRAFT` | Đang lập | `PENDING_APPROVAL`, `READY`, `CANCELLED` |
| `PENDING_APPROVAL` | Có dòng dưới giá tối thiểu / CK vượt mức (US-184 AC 5) | `READY` (duyệt), `DRAFT` (từ chối) |
| `READY` | Sẵn sàng gửi | `SENT`, `DRAFT` (sửa) |
| `SENT` | Đã gửi KH | `ACCEPTED`, `REJECTED`, `EXPIRED`, `SUPERSEDED` (tạo phiên bản mới) |
| `ACCEPTED` | KH đồng ý | `CONVERTED` (đã chuyển đủ), giữ `ACCEPTED` khi mới chuyển một phần |
| `CONVERTED` · `REJECTED` · `EXPIRED` · `SUPERSEDED` · `CANCELLED` | Cuối | — |

**Luồng tổng quát**

```
Lead (US-180) --chuyển đổi (US-181)--> Khách hàng (US-110) --> Cơ hội (US-183)
                                                                 |
                                                          Báo giá (US-184, US-185)
                                                                 |
                                         chuyển thành đơn (US-186) --> Đơn bán (US-120/121)
Mọi hoạt động/việc/sự kiện ở trên --> Dòng thời gian KH 360 (US-187) ; Phễu & dự báo (US-188)
```

---

## US-180 — Quản lý khách hàng tiềm năng (lead)

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL (ghi, theo dõi), SAM (chia lead) · Must / M |
| Phụ thuộc | US-005, US-110, US-182 (nguồn lead, lý do không đạt) |
| Truy vết | CRM-F01 · Vision §2.2 dòng 1 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn ghi lại mọi khách tiềm năng cùng nguồn và trạng thái liên hệ, để không bỏ sót khách và quản lý biết nguồn nào mang lại khách.

**Định nghĩa màn hình — Lead**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Mã lead | Chỉ đọc | — | US-003, tiền tố `LD` | Duy nhất |
| Loại | Doanh nghiệp / Cá nhân | ✔ | Doanh nghiệp | — |
| Tên công ty / Tên khách | Text ≤ 200 | ✔ | — | — |
| Mã số thuế | Text | | — | 10 hoặc 13 chữ số nếu nhập |
| Người liên hệ, Chức vụ | Text ≤ 100 | | — | — |
| Điện thoại | Text ≤ 15 | Một trong hai: Điện thoại hoặc Email | — | Chuẩn hóa bỏ khoảng trắng, dấu chấm để kiểm trùng |
| Email | Email | | — | — |
| Tỉnh/thành, Địa chỉ | Chọn / Text ≤ 300 | | — | — |
| Nguồn | Chọn (US-182) | ✔ | "Khác" | — |
| Nhu cầu | Text ≤ 1000 | | — | — |
| Giá trị ước tính | Tiền ≥ 0 | | — | Chỉ để tham khảo, không vào dự báo |
| NV phụ trách | Chọn người dùng | ✔ | Người tạo | Phạm vi "Của tôi" |
| Chi nhánh | Chọn | ✔ | Chi nhánh của người tạo | Phạm vi "Chi nhánh" |
| Trạng thái | Theo vòng đời lead | ✔ | `NEW` | — |
| Lý do không đạt | Chọn (US-182) | Khi `DISQUALIFIED` | — | — |

**Acceptance criteria**

1. **Tạo** — *Given* nhập đủ trường bắt buộc, *When* lưu, *Then* lead ở `NEW`, có mã, NV phụ trách nhận thông báo EV-33 nếu khác người tạo.
2. **Kiểm trùng** — Khi lưu, nếu MST hoặc điện thoại (đã chuẩn hóa) hoặc email trùng với **lead chưa chuyển đổi** hoặc **KH** đã có, hiện cảnh báo liệt kê bản ghi trùng (loại, mã, tên, NV phụ trách) với nút *Vẫn lưu* / *Mở bản ghi đã có*. Không chặn cứng (giống US-110 AC 3). Bản ghi trùng ngoài phạm vi dữ liệu của người dùng vẫn được báo nhưng chỉ hiện mã và NV phụ trách.
3. **Đổi trạng thái** — Chỉ theo bảng vòng đời. Sang `DISQUALIFIED` bắt buộc chọn lý do. Lead `CONVERTED` chỉ đọc.
4. **Chia lead** — SAM chọn nhiều lead, *Giao cho* một NV → đổi NV phụ trách, ghi audit, NV mới nhận EV-33.
5. **Import Excel** — Theo mẫu tải về; "tất cả hoặc không" (R-04), báo lỗi theo dòng; kiểm trùng như AC 2 và **chỉ báo** trong kết quả import (cột "Có thể trùng với"), không chặn. Tối đa 5.000 dòng mỗi lần *(Inferred)*.
6. **Danh sách** — Lọc theo trạng thái, nguồn, NV phụ trách, chi nhánh, ngày tạo; tìm theo tên/MST/điện thoại/email; xuất Excel. Lead không có hoạt động nào trong 14 ngày *(Inferred, tham số `crm.lead-idle-days`)* và chưa `CONVERTED`/`DISQUALIFIED` được đánh dấu "Chưa chăm sóc".
7. **Hoạt động và việc** — Màn chi tiết lead có tab Hoạt động/Việc dùng chung với US-111 (US-187 AC 1).
8. **Phạm vi dữ liệu** — Như US-110 AC 6, áp cho lead (Của tôi / Chi nhánh / Toàn công ty).
9. **Không xóa** — Lead có hoạt động chỉ chuyển `DISQUALIFIED` được; lead chưa có gì thì người tạo xóa được trong 24 giờ.

**Ngoài phạm vi:** form web công khai nhận lead, chấm điểm lead, tự chia lead xoay vòng, gộp hai lead trùng.

---

## US-181 — Chuyển lead thành khách hàng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL · Must / S |
| Phụ thuộc | US-180, US-110, US-183 |
| Truy vết | CRM-F01 · Vision P-01, P-02 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn chuyển một lead đạt yêu cầu thành khách hàng mà không nhập lại thông tin, để lập cơ hội và báo giá ngay.

**Luồng**

1. Từ lead `QUALIFIED` (hoặc `CONTACTING`), SAL bấm *Chuyển thành khách hàng*.
2. Hệ thống mở form KH của US-110 điền sẵn: loại, tên, MST, tên/địa chỉ xuất HĐ = tên/địa chỉ lead, điện thoại, email nhận HĐ = email lead, người liên hệ (một dòng), địa chỉ giao (một dòng, mặc định) nếu lead có địa chỉ, NV phụ trách, chi nhánh. Nhóm KH = nhóm mặc định "Khách lẻ" — SAL chọn lại.
3. Kiểm trùng MST như US-110 AC 3. Có tùy chọn **Gắn vào KH đã có** thay vì tạo mới (khi đã biết là cùng công ty).
4. Tùy chọn *Tạo cơ hội ngay* (mặc định bật): tên cơ hội = "Cơ hội — <tên KH>", giá trị = giá trị ước tính của lead, giai đoạn đầu tiên.
5. Lưu → lead `CONVERTED`, liên kết tới KH (và cơ hội nếu có).

**Acceptance criteria**

1. **Chuyển đổi** — *Given* lead `QUALIFIED`, *When* lưu form KH, *Then* KH mới được tạo theo đúng quy tắc US-110 (mã, quyền, audit) và lead `CONVERTED`, hiện liên kết "Đã chuyển thành KH <mã>".
2. **Mang theo lịch sử** — Hoạt động, việc chưa đóng và tệp đính kèm của lead được gắn thêm vào KH; trên dòng thời gian KH chúng hiện với nhãn "Từ lead <mã>" (không sao chép thành bản ghi mới).
3. **Gắn vào KH đã có** — Chọn KH trong phạm vi dữ liệu của mình; không tạo KH mới; lead `CONVERTED` liên kết KH đó; người liên hệ của lead được thêm vào KH nếu chưa có cùng điện thoại/email.
4. **Một lần** — Lead đã `CONVERTED` không chuyển lại được. Hủy giữa chừng (đóng form) thì lead không đổi.
5. **Quyền** — Cần quyền *Tạo* KH (US-110) và *Sửa* lead. Không có quyền tạo KH thì nút bị ẩn, có gợi ý "Nhờ người có quyền tạo khách hàng".
6. **Lead `NEW`/`DISQUALIFIED`** — không chuyển được; báo "Chỉ chuyển được lead đang liên hệ hoặc đạt yêu cầu".

---

## US-182 — Cấu hình CRM: giai đoạn, nguồn lead, lý do

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: ADM, SAM · Must / S |
| Phụ thuộc | US-007 (bật/tắt phân hệ), danh mục lý do hiện có |
| Truy vết | Vision §3.2 dòng ADM, P-05 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn bật phân hệ CRM và tự cấu hình giai đoạn bán hàng, nguồn lead và lý do thắng/thua, để CRM khớp quy trình của doanh nghiệp mà không cần sửa mã.

**Giai đoạn cơ hội** — Mã, Tên, Thứ tự, Xác suất mặc định (0–100 %), Loại (`OPEN`/`WON`/`LOST`), Đang dùng. Nạp sẵn khi bật CRM *(Inferred, chờ Q-CRM-03)*:

| Thứ tự | Giai đoạn | Xác suất | Loại |
|---|---|---|---|
| 1 | Mới | 10 % | OPEN |
| 2 | Đánh giá nhu cầu | 25 % | OPEN |
| 3 | Đã gửi báo giá | 50 % | OPEN |
| 4 | Thương lượng | 75 % | OPEN |
| 5 | Thắng | 100 % | WON |
| 6 | Thua | 0 % | LOST |

**Danh mục nạp sẵn** *(Inferred)* — Nguồn lead: Giới thiệu, Website, Hội chợ/sự kiện, Gọi điện chủ động, Mạng xã hội, Khác. Lý do lead không đạt (nhóm `LEAD_DISQUALIFY`): Không có nhu cầu, Không liên lạc được, Ngoài khu vực, Trùng, Khác. Lý do thua (nhóm `OPPORTUNITY_LOST`): Giá cao, Chọn đối thủ, Không có hàng/giao chậm, Hủy nhu cầu, Không phản hồi, Khác. Lý do thắng không bắt buộc.

**Acceptance criteria**

1. **Bật/tắt** — CRM là phân hệ trong màn US-007. Tắt CRM: ẩn menu và API CRM trả 404; bán hàng, KH, hoạt động/việc US-111 chạy như trước; dữ liệu CRM giữ nguyên.
2. **Ràng buộc giai đoạn** — Luôn có đúng **một** giai đoạn `WON`, đúng **một** `LOST`, ít nhất một `OPEN` đang dùng. Không xóa giai đoạn đã có cơ hội — chỉ ngừng dùng; ngừng giai đoạn đang có cơ hội mở thì bắt chọn giai đoạn để chuyển các cơ hội đó sang.
3. **Đổi xác suất** — Chỉ áp cho lần đổi giai đoạn sau; không sửa xác suất của cơ hội đã có.
4. **Nguồn, lý do** — Thêm/sửa/ngừng; mục đã dùng không xóa được (D-03).
5. **Quyền** — Giai đoạn: `CRM_SETTING:UPDATE` (mặc định ADM, SAM). Audit mọi thay đổi.

---

## US-183 — Cơ hội bán hàng và bảng phễu

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL, SAM · Must / L |
| Phụ thuộc | US-110, US-111, US-182 |
| Truy vết | CRM-F02 · Vision §2.2 dòng 1 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn theo dõi từng cơ hội theo giai đoạn với giá trị, ngày dự kiến chốt và bước tiếp theo, để biết việc cần làm; là **Quản lý bán hàng**, tôi muốn thấy toàn bộ phễu để biết doanh số sắp tới và ai đang tắc.

**Định nghĩa màn hình — Cơ hội**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa |
|---|---|---|---|---|
| Mã | Chỉ đọc | — | US-003, tiền tố `CH` | — |
| Tên cơ hội | Text ≤ 200 | ✔ | — | — |
| Khách hàng | Chọn KH | ✔ | — | KH `Hoạt động` hoặc `Chặn bán` (vẫn theo đuổi được, nhưng có cảnh báo); không chọn KH `Ngừng` |
| Người liên hệ | Chọn từ người liên hệ của KH | | — | — |
| Giai đoạn | Chọn | ✔ | Giai đoạn `OPEN` đầu tiên | — |
| Giá trị dự kiến | Tiền ≥ 0, VND | ✔ | 0 | — |
| Xác suất | 0–100 % | ✔ | Theo giai đoạn | Sửa tay được; đổi giai đoạn thì đặt lại theo giai đoạn mới |
| Ngày dự kiến chốt | Ngày | ✔ | Hôm nay + 30 | Không ở quá khứ khi tạo |
| NV phụ trách | Chọn | ✔ | NV phụ trách KH | — |
| Chi nhánh | Chọn | ✔ | Chi nhánh của KH | — |
| Nguồn | Chọn | | Nguồn của lead nếu tạo từ chuyển đổi | Dùng cho báo cáo hiệu quả nguồn |
| Lý do thắng/thua, Đối thủ, Ghi chú đóng | Chọn / Text | Lý do bắt buộc khi Thua | — | — |
| Bước tiếp theo | Chỉ đọc | — | Việc chưa đóng gần nhất (US-111) gắn với cơ hội | — |

**Acceptance criteria**

1. **Tạo** — Từ menu Cơ hội, từ màn KH (tab Cơ hội) hoặc từ chuyển đổi lead (US-181). Một KH có nhiều cơ hội mở cùng lúc.
2. **Bảng phễu (kanban)** — Cột = giai đoạn `OPEN` đang dùng theo thứ tự; thẻ hiện tên, KH, giá trị, ngày dự kiến chốt, NV, cờ. Đầu cột: số cơ hội, Σ giá trị, Σ giá trị × xác suất. Kéo thẻ sang cột khác = đổi giai đoạn. Lọc NV, chi nhánh, KH, khoảng ngày dự kiến chốt. Có chế độ xem danh sách + xuất Excel.
3. **Thắng / Thua** — Nút *Đánh dấu thắng* / *Đánh dấu thua* (không kéo thả vào cột đóng). Thua bắt buộc lý do. Thắng: nếu cơ hội có báo giá `ACCEPTED`/`CONVERTED` thì giá trị dự kiến đề xuất = tổng báo giá đó (cho sửa). Cơ hội đã đóng chỉ đọc; SAM **mở lại** được, chọn giai đoạn `OPEN`, ghi audit.
4. **Tự thắng** — Khi báo giá của cơ hội được chuyển thành đơn bán và đơn được duyệt (US-186), cơ hội tự sang giai đoạn `WON` nếu đang mở, ghi "Thắng tự động từ đơn <mã>".
5. **Cờ** — "Không có bước tiếp theo": cơ hội mở không có việc chưa đóng nào. "Quá ngày chốt": ngày dự kiến chốt < hôm nay. "Đứng yên": không đổi giai đoạn và không có hoạt động trong 30 ngày *(Inferred, tham số `crm.opportunity-stale-days`)*.
6. **Lịch sử giai đoạn** — Mỗi lần đổi giai đoạn lưu (từ, sang, người, thời điểm, giá trị, xác suất) — dùng cho báo cáo US-188 và hiện ở tab Lịch sử.
7. **Hoạt động/việc** — Tạo hoạt động/việc ngay trên cơ hội; chúng gắn cả cơ hội và KH (US-187).
8. **Đổi NV phụ trách** — SAM đổi hàng loạt (chọn nhiều thẻ) — dùng khi nhân viên nghỉ việc (Q-CRM-10 dùng mặc định); NV mới nhận EV-33; audit.
9. **Phạm vi dữ liệu** — Theo NV phụ trách/chi nhánh của cơ hội (US-005).
10. **Thông báo** — EV-34 cho NV phụ trách khi cơ hội tới ngày dự kiến chốt mà vẫn mở (gửi một lần, 08:00 ngày đó).

**Ngoài phạm vi:** dòng mặt hàng trên cơ hội (Q-CRM-05), nhiều tiền tệ, chia giá trị cơ hội cho nhiều NV.

---

## US-184 — Lập báo giá

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL; SAM, APR (duyệt) · Must / L |
| Phụ thuộc | US-110, US-112, US-113, US-121 (R-GT, R-CK), US-006, US-090, US-140, US-183 |
| Truy vết | CRM-F03 · Vision P-03 · thay mục "báo giá là chứng từ riêng (R2)" của US-120 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn lập báo giá đúng bảng giá, thấy tồn khả dụng và hạn mức còn lại của khách, để báo khách nhanh và không hứa điều không làm được.

**Đầu báo giá**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Số báo giá | Chỉ đọc | — | US-003 tiền tố `BG`; phiên bản `-2`, `-3`… | — |
| Khách hàng | Chọn | ✔ | KH của cơ hội | KH không `Ngừng`; `Chặn bán` cho lập nhưng cảnh báo "Không chuyển thành đơn được khi KH còn bị chặn" |
| Cơ hội | Chọn cơ hội mở của KH | | Cơ hội đang đứng | Trống = báo giá không qua cơ hội |
| Người liên hệ, Email nhận | Chọn / Email | | Người liên hệ của cơ hội | — |
| Ngày báo giá | Ngày | ✔ | Hôm nay | Dùng làm ngày *D* khi lấy giá (US-112) |
| Hiệu lực đến | Ngày | ✔ | Ngày báo giá + 15 *(Inferred, tham số `crm.quotation-valid-days`)* | ≥ Ngày báo giá |
| Chi nhánh, Kho tham chiếu tồn | Chọn | ✔ | Chi nhánh / kho mặc định của người lập | Chỉ để hiện tồn khả dụng |
| Ngày giao dự kiến, Điều kiện thanh toán, Điều kiện giao | Ngày / Text ≤ 500 | | Số ngày nợ của KH | In trên báo giá |
| NV bán hàng | Chọn | ✔ | Người lập | — |
| Ghi chú cho khách | Text ≤ 1000 | | — | In trên báo giá |

**Dòng báo giá** — giống dòng đơn bán US-120: Item (*Được bán*, `Hoạt động`), ĐVT (*Dùng khi bán*), Số lượng, Đơn giá (theo US-112, sửa cần quyền "Sửa đơn giá bán"), CK tự động (US-113), CK tay, Thuế suất, Thành tiền; thêm cột chỉ đọc **Tồn khả dụng** (kho tham chiếu, theo ĐVT dòng, công thức US-090) và **Nguồn giá**. Được thêm **dòng ghi chú** (chỉ chữ, không tiền) để mô tả phương án.

**Thông tin hiển thị cho người lập (không in)** — Dư nợ, Nợ quá hạn, Hạn mức, **Hạn mức còn lại** = Hạn mức − (Dư nợ + đơn `APPROVED`/đang giao chưa xuất HĐ) (cùng công thức R-HM của US-121); cảnh báo vàng khi tổng báo giá > hạn mức còn lại. Giá vốn và lãi gộp dự kiến chỉ hiện cho người có `COST:VIEW` (`@CostSensitive`).

**Acceptance criteria**

1. **Áp giá** — *Given* chọn KH và thêm dòng, *Then* đơn giá, CK, thuế áp theo đúng quy tắc của US-112/US-113 với ngày *D* = ngày báo giá — dùng **cùng một bộ máy tính giá** với đơn bán (P-03); kết quả trên báo giá và trên đơn lập cùng ngày, cùng điều kiện phải bằng nhau.
2. **Thiếu tồn** — Dòng có SL quy đổi > tồn khả dụng được đánh dấu "Khả dụng X" nhưng vẫn lưu và gửi được. Báo giá **không giữ hàng** (Q-CRM-06).
3. **Lập từ đâu** — Từ cơ hội, từ màn KH, từ menu Báo giá; **sao chép** từ báo giá cũ (giá lấy lại theo ngày báo giá mới, như US-120 AC 10).
4. **Lưu nháp / Sẵn sàng** — *Lưu* giữ `DRAFT`. *Hoàn tất* kiểm tra lý do phải duyệt ở AC 5: không có → `READY`; có → `PENDING_APPROVAL`.
5. **Duyệt báo giá** — Chỉ hai lý do của US-121 được kiểm ở báo giá: **R-GT** (giá dưới tối thiểu) và **R-CK** (chiết khấu vượt mức), cùng điều kiện và cùng quyền miễn trừ. Luồng duyệt US-006, loại chứng từ mới *Báo giá*. R-HM, R-QH, R-GV **không** kiểm ở báo giá — chỉ cảnh báo (AC hạn mức ở trên) và kiểm khi thành đơn. Từ chối → `DRAFT` kèm ý kiến, EV-17 (dùng chung).
6. **Sửa sau khi gửi** — Báo giá `SENT` bấm *Sửa* → tạo **phiên bản mới** `DRAFT` (sao chép toàn bộ), bản cũ → `SUPERSEDED`. Chỉ phiên bản mới nhất được gửi/chuyển đơn. Báo giá `READY` sửa được trực tiếp (về `DRAFT`).
7. **Hết hạn** — Hằng ngày 00:05, báo giá `SENT`/`ACCEPTED` chưa chuyển hết mà *Hiệu lực đến* < hôm nay → `EXPIRED` (riêng `ACCEPTED` đã chuyển một phần thì phần còn lại hết hạn, báo giá chuyển `CONVERTED`). Trước hạn 2 ngày *(Inferred)* NV bán hàng nhận EV-35.
8. **Kết quả từ khách** — SAL đánh dấu *Khách đồng ý* (`ACCEPTED`) hoặc *Khách từ chối* (`REJECTED`, bắt buộc lý do nhóm `OPPORTUNITY_LOST`). Từ chối **không** tự đóng cơ hội.
9. **Cơ hội** — Khi báo giá của cơ hội chuyển `SENT`, nếu cơ hội đang ở giai đoạn có thứ tự nhỏ hơn "Đã gửi báo giá" thì đề xuất (không tự làm) chuyển giai đoạn. Giá trị dự kiến của cơ hội **không** tự đổi theo báo giá.
10. **Hủy** — `DRAFT`/`READY`/`PENDING_APPROVAL` hủy được kèm lý do.
11. **Phạm vi dữ liệu** — Theo NV bán hàng / chi nhánh (US-005), như đơn bán.
12. **Hiệu năng** — Báo giá 100 dòng: tính lại giá và tồn sau mỗi thay đổi ≤ 1 giây ở máy chủ chuẩn *(Inferred, CA-xx)*.

**Ngoài phạm vi:** báo giá nhiều phương án chọn một, báo giá ngoại tệ (A-CRM-04), chữ ký số của khách, khách xác nhận qua liên kết.

---

## US-185 — In và gửi báo giá

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL · Must / M |
| Phụ thuộc | US-184, US-008 (thông tin DN, logo), cổng gửi email hiện có |
| Truy vết | CRM-F03 · D-CRM-05 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn in và gửi báo giá PDF cho khách ngay từ hệ thống, để không phải làm lại trên Excel và hệ thống biết báo giá đã gửi lúc nào.

**Acceptance criteria**

1. **PDF** — Mẫu báo giá: logo, thông tin DN (US-008), số + phiên bản, ngày, hiệu lực đến, KH, người liên hệ, dòng hàng (kể cả dòng ghi chú), CK dòng và CK tổng đơn (như `SalesOrderPdf` US-113), VAT theo thuế suất, tổng, điều kiện thanh toán/giao, ghi chú, NV bán hàng. **Không in** tồn khả dụng, giá vốn, hạn mức. Báo giá chưa `READY` in ra có dấu chìm "NHÁP".
2. **Đánh dấu đã gửi** — *Đã gửi cho khách* (gửi ngoài hệ thống: Zalo, tay) → `SENT`, lưu thời điểm, kênh (Email / Zalo / Trực tiếp / Khác), ghi một hoạt động US-111 loại tương ứng trên KH và cơ hội.
3. **Gửi email** — Khi máy chủ email đã cấu hình: hộp thoại điền sẵn người nhận (email nhận báo giá), tiêu đề "Báo giá <số> — <tên DN>", nội dung mẫu sửa được, **đính kèm PDF**. Gửi thành công → như AC 2 với kênh Email. Thất bại → báo lỗi của máy chủ, báo giá giữ nguyên trạng thái.
4. **Chưa cấu hình email** — Nút gửi email ẩn, có gợi ý "Quản trị chưa cấu hình máy chủ email"; vẫn tải PDF và đánh dấu gửi được.
5. **Gửi lại** — Gửi lại phiên bản hiện tại được nhiều lần, mỗi lần một hoạt động; không đổi trạng thái.

**Ghi chú kỹ thuật:** cổng `OutgoingMail` hiện chỉ gửi văn bản thuần — cần thêm gửi kèm tệp.

---

## US-186 — Chuyển báo giá thành đơn bán

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL · Must / M |
| Phụ thuộc | US-184, US-120, US-121, US-122, US-183 |
| Truy vết | CRM-F03 · Vision P-04 · Q-CRM-06 |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn chuyển báo giá khách đã đồng ý thành đơn bán trong một bước, giữ đúng giá đã báo, để không nhập lại và khách không thấy giá khác.

**Quy tắc giá khi chuyển (Q-CRM-06)**

| Tình huống | Đơn giá, CK trên dòng đơn |
|---|---|
| Ngày tạo đơn ≤ *Hiệu lực đến* của báo giá | **Sao chép** đơn giá, CK tay, CK tự động và chính sách CK từ dòng báo giá. Nguồn giá hiển thị "Báo giá <số>" |
| Báo giá đã `EXPIRED` | Không chuyển được (AC 4) |

**Acceptance criteria**

1. **Chuyển toàn bộ** — Từ báo giá `SENT`/`ACCEPTED` còn hiệu lực, *When* bấm *Tạo đơn bán*, *Then* đơn `DRAFT` mới được tạo theo US-120: KH, người liên hệ, địa chỉ giao mặc định, chi nhánh, kho xuất = kho tham chiếu, NV bán hàng, ngày giao dự kiến, ghi chú; dòng hàng (bỏ dòng ghi chú) với giá theo bảng trên. Báo giá → `ACCEPTED` nếu đang `SENT`. Mở form đơn để SAL kiểm tra rồi *Gửi*.
2. **Chuyển một phần** — Hộp thoại liệt kê dòng với *SL còn lại* = SL báo giá − SL đã đưa vào đơn chưa hủy; SAL nhập SL cho từng dòng (0 ≤ SL ≤ còn lại). Khi mọi dòng còn lại = 0 thì báo giá → `CONVERTED`. Hủy đơn lập từ báo giá thì SL được trả lại cho báo giá (nếu báo giá chưa hết hạn, trạng thái về `ACCEPTED`).
3. **Sửa trên đơn** — SAL được sửa dòng của đơn nháp như mọi đơn: sửa SL hoặc thêm dòng thì dòng đó **lấy giá theo bảng giá hiện hành** (US-112); dòng giữ nguyên SL, ĐVT giữ giá báo giá. Đổi KH trên đơn thì bỏ liên kết báo giá và tính lại toàn bộ giá (có hỏi xác nhận).
4. **Hết hạn** — Báo giá `EXPIRED`: nút *Tạo đơn bán* ẩn, gợi ý *Sao chép thành báo giá mới* (giá theo ngày mới, US-184 AC 3).
5. **Không đi tắt** — Đơn tạo từ báo giá đi **đúng** luồng US-120/121/122: kiểm mọi lý do phải duyệt (R-HM, R-QH, R-GT, R-CK, R-GV) với số liệu lúc gửi, giữ hàng khi `APPROVED`. Màn duyệt đơn hiện thêm "Từ báo giá <số> — đã được <người> duyệt giá ngày <ngày>" nếu báo giá đã qua duyệt (để người duyệt quyết nhanh, không tự miễn duyệt) *(A-186.1)*.
6. **KH bị chặn** — KH `Chặn bán` → không tạo đơn, báo như US-120 AC 4.
7. **Liên kết** — Đơn hiện "Từ báo giá <số>", báo giá hiện danh sách đơn đã tạo; cơ hội của báo giá tự thắng khi đơn `APPROVED` (US-183 AC 4).
8. **Quyền** — Cần quyền tạo đơn bán (US-120); người không có quyền sửa đơn giá vẫn chuyển được vì giá lấy từ báo giá đã lập/duyệt.

**Giả định cần PO xác nhận**

| ID | Giả định |
|---|---|
| A-186.1 | Đơn từ báo giá đã duyệt giá **vẫn** phải duyệt lại nếu có R-GT/R-CK (giữ nguyên tắc "không đi tắt"). Phương án khác: miễn R-GT/R-CK khi giá dòng đơn = giá dòng báo giá đã duyệt |

---

## US-187 — Dòng thời gian khách hàng 360

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAL, SAM · Must / M |
| Phụ thuộc | US-111, US-180, US-183, US-184, US-120, US-123, US-124, US-141 |
| Truy vết | CRM-F04 · Vision P-07 |

**Phát biểu:** Là **Nhân viên bán hàng**, trước khi gọi khách tôi muốn thấy mọi chuyện đã xảy ra với khách trên một dòng thời gian, để không hỏi lại điều khách đã nói và không bỏ sót việc.

**Acceptance criteria**

1. **Hoạt động/việc gắn nhiều đối tượng** — Hoạt động và việc của US-111 gắn với **một** trong: KH, lead; và **tùy chọn** một cơ hội hoặc một báo giá của KH đó. Mọi quy tắc của US-111 (sửa trong 24 giờ, nhắc EV-15, "Việc của tôi") giữ nguyên.
2. **Tab Dòng thời gian** ở màn KH (thêm vào 4 tab của US-111, đặt thứ hai sau *Tổng quan*): gộp theo thời gian giảm dần — hoạt động, việc (tạo/xong), lead đã chuyển đổi, cơ hội (tạo, đổi giai đoạn, thắng/thua), báo giá (tạo, gửi, khách đồng ý/từ chối, hết hạn), đơn bán (tạo, duyệt, hủy), phiếu giao (đã giao, thất bại), hóa đơn phát hành, phiếu thu, hàng trả lại. Mỗi mục: biểu tượng loại, thời điểm, người, tóm tắt một dòng, liên kết mở chứng từ.
3. **Lọc** — Theo loại mục (chọn nhiều), khoảng ngày, người. Mặc định 90 ngày gần nhất, tải thêm khi cuộn (trang 50 mục).
4. **Tab Cơ hội, Báo giá** ở màn KH: danh sách cơ hội (mở/đóng) và báo giá của KH.
5. **Màn lead và cơ hội** có dòng thời gian riêng chỉ gồm mục của chính chúng.
6. **Phạm vi và quyền** — Mục thuộc chứng từ người dùng không có quyền xem thì không hiện (ví dụ không có quyền xem phiếu thu thì không thấy mục thu tiền); số tiền theo quyền hiện có của màn KH.
7. **Hiệu năng** — Trang đầu ≤ 2 giây với KH có 5.000 mục *(Inferred)*.

---

## US-188 — Báo cáo phễu và dự báo doanh số

| Thuộc tính | Giá trị |
|---|---|
| Epic | E18 · Vai trò: SAM (SAL xem phần của mình) · Must / M |
| Phụ thuộc | US-183, US-184, US-186 |
| Truy vết | CRM-F06 (phần Must) · Vision §2.2 dòng 4, §10 |

**Phát biểu:** Là **Quản lý bán hàng**, tôi muốn xem phễu, tỷ lệ thắng và dự báo doanh số theo tháng, để biết doanh số sắp tới và nhân viên nào cần hỗ trợ.

**Báo cáo**

| Báo cáo | Nội dung | Chiều lọc |
|---|---|---|
| Phễu hiện tại | Theo giai đoạn `OPEN`: số cơ hội, Σ giá trị, Σ giá trị × xác suất, tuổi trung bình ở giai đoạn (ngày) | NV, chi nhánh, nguồn |
| Dự báo | Theo tháng của ngày dự kiến chốt (tháng này + 2 tháng tới, và "Quá hạn"): Σ giá trị, Σ dự báo (giá trị × xác suất), số cơ hội | NV, chi nhánh |
| Kết quả kỳ | Cơ hội đóng trong kỳ: thắng/thua (số, giá trị), **tỷ lệ thắng** = thắng / (thắng + thua) theo số và theo giá trị; lý do thua (số, %); thời gian trung bình từ tạo tới thắng | NV, chi nhánh, nguồn, kỳ |
| Chuyển đổi | Lead tạo trong kỳ → đã chuyển KH (%), theo nguồn; báo giá gửi trong kỳ → có đơn `APPROVED` (%) | Nguồn, NV, kỳ |

**Acceptance criteria**

1. **Số liệu** — Đúng các công thức trên; "giá trị × xác suất" dùng xác suất hiện tại của từng cơ hội. Cơ hội thắng/thua tính vào kỳ theo **ngày đóng**.
2. **Đối chiếu** — Tổng "Phễu hiện tại" bằng tổng các cột của bảng kanban (US-183 AC 2) với cùng bộ lọc.
3. **Bấm vào số** — Mở danh sách cơ hội/lead/báo giá tạo nên số đó.
4. **Xuất Excel** — Mỗi báo cáo xuất được, theo bộ lọc đang chọn.
5. **Phạm vi** — Theo phạm vi dữ liệu của người xem (US-005): SAL "Của tôi" chỉ thấy số của mình.
6. **Không đụng giá vốn** — Báo cáo CRM không hiện giá vốn/lãi gộp (đã có ở US-125).

**Ngoài phạm vi (CRM-2):** hoạt động theo nhân viên, mục tiêu doanh số (F07), khiếu nại quá hạn.

---

## Phân quyền mới (ma trận US-004)

| Chức năng | Quyền | SAL | SAM | ADM |
|---|---|---|---|---|
| Lead | `LEAD:VIEW/CREATE/UPDATE`, `LEAD:ASSIGN` | VIEW, CREATE, UPDATE | tất cả | tất cả |
| Cơ hội | `OPPORTUNITY:VIEW/CREATE/UPDATE`, `OPPORTUNITY:ASSIGN`, `OPPORTUNITY:REOPEN` | VIEW, CREATE, UPDATE | tất cả | tất cả |
| Báo giá | `QUOTATION:VIEW/CREATE/UPDATE/CANCEL` | tất cả | tất cả | tất cả |
| Báo cáo CRM | `CRM_REPORT:VIEW` | ✔ (phạm vi của mình) | ✔ | ✔ |
| Cấu hình CRM | `CRM_SETTING:UPDATE` | — | ✔ | ✔ |

Vai trò mặc định nhận quyền qua `DefaultRoleSync` đã có. Duyệt báo giá dùng người duyệt cấu hình ở US-006 cho loại chứng từ *Báo giá*.

## Sự kiện thông báo mới (bổ sung E11)

| Mã | Sự kiện | Người nhận | Kênh | Story |
|---|---|---|---|---|
| EV-33 | Được giao lead / cơ hội | NV phụ trách mới | In-app | US-180, US-183 |
| EV-34 | Cơ hội tới ngày dự kiến chốt mà vẫn mở | NV phụ trách | In-app | US-183 |
| EV-35 | Báo giá sắp hết hiệu lực (2 ngày) | NV bán hàng | In-app | US-184 |

Báo giá chờ duyệt / được duyệt / bị từ chối dùng EV-16, EV-17 (mở rộng cho loại chứng từ *Báo giá*).

## Thay đổi kéo theo ở epic khác

| Story | Thay đổi |
|---|---|
| US-111 | Bỏ "cơ hội bán hàng (pipeline)" khỏi Ngoài phạm vi; hoạt động/việc gắn thêm lead/cơ hội/báo giá (US-187 AC 1) |
| US-120 | Bỏ "báo giá như một chứng từ riêng có vòng đời (R2)" khỏi Ngoài phạm vi; AC 11 vẫn in "báo giá" từ đơn nháp cho DN không bật CRM. Đơn có trường liên kết báo giá; nguồn giá "Báo giá <số>" (US-186) |
| US-121 | Màn duyệt hiện thông tin báo giá đã duyệt (US-186 AC 5) |
| US-006 | Thêm loại chứng từ *Báo giá* |
| US-007 | Thêm phân hệ CRM bật/tắt được |

## Câu hỏi còn mở của E18 (không chặn viết story, cần trả lời trước khi viết mã)

| ID | Câu hỏi | Mặc định nếu chưa trả lời |
|---|---|---|
| Q-CRM-01 | Mục tiêu chính của CRM (khách mới / mua lại / giảm khiếu nại / quản lý NV)? | Ưu tiên như Vision §5 |
| Q-CRM-03 | Các bước bán hàng thật của DN; số NV bán hàng, KH, báo giá mỗi tháng | Giai đoạn mặc định ở US-182; NFR theo số *Inferred* |
| Q-CRM-10 | Ai xem lead/cơ hội của người khác; chuyển khách khi NV nghỉ | Theo US-005 + chuyển hàng loạt (US-183 AC 8) |
| A-186.1 | Đơn từ báo giá đã duyệt giá có phải duyệt lại R-GT/R-CK? | Vẫn duyệt lại |
| Tham số | Lead "chưa chăm sóc" 14 ngày, cơ hội "đứng yên" 30 ngày, hiệu lực báo giá 15 ngày, nhắc hết hạn 2 ngày, import 5.000 dòng | Như đề xuất |
