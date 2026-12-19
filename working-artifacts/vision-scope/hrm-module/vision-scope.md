# Vision & Scope — Phân hệ HRM tích hợp WMS

| Mục | Nội dung |
|---|---|
| Sản phẩm | WMS (quản lý kho theo lô/serial + bán hàng + công nợ + giá vốn), mỗi doanh nghiệp một bản cài đặt riêng (DC-05) |
| Phân hệ | **HRM: hồ sơ nhân sự và báo cáo năng suất** (mở rộng US-001 của E01 Nền tảng) |
| Mục đích | Thống nhất tầm nhìn, phạm vi và thứ tự phát hành của HRM trước khi phân rã chức năng và viết user story (epic đề xuất: **E20**) |
| Đối tượng đọc | Chủ dự án / PO, khách hàng (người quyết định phạm vi), BA, Solution Architect, Dev lead, QA |
| Ngày · Phiên bản | 2026-12-14 · **Draft v0.1** |
| Tác giả · Người duyệt | BA Agent · *Chưa duyệt* |
| Trạng thái | Phạm vi lớn đã chốt (§1.3). Còn 9 câu hỏi ở §9; các phần phụ thuộc vào câu trả lời được đánh dấu **Inferred** hoặc **Open**. Story cả ba đợt HRM-1, HRM-2, HRM-3 đã viết: [E20](../../user-stories/mes-api-warehouse/E20-hrm.md) v0.3 (2026-12-14) |

**Nhãn độ tin cậy:** **Confirmed** (có trong tài liệu đã duyệt, trong mã, hoặc chủ dự án đã chốt) · **Inferred** (BA đề xuất theo thông lệ, cần xác nhận) · **Open** (chưa đủ thông tin).

---

## 1. Giới thiệu

### 1.1 Bối cảnh

Yêu cầu ban đầu: *"thêm module HRM cho hệ thống"*. Ngày 2026-12-14, chủ dự án đã chốt phạm vi lớn qua bảng hỏi (§1.3). Tài liệu này:

- ghi lại những gì sản phẩm **đã có** về nhân sự (§2.4). Phần này nhiều hơn dự kiến, vì US-001 đã có mã nhân viên, phòng ban, chức danh và quản lý trực tiếp;
- đề xuất phần HRM **còn thiếu** và cách gắn vào phần đã có (§4, §5);
- liệt kê các quyết định cần khách hàng đưa ra trước khi viết story (§9).

Tài liệu thay thế [danh sách tính năng sơ bộ](feature-list.md) v0.1. Mã tính năng giữ nguyên, riêng HRM-F01 được sửa sau khi đối chiếu mã (§2.4).

### 1.2 Tài liệu đã đọc

| Tài liệu | Phiên bản | Dùng cho | Độ tin cậy |
|---|---|---|---|
| [Product Brief](../mes-api-warehouse/product-brief.md) §0 | v0.5 | DC-01…DC-08, mô hình triển khai | Confirmed |
| [E01 Nền tảng](../../user-stories/mes-api-warehouse/E01-nen-tang.md) US-001, US-002, US-005, US-006, US-007 | — | Người dùng, phòng ban, quản lý trực tiếp, vai trò, duyệt, bật/tắt phân hệ | Confirmed |
| [E17 Điều phối giao hàng](../../user-stories/mes-api-warehouse/E17-dieu-phoi-giao-hang.md), [E18 CRM](../../user-stories/mes-api-warehouse/E18-crm.md) | — | Nguồn dữ liệu cho báo cáo giao hàng và bán hàng | Confirmed |
| [Vision & Scope CRM](../crm-module/vision-scope.md) | v0.2 | Mẫu cách mở rộng một phân hệ trong R2 | Confirmed |
| [PROGRESS.md](../../../PROGRESS.md) | 2026-12-14 | Trạng thái R1 (đang ở M9) | Confirmed |
| `wms-orchestration`: `AppUser`, migration `V1_3__user_profile`, `V1_22__department` | — | Dữ liệu nhân sự đã có | Confirmed (mã) |
| Migration các module `wms-warehouse`, `wms-sales`, `wms-finance` | — | Cột "người thực hiện" làm nguồn cho báo cáo năng suất | Confirmed (mã) |

**Chưa có:** biên bản phỏng vấn về HRM; tên và định dạng nhập/xuất của máy chấm công và phần mềm lương khách hàng đang dùng (Q-HRM-01); số nhân viên; danh sách chỉ số năng suất khách hàng quan tâm.

### 1.3 Quyết định đã chốt

| ID | Quyết định | Nguồn | Độ tin cậy |
|---|---|---|---|
| D-HRM-01 | Phạm vi gồm **hồ sơ nhân sự**: nhân viên, phòng ban, chức danh, hợp đồng, liên kết với tài khoản đăng nhập | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-02 | Có **báo cáo năng suất** từ dữ liệu WMS đã có. Số liệu **không** tự động tính vào lương hay thưởng | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-03 | Doanh nghiệp **đã có máy chấm công và phần mềm lương**. Chấm công, nghỉ phép và tính lương nằm ngoài WMS | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-04 | HRM thuộc **R2**, làm sau go-live R1 | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-05 | Phần mềm lương đang dùng là **MISA (AMIS / SME)**. Xuất danh sách nhân viên theo mẫu nhập của MISA (Q-HRM-01, một phần) | Chủ dự án, 2026-12-14 | Confirmed (còn chờ file mẫu, AMIS hay SME) |
| D-HRM-06 | **Chỉ quản lý** được xem hồ sơ nhân viên và báo cáo năng suất. Nhân viên không tự xem hồ sơ hay năng suất của mình qua WMS (Q-HRM-03) | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-07 | **Mỗi người một tài khoản** PDA, không dùng tài khoản chung. Vì vậy US-196 không cần làm trước go-live R1 (Q-HRM-08, Q-HRM-09) | Chủ dự án, 2026-12-14 | Confirmed |
| D-HRM-08 | Hợp đồng: 4 loại mặc định, **không** cảnh báo theo Bộ luật Lao động khi lưu; mỗi nhân viên một hợp đồng hiệu lực tại một thời điểm; nhắc hạn trước 30 ngày (HĐ) và 7 ngày (thử việc), chỉ trong ứng dụng (Q-HRM-13, 14, 15) | Chủ dự án, 2026-12-14 | Confirmed |

---

## 2. Định vị

### 2.1 Cơ hội kinh doanh

Sau go-live R1, mọi thao tác kho, bán hàng và giao hàng đều ghi lại **ai đã làm**. Đây là nguồn số liệu năng suất mà phần mềm chấm công hay phần mềm lương không có. Hiện số liệu này chỉ nằm rải rác trên từng chứng từ, chưa tổng hợp theo người.

Hồ sơ nhân viên hiện gắn liền với tài khoản đăng nhập (US-001). Vì vậy những người làm việc trong kho mà không đăng nhập (bốc xếp, tài xế) không có hồ sơ, và nhân viên nghỉ việc chỉ được biểu diễn bằng một tài khoản bị khóa. *(Inferred: cần khách hàng xác nhận ở Q-HRM-02.)*

### 2.2 Phát biểu vấn đề

| Vấn đề | Ai bị ảnh hưởng | Tác động | Giải pháp tốt sẽ mang lại |
|---|---|---|---|
| Không biết mỗi nhân viên kho làm được bao nhiêu việc | Trưởng kho (WHM), giám đốc | Chia ca và chia việc theo cảm tính; khó phát hiện người quá tải hoặc cần đào tạo | Báo cáo số phiếu, số dòng, số lượng nhận/soạn/xuất/kiểm kê theo người và theo kỳ |
| Tài xế được ghi bằng văn bản tự do trên phiếu giao | Điều phối giao hàng, WHM | Không thống kê được số lần giao và tỷ lệ giao thành công theo tài xế | Tài xế được chọn từ danh sách nhân viên |
| Người không đăng nhập (bốc xếp, tài xế) không có hồ sơ | HR / hành chính, WHM | Thông tin nhân sự kho phải giữ ở Excel riêng, lệch với WMS | Mọi nhân viên có hồ sơ; tài khoản đăng nhập là tùy chọn |
| Nhân viên nghỉ việc nhưng còn việc dở (đợt soạn, cơ hội CRM, khách hàng phụ trách, công nợ) | WHM, SAM, ACC | Việc bị bỏ rơi, khách không có người chăm sóc | Khi cho nghỉ việc, hệ thống liệt kê việc dở và cho phép chuyển giao |
| Hợp đồng và thử việc hết hạn mà không ai nhắc | HR / hành chính | Rủi ro tuân thủ luật lao động | Cảnh báo trước khi hết hạn |
| Phần mềm lương phải nhập danh sách nhân viên lại bằng tay | HR / kế toán lương | Sai mã, sai phòng ban | Xuất danh sách nhân viên theo định dạng phần mềm lương |

### 2.3 Định vị sản phẩm

> **Dành cho** doanh nghiệp thương mại, phân phối đã dùng WMS để vận hành kho, bán hàng và công nợ,
> **cần** biết ai đang làm việc gì và làm được bao nhiêu,
> **phân hệ HRM** quản lý hồ sơ nhân viên và báo cáo năng suất **dựa trên chính các chứng từ WMS mà nhân viên đã tạo**,
> **mang lại** một danh sách nhân viên thống nhất cho cả kho, bán hàng và giao hàng, cùng số liệu năng suất không cần nhập thêm.
> **Khác với** phần mềm HR hay phần mềm chấm công độc lập (biết giờ công nhưng không biết khối lượng việc), HRM của WMS **đo năng suất từ thao tác thật trên hàng hóa**. HRM của WMS **không thay** phần mềm lương hiện có mà xuất dữ liệu sang đó.

### 2.4 Hiện trạng: những gì sản phẩm đã có

| Năng lực | Đã có trong WMS | Nguồn | Độ tin cậy |
|---|---|---|---|
| Người dùng: họ tên, email, mã nhân viên (duy nhất), SĐT, chức danh (văn bản tự do), trạng thái Hoạt động/Khóa | Có | US-001, `app_user`, `V1_3__user_profile` | Confirmed |
| Phòng ban: **danh sách phẳng**, mỗi người dùng thuộc tối đa một phòng ban | Có | US-001, `V1_22__department` | Confirmed |
| Quản lý trực tiếp, dùng làm người duyệt ở bước "Quản lý trực tiếp của người lập" | Có | US-001 AC 9, US-006, `app_user.manager_id` | Confirmed |
| Chi nhánh làm việc, kho được phép | Có | US-001, US-002 | Confirmed |
| Không xóa người dùng đã thao tác chứng từ, chỉ khóa | Có | US-001 AC 7 (D-03) | Confirmed |
| Vai trò, ma trận quyền, phạm vi dữ liệu | Có | US-005 | Confirmed |
| Bật/tắt phân hệ, nhật ký thay đổi, thông báo theo sự kiện, gửi email dùng chung (SMTP/Graph/Gmail) | Có (dùng chung) | US-007, US-004, US-102, PROGRESS 2026-12-14 | Confirmed |
| Cột "người thực hiện" trên chứng từ | Có, nhưng **phần lớn lưu tên đăng nhập dạng chuỗi** (`picked_by`, `received_by`, `issued_by`, `counted_by`, `approved_by`…); chỉ một số cột lưu id (`counted_by_id`, `assignee_user_id`, `owner_user_id`, `performed_by_user_id`) | Migration các module | Confirmed |
| Tài xế trên phiếu giao | **Văn bản tự do** (`driver VARCHAR(200)`) | Migration sales | Confirmed |
| Nhân viên bán hàng phụ trách KH, công nợ, lead/cơ hội CRM | Có (theo id người dùng) | US-110, `V1_7__debt_sales_user`, E18 | Confirmed |
| Hồ sơ nhân viên **không có** tài khoản đăng nhập | **Chưa có** | — | — |
| Ngày vào làm, ngày nghỉ việc, trạng thái thử việc / đã nghỉ | **Chưa có** | — | — |
| Hợp đồng lao động, giấy tờ, chứng chỉ | **Chưa có** | — | — |
| Báo cáo năng suất theo người | **Chưa có** | — | — |

**Kết luận:** HRM không phải một hệ thống mới tách rời. Đây là phần **mở rộng của US-001**. HRM tách khái niệm *nhân viên* khỏi *tài khoản đăng nhập*, bổ sung vòng đời làm việc, và **khai thác dữ liệu "ai đã làm" mà WMS đang ghi**. Phòng ban và quản lý trực tiếp **dùng lại** dữ liệu đã có, không tạo bản thứ hai.

---

## 3. Bên liên quan và người dùng

### 3.1 Bên liên quan

| Vai trò | Đại diện cho | Trách nhiệm với HRM | Quyền quyết định |
|---|---|---|---|
| Khách hàng (doanh nghiệp sử dụng) | Chủ doanh nghiệp / giám đốc | Nêu mục tiêu, duyệt phạm vi, trả lời §9, xác nhận cách xử lý dữ liệu cá nhân | Phạm vi, ưu tiên, thời điểm phát hành |
| Chủ dự án / PO | Sản phẩm WMS | Cân phạm vi HRM với R1 (M9) và CRM (E18) | Thứ tự xây dựng |
| Pháp chế / người phụ trách bảo vệ dữ liệu của khách hàng | Doanh nghiệp | Xác nhận trường dữ liệu cá nhân được thu thập và căn cứ xử lý (Nghị định 13/2023) | Danh sách trường nhạy cảm |
| BA | — | Phân rã, viết story, truy vết | Đề xuất |
| Solution Architect / Dev lead | — | Đặt HRM vào kiến trúc modular monolith, ADR (§4.3) | Thiết kế kỹ thuật |
| QA | — | Chiến lược kiểm thử, đặc biệt là độ đúng số liệu năng suất | Tiêu chí chất lượng |

### 3.2 Người dùng

| Vai trò | Mã | Mới? | Dùng HRM để | Thành công khi |
|---|---|---|---|---|
| Nhân sự / hành chính | HRA | **Mới**, đã chốt 2026-12-14 (Q-HRM-07) | Tạo và cập nhật hồ sơ, hợp đồng; cho nghỉ việc; xuất danh sách cho phần mềm lương | Danh sách nhân viên trong WMS khớp phần mềm lương; không hợp đồng nào hết hạn mà không biết |
| Trưởng kho | WHM | Có sẵn | Xem năng suất nhân viên kho; chọn người cho đợt soạn và chuyến giao | Biết ai quá tải, ai cần hỗ trợ; chia việc dựa trên số liệu |
| Quản lý bán hàng | SAM | Có sẵn | Xem hiệu quả bán hàng theo nhân viên; chuyển giao khách hàng khi nhân viên nghỉ | Không khách nào mất người phụ trách |
| Giám đốc / chủ doanh nghiệp | — | Dùng vai trò hiện có hoặc vai trò mới (Q-HRM-03) | Xem tổng hợp năng suất toàn công ty | Thấy xu hướng năng suất theo tháng |
| Nhân viên kho, bán hàng, tài xế | WHK, SAL | Có sẵn | Không xem hồ sơ hay năng suất qua HRM (D-HRM-06); là đối tượng được đo | — |
| Quản trị hệ thống | ADM | Có sẵn | Bật phân hệ HRM, cấu hình danh mục, phân quyền | Cấu hình được mà không cần sửa mã |

### 3.3 Môi trường người dùng *(Inferred, chờ Q-HRM-05)*

- HR và quản lý làm việc trên **web**. Nhân viên kho dùng PDA cho nghiệp vụ; PDA **không** dùng cho HRM ở đợt này.
- Số nhân viên dự kiến mỗi doanh nghiệp: chưa có. Doanh nghiệp vừa và nhỏ (DC-01) thường có từ vài chục tới vài trăm người.
- Khối lượng chứng từ làm nguồn cho báo cáo: theo NFR hiện có (ví dụ 2.000 lần giao ở E17). Báo cáo năng suất phải tổng hợp trên toàn bộ khối lượng đó.

---

## 4. Tổng quan sản phẩm

### 4.1 Ngữ cảnh

```
                +---------------------- WMS (một bản cài đặt) ----------------------+
                |                                                                    |
                |   +------------- HRM (mới) --------------+                         |
                |   | Nhân viên, Chức danh, Hợp đồng,      |   liên kết 0..1         |
                |   | Giấy tờ, Lịch sử công tác            |<----------------------+ |
                |   | Báo cáo năng suất                    |                       | |
                |   +---+-------------------+--------------+                       | |
                |       | đọc "ai đã làm"   | chọn tài xế,           +-------------+-+
                |       |                   | chuyển giao việc       | Nền tảng (có)  |
                |   +---v------+  +---------v-+  +------------+      | Tài khoản,     |
                |   | Kho      |  | Bán hàng, |  | Công nợ    |      | Phòng ban, QL  |
                |   | nhận/soạn|  | Giao, CRM |  |            |      | trực tiếp, Quyền|
                |   | xuất/KK  |  |           |  |            |      | Duyệt, Audit   |
                |   +----------+  +-----------+  +------------+      +----------------+
                +---------------------------+----------------------------------------+
                                            | xuất Excel/CSV (định dạng chờ Q-HRM-01)
                              Phần mềm lương, máy chấm công của doanh nghiệp (có sẵn)
```

### 4.2 Nguyên tắc tích hợp *(đề xuất)*

| # | Nguyên tắc | Lý do |
|---|---|---|
| P-01 | **Nhân viên** là thực thể mới. **Tài khoản đăng nhập** (`app_user`) vẫn là chuẩn duy nhất cho xác thực và phân quyền. Một nhân viên có **0 hoặc 1** tài khoản; một tài khoản gắn **0 hoặc 1** nhân viên (tài khoản kỹ thuật như ADM khởi tạo có thể không gắn nhân viên) | Không phá xác thực và phân quyền đã kiểm chứng; mở được hồ sơ cho người không đăng nhập |
| P-02 | **Phòng ban** và **quản lý trực tiếp** dùng lại dữ liệu đã có của US-001. HRM chỉ mở rộng (thêm cấp cha, trưởng bộ phận), không tạo bảng thứ hai | US-006 đang dùng quản lý trực tiếp để chọn người duyệt; hai nguồn sẽ lệch nhau |
| P-03 | Những trường đang nằm trên `app_user` (mã NV, SĐT, chức danh, phòng ban, quản lý trực tiếp) có **một nguồn duy nhất** sau khi bật HRM. Nguồn đó là `app_user` hay hồ sơ nhân viên do Solution Architect quyết định (§4.3); màn Người dùng phải hiển thị cùng giá trị | Tránh sửa ở hai nơi |
| P-04 | Báo cáo năng suất **chỉ đọc** chứng từ đã có, không yêu cầu nhân viên nhập thêm | Số liệu đến từ thao tác thật; không tăng việc cho kho |
| P-05 | Số liệu năng suất **không** đi vào lương hay thưởng (D-HRM-02). Không có công thức KPI trong hệ thống | Giữ phạm vi; tránh tranh chấp lao động |
| P-06 | HRM là **phân hệ bật/tắt được** (US-007). Khi tắt HRM, US-001 vẫn chạy như hiện nay | DC-05 |
| P-07 | Dùng lại audit, thông báo theo sự kiện, cảnh báo, gửi email dùng chung, đính kèm tệp, tab Lịch sử | Không xây lại năng lực nền |
| P-08 | Chấm công và lương ở hệ thống của doanh nghiệp. WMS **xuất** dữ liệu nhân viên ra, không nhận lương về | D-HRM-03 |

### 4.3 Câu hỏi kiến trúc chuyển cho Solution Architect

Đây không phải quyết định của BA. Các câu hỏi được ghi lại để làm ADR:

- HRM là module Maven riêng (`wms-hrm`, schema `hrm`) hay nằm trong `wms-orchestration` cạnh `app_user`? Cần cân nhắc quy tắc ArchUnit và việc các module khác (kho, bán hàng) phải tra cứu nhân viên qua cổng trong `wms-core`.
- Trường đang nằm trên `app_user` (P-03) chuyển sang hồ sơ nhân viên, hay giữ nguyên và hồ sơ nhân viên tham chiếu tới?
- Bổ sung cột `*_by_id` (HRM-F21): thêm vào từng bảng chứng từ, hay dựng một bảng sự kiện thao tác chung (ai, làm gì, chứng từ nào, số lượng, lúc nào) để báo cáo đọc từ đó? Phương án thứ hai giảm truy vấn chéo module nhưng phải ghi ở mọi điểm thao tác.
- Cách backfill id cho dữ liệu lịch sử đang lưu tên đăng nhập, và cách xử lý tên không còn khớp.
- Mã hóa hoặc che các trường cá nhân nhạy cảm (CCCD, địa chỉ, ngày sinh) ở tầng lưu trữ hay tầng hiển thị.

### 4.4 Dữ liệu chính *(mức khái niệm)*

| Đối tượng | Liên kết | Ghi chú |
|---|---|---|
| Nhân viên | 0..1 `app_user`; phòng ban; chức danh; chi nhánh/kho làm việc; quản lý trực tiếp (là nhân viên) | Mã NV, thông tin cá nhân, ngày vào làm, ngày nghỉ việc, trạng thái, loại nhân viên (nội bộ / thuê ngoài), mã chấm công |
| Phòng ban | mở rộng `department` hiện có | Thêm phòng ban cha, trưởng bộ phận, chi nhánh *(Inferred)* |
| Chức danh | nhân viên | Thay ô văn bản `job_title` |
| Hợp đồng lao động | nhân viên | Loại, số, từ ngày, đến ngày, tệp đính kèm. **Không lưu lương** |
| Giấy tờ / chứng chỉ | nhân viên | Loại, số, ngày hết hạn, tệp |
| Lịch sử công tác | nhân viên | Đổi phòng ban, chức danh, chi nhánh, trạng thái (từ audit) |
| Thao tác (nguồn năng suất) | nhân viên, chứng từ | Lấy từ các cột người thực hiện hoặc bảng sự kiện (§4.3) |

---

## 5. Tính năng

Ưu tiên theo MoSCoW **trong phân hệ HRM**, không phải cho cả sản phẩm. Phạm vi lớn đã Confirmed (§1.3); chi tiết từng tính năng là **Inferred**.

| ID | Tính năng | Mô tả | Lợi ích cho người dùng | Ưu tiên | Dựa trên |
|---|---|---|---|---|---|
| HRM-F01 | Phòng ban nhiều cấp | **Mở rộng** danh sách phẳng hiện có: phòng ban cha, trưởng bộ phận, chi nhánh | Báo cáo gộp theo khối (Kho, Kinh doanh…) | Should | §2.4; sửa so với bản sơ bộ (đã có danh sách phẳng) |
| HRM-F02 | Danh mục chức danh | Thay ô văn bản `job_title`; chuyển giá trị cũ thành danh mục khi nâng cấp | Lọc và báo cáo theo chức danh không bị lệch chính tả | Must | §2.4 |
| HRM-F03 | Sơ đồ tổ chức | Cây phòng ban → nhân viên, theo quản lý trực tiếp | Nhìn nhanh cơ cấu | Could | — |
| HRM-F10 | Hồ sơ nhân viên tách khỏi tài khoản | Thực thể nhân viên riêng, có hoặc không có tài khoản (P-01). Tạo tài khoản từ hồ sơ, hoặc gắn tài khoản có sẵn | Quản lý được bốc xếp, tài xế không đăng nhập | Must | §2.2 dòng 3; Q-HRM-02 |
| HRM-F11 | Thông tin cơ bản | Mã NV, họ tên, ngày sinh, giới tính, CCCD, SĐT, email, địa chỉ, phòng ban, chức danh, chi nhánh/kho, ngày vào làm, quản lý trực tiếp, loại nhân viên, mã chấm công. Trường cụ thể chờ Q-HRM-04 | Một nơi tra cứu thông tin nhân viên | Must | D-HRM-01 |
| HRM-F12 | Vòng đời làm việc | Thử việc → Chính thức → Tạm nghỉ → Đã nghỉ việc; ngày hiệu lực; khi nghỉ việc thì **khóa tài khoản liên kết** (dùng US-001 AC 4) | Không còn tài khoản của người đã nghỉ | Must | §2.2 dòng 4 |
| HRM-F13 | Chuyển dữ liệu khi nâng cấp | Tạo hồ sơ nhân viên từ mọi `app_user` có mã NV hoặc họ tên; giữ phòng ban, quản lý trực tiếp, chức danh | Bật HRM không phải nhập lại | Must | §2.4 |
| HRM-F14 | Hợp đồng lao động | Loại, số, thời hạn, tệp đính kèm; **không lưu lương** | Biết ai đang ở loại hợp đồng nào | Should | D-HRM-01 |
| HRM-F15 | Cảnh báo hết hạn | Hợp đồng, thử việc, giấy tờ sắp hết hạn: thông báo trong hệ thống và email trước N ngày (cấu hình được) | Không bỏ sót gia hạn | Should | §2.2 dòng 5 |
| HRM-F16 | Lịch sử công tác | Đổi phòng ban, chức danh, chi nhánh, trạng thái, xem trên tab Lịch sử | Tra lại quá trình làm việc | Should | P-07 |
| HRM-F17 | Giấy tờ / chứng chỉ | Ví dụ bằng lái xe nâng, chứng chỉ an toàn, giấy phép lái xe của tài xế; có ngày hết hạn | Không giao xe nâng cho người hết chứng chỉ | Could | — |
| HRM-F18 | Nhập/xuất Excel nhân viên | Nhập hàng loạt khi khởi tạo, có kiểm lỗi từng dòng; xuất danh sách | Khởi tạo nhanh | Should | — |
| HRM-F19 | Bảo vệ dữ liệu cá nhân | Quyền riêng để xem và sửa trường nhạy cảm; che dữ liệu khi không có quyền; ghi nhật ký **cả lượt xem** trường nhạy cảm; chỉ lưu trường đã được duyệt | Tuân thủ Nghị định 13/2023 | Must | §7.3 |
| HRM-F20 | Chọn tài xế từ danh sách nhân viên | Phiếu giao và chuyến giao chọn nhân viên có chức danh hoặc nhóm "Tài xế"; vẫn cho nhập tay với tài xế của đơn vị vận chuyển ngoài (US-179) | Thống kê được theo tài xế | Should | §2.2 dòng 2 |
| HRM-F21 | Ghi id người thực hiện | Mọi chứng từ dùng cho báo cáo năng suất ghi **id** người thực hiện, kèm backfill dữ liệu cũ theo tên đăng nhập (cách làm theo §4.3) | Báo cáo không sai khi đổi tên đăng nhập | Must (điều kiện của F30) | §2.4; R-HRM-01 |
| HRM-F22 | Chuyển giao việc khi nghỉ việc | Khi cho nghỉ việc: liệt kê đợt soạn, chuyến giao, việc, khách hàng phụ trách, lead/cơ hội CRM, công nợ đang theo dõi; chọn người nhận; ghi audit | Không việc nào bị bỏ rơi | Should | §2.2 dòng 4 |
| HRM-F30 | Năng suất kho | Theo nhân viên và kỳ: số phiếu, số dòng, số lượng (theo ĐVT cơ sở) **nhận, soạn, xuất, kiểm kê**; so sánh với kỳ trước | WHM chia việc dựa trên số liệu | Must | D-HRM-02 |
| HRM-F31 | Năng suất giao hàng | Số lần giao, thành công/thất bại, đúng hẹn theo tài xế (E17) | Đánh giá tài xế | Should | Phụ thuộc F20 |
| HRM-F32 | Hiệu quả bán hàng | Doanh số, số đơn, công nợ quá hạn, tỷ lệ chuyển đổi lead/cơ hội theo nhân viên (E15, E18) | SAM có một màn tổng hợp | Should | E18 đã có báo cáo phễu riêng; F32 chỉ gom theo người |
| HRM-F33 | Chất lượng thao tác | Số lần soạn sai hoặc phải điều chỉnh, chênh lệch kiểm kê theo người đếm | Phát hiện nhu cầu đào tạo | Could | — |
| HRM-F34 | Lọc, xem chi tiết và xuất | Lọc theo chi nhánh, kho, phòng ban, chức danh, kỳ; bấm vào số để xem danh sách chứng từ gốc; xuất Excel | Kiểm chứng được từng con số | Must | P-04 |
| HRM-F35 | Tab "Năng suất" trên Dashboard | Xu hướng theo tuần; không xếp hạng công khai mặc định | Theo dõi nhanh | Could | R-HRM-03 |
| HRM-F40 | Xuất cho phần mềm lương | Danh sách nhân viên (mã NV, mã chấm công, phòng ban, chức danh, trạng thái, ngày vào/nghỉ) theo định dạng phần mềm lương | Không nhập lại bằng tay | Should | D-HRM-03; Open: Q-HRM-01 |
| HRM-F41 | Mã chấm công | Lưu mã chấm công trên hồ sơ; kiểm tra trùng | Ghép được dữ liệu với máy chấm công | Should | Open: Q-HRM-01 |
| HRM-F42 | Nhập giờ công để tính năng suất theo giờ | Nhập file chấm công, tính ví dụ "số dòng soạn / giờ công" | Năng suất công bằng hơn giữa người làm đủ ca và nửa ca | Could | Open: Q-HRM-01, Q-HRM-06 |

---

## 6. Phạm vi

### 6.1 Trong phạm vi *(đề xuất, chờ duyệt)*

| Đợt | Tính năng | Kết quả có thể kiểm chứng |
|---|---|---|
| **HRM-1: Nền dữ liệu** | F02, F10, F11, F12, F13, F19, F21 | Mọi người dùng hiện có đều có hồ sơ nhân viên sau khi nâng cấp. Tạo được nhân viên không có tài khoản. Cho nghỉ việc thì tài khoản bị khóa. Mọi chứng từ nguồn năng suất có id người thực hiện, kể cả dữ liệu cũ |
| **HRM-2: Năng suất kho** | F30, F34, F20, F22 | WHM xem được năng suất nhận/soạn/xuất/kiểm kê theo người và đối chiếu được với chứng từ gốc. Chọn được tài xế từ danh sách. Cho nghỉ việc thì thấy và chuyển giao được việc dở |
| **HRM-3: Hồ sơ đầy đủ và tích hợp** | F01, F14, F15, F16, F18, F31, F32, F40, F41 | Hợp đồng sắp hết hạn có cảnh báo. File xuất mở được trong phần mềm lương của khách hàng. Có báo cáo giao hàng và bán hàng theo người |
| Sau | F03, F17, F33, F35, F42 | Theo phản hồi người dùng |

### 6.2 Ngoài phạm vi

- Chấm công, ca làm, tăng ca, nghỉ phép, đơn từ (D-HRM-03).
- Tính lương, BHXH, BHYT, thuế TNCN, phiếu lương; lưu mức lương trên hồ sơ (D-HRM-03).
- Tính KPI, hoa hồng hoặc thưởng từ số liệu năng suất (D-HRM-02).
- Tuyển dụng, đào tạo, đánh giá định kỳ, khen thưởng và kỷ luật.
- Cổng tự phục vụ cho nhân viên (tự sửa hồ sơ, xin nghỉ).
- Ứng dụng HRM trên PDA hoặc điện thoại riêng.
- Đồng bộ hai chiều thời gian thực với máy chấm công hoặc phần mềm lương; chỉ xuất file (P-08).
- Nhiều pháp nhân trong một bản cài đặt (DC-05).

### 6.3 Vị trí trong lộ trình sản phẩm

- R1 đã viết xong mã và đang ở **M9 (kiểm chứng và go-live)**; CRM (E18) đang làm dở trong R2.
- HRM thuộc **R2** (D-HRM-04). **Đề xuất:** bắt đầu HRM-1 sau khi R1 go-live và sau đợt CRM đang làm, vì HRM-1 sửa vào US-001 và các bảng chứng từ đã kiểm chứng ở M9.
- **Không có ngoại lệ:** HRM-F21 (ghi id người thực hiện) làm cùng HRM-1 trong R2; dữ liệu cũ quy lại bằng US-197 vì mỗi người một tài khoản (D-HRM-07).
- Khi HRM vào R2, cần sửa phần "Ngoài phạm vi" của US-001, §0.6 của Product Brief, và README danh sách epic (thêm E20).

---

## 7. Giả định, phụ thuộc, ràng buộc, rủi ro

### 7.1 Giả định

| ID | Giả định | Người xác nhận |
|---|---|---|
| A-HRM-01 | Có người làm việc trong kho mà không cần đăng nhập WMS (bốc xếp, tài xế) và doanh nghiệp muốn quản lý họ | Khách hàng (Q-HRM-02) |
| A-HRM-02 | Phần mềm lương nhận được danh sách nhân viên qua file Excel hoặc CSV | Khách hàng (Q-HRM-01) |
| A-HRM-03 | Mã nhân viên trong WMS là mã dùng chung với phần mềm lương; mã chấm công có thể khác | Khách hàng (Q-HRM-01) |
| A-HRM-04 | Đo năng suất theo **người thực hiện cuối cùng** trên chứng từ; việc làm theo nhóm (nhiều người cùng soạn một đợt) được tính cho mọi người trong nhóm, không chia nhỏ | PO (Q-HRM-06) |
| A-HRM-05 | Một bản cài đặt = một doanh nghiệp; nhân viên thuộc một pháp nhân | DC-05 |

### 7.2 Phụ thuộc

| ID | Phụ thuộc | Ảnh hưởng tới |
|---|---|---|
| D-HRM-D01 | US-001, US-005, US-006 ổn định; các thay đổi của HRM không làm hỏng người duyệt "Quản lý trực tiếp" | F10, F12, F13 |
| D-HRM-D02 | R1 go-live và dữ liệu thật trên PostgreSQL (M9) | Backfill F21, kiểm chứng F30 |
| D-HRM-D03 | ADR về vị trí module và cách ghi người thực hiện (§4.3) | F10, F21, F30 |
| D-HRM-D04 | Khách hàng cung cấp tên, file mẫu và định dạng của phần mềm lương và máy chấm công | F40, F41, F42 |
| D-HRM-D05 | E17 (giao hàng) và US-179 (đơn vị vận chuyển) | F20, F31 |
| D-HRM-D06 | E18 (CRM) và E15 (công nợ) | F22, F32 |

### 7.3 Ràng buộc

- Cùng mã nguồn cho mọi khách hàng; khác biệt giữa các doanh nghiệp xử lý bằng cấu hình (DC-05).
- Kiến trúc modular monolith, Java 21 / Spring Boot, PostgreSQL, React + antd (ADR hiện có).
- **Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân:** CCCD, địa chỉ, ngày sinh là dữ liệu cá nhân cơ bản. Một số thông tin (ví dụ sức khỏe) là dữ liệu nhạy cảm và **không** thu thập ở đợt này. Cần có căn cứ xử lý, chỉ thu thập trường cần thiết, giới hạn người truy cập và ghi nhật ký. *Đây là thông tin chung, không phải tư vấn pháp lý; khách hàng cần pháp chế xác nhận.*
- Bộ luật Lao động 2019 quy định thời hạn thử việc và loại hợp đồng. Danh sách loại hợp đồng phải cấu hình được, không cố định trong mã. WMS không kiểm tra hay cảnh báo các quy định này (D-HRM-08).
- Không xóa nhân viên đã thao tác chứng từ, chỉ cho nghỉ việc (giống US-001 AC 7).

### 7.4 Rủi ro

| ID | Rủi ro | Mức | Giảm thiểu |
|---|---|---|---|
| R-HRM-01 | Cột người thực hiện lưu tên đăng nhập dạng chuỗi. Tên đăng nhập không đổi được (US-001), nên ghép về tài khoản là chắc chắn. Rủi ro thật nằm ở **tài khoản dùng chung** (nhiều người dùng một tài khoản PDA) và **tài khoản gắn lại cho người khác**, khiến không biết ai thực sự làm *(sửa 2026-12-14 khi viết E20)* | Trung bình | US-196 ghi nhân viên tại thời điểm thao tác; US-192 AC 5 chặn gắn lại tài khoản đã có thao tác; US-197 cho đánh dấu tài khoản dùng chung; hỏi Q-HRM-09 |
| R-HRM-02 | Sửa US-001 làm hỏng phân quyền hoặc luồng duyệt đã kiểm chứng | Cao | P-01, P-02; test hồi quy US-001, US-005, US-006 là điều kiện xong HRM-1 |
| R-HRM-03 | Báo cáo năng suất bị dùng để kỷ luật mà không xét bối cảnh (độ khó đơn, ca làm, việc theo nhóm), gây tranh chấp | Trung bình | Ghi rõ cách tính trên báo cáo; không xếp hạng công khai mặc định; giới hạn người xem (Q-HRM-03); không đưa vào lương (D-HRM-02) |
| R-HRM-04 | Lộ dữ liệu cá nhân | Trung bình | F19; xuất Excel trường nhạy cảm cần quyền riêng và được ghi audit |
| R-HRM-05 | Báo cáo tổng hợp trên nhiều module chạy chậm khi dữ liệu lớn | Trung bình | Đặt NFR khi có Q-HRM-05; Solution Architect chọn phương án ở §4.3 |
| R-HRM-06 | Hai nguồn dữ liệu nhân viên (WMS và phần mềm lương) lệch nhau | Thấp | WMS là nguồn của danh sách nhân viên; xuất định kỳ (F40) |

---

## 8. Yêu cầu khác *(mức chủ đề, chi tiết ở story)*

| Chủ đề | Yêu cầu |
|---|---|
| Phân quyền | Quyền mới theo ma trận US-005, ví dụ `EMPLOYEE:*`, `EMPLOYEE_SENSITIVE:VIEW`, `EMPLOYEE_CONTRACT:*`, `PRODUCTIVITY_REPORT:VIEW`. Vai trò mặc định đồng bộ bằng `DefaultRoleSync` |
| Phạm vi dữ liệu | Theo US-005: Của tôi / Chi nhánh / Toàn công ty, áp dụng cho cả hồ sơ và báo cáo năng suất |
| Audit | Tạo/sửa hồ sơ, đổi trạng thái, gắn/gỡ tài khoản, chuyển giao việc; **lượt xem** trường nhạy cảm |
| Di chuyển dữ liệu | F13 (từ `app_user`), F18 (Excel), backfill F21. Chạy được trên DB đã có dữ liệu (SP-02) |
| Báo cáo | Mọi con số bấm vào được để xem chứng từ gốc; ghi rõ cách tính |
| Ngôn ngữ | vi/en như hệ thống hiện tại |
| Hiệu năng | Chưa đặt số; cần Q-HRM-05 |
| Bật/tắt | HRM tắt thì US-001 chạy như cũ; dữ liệu HRM được giữ lại |

---

## 9. Câu hỏi cần khách hàng quyết định

| ID | Câu hỏi | Đề xuất của BA | Ảnh hưởng | Trạng thái |
|---|---|---|---|---|
| Q-HRM-01 | Máy chấm công và phần mềm lương đang dùng tên gì? Có file mẫu nhập/xuất không (Excel, CSV hay API)? | Gửi file mẫu nhập nhân viên của phần mềm lương | F40, F41, F42; A-HRM-02, A-HRM-03 | **Một phần** (2026-12-14): phần mềm lương = MISA (AMIS / SME). Còn chờ: AMIS hay SME, file mẫu, tên máy chấm công |
| Q-HRM-02 | Có cần quản lý nhân viên không đăng nhập (bốc xếp, tài xế, thời vụ) không? | Có (F10) | F10, F20 | **Đã trả lời** 2026-12-14: có |
| Q-HRM-03 | Ai được xem báo cáo năng suất? Nhân viên có được xem số của chính mình không? | Trưởng bộ phận xem bộ phận mình; giám đốc xem toàn công ty; nhân viên xem số của chính mình | F19, F30, F35; R-HRM-03 | **Đã trả lời** 2026-12-14: chỉ quản lý (D-HRM-06) |
| Q-HRM-04 | Cần lưu những trường cá nhân nào? Có cần ảnh, CCCD, địa chỉ, người liên hệ khẩn cấp không? | Chỉ những trường phần mềm lương và hợp đồng cần | F11, F19 | **Đã trả lời** 2026-12-14: chỉ trường MISA cần |
| Q-HRM-05 | Số nhân viên mỗi doanh nghiệp, và báo cáo năng suất thường xem cho bao nhiêu tháng? | Đặt NFR cho 500 nhân viên và 12 tháng, chờ xác nhận | NFR, R-HRM-05 | **Đã trả lời** 2026-12-14: dưới 200 nhân viên, 12 tháng |
| Q-HRM-06 | Chỉ số năng suất nào quan trọng nhất (số dòng, số lượng hay số phiếu)? Việc làm theo nhóm được tính thế nào? | Hiện cả ba chỉ số; việc theo nhóm tính đủ cho mỗi người (A-HRM-04) | F30, F33 | **Đã trả lời** 2026-12-14: cả ba chỉ số, nhóm tính đủ (A-HRM-04 thành Confirmed) |
| Q-HRM-07 | Có bộ phận nhân sự / hành chính dùng WMS không, hay ADM kiêm nhiệm? | Thêm vai trò mặc định HRA | §3.2, phân quyền | **Đã trả lời** 2026-12-14: thêm HRA |
| Q-HRM-08 | Có đưa HRM-F21 (ghi id người thực hiện) vào trước go-live R1 không? | ~~Có~~ → **Không bắt buộc** *(sửa 2026-12-14)*: tên đăng nhập không đổi được nên dữ liệu cũ quy lại được bằng US-197. Chỉ làm sớm nếu kho dùng tài khoản chung (Q-HRM-09) | R-HRM-01, §6.3 | **Đã trả lời** 2026-12-14: không (D-HRM-07) |
| Q-HRM-09 | Kho có dùng chung một tài khoản PDA cho nhiều người không? | Nếu có, nên cấp tài khoản riêng trước go-live; nếu không thì năng suất của tài khoản đó không quy được cho ai | R-HRM-01, US-196, US-197 | **Đã trả lời** 2026-12-14: mỗi người một tài khoản (D-HRM-07) |

---

## 10. Chỉ số thành công *(đề xuất; chưa có số nền nên mục tiêu để TBD)*

| Chỉ số | Cách đo | Mục tiêu |
|---|---|---|
| Tỷ lệ chứng từ nguồn năng suất có id người thực hiện | Số dòng có id / tổng số dòng, sau backfill | ≥ 99% *(đề xuất)* |
| Số nhân viên trong WMS khớp phần mềm lương | So sánh file xuất với danh sách phần mềm lương mỗi tháng | Khớp 100% mã NV đang làm |
| Hợp đồng/thử việc hết hạn mà không có cảnh báo trước | Đếm mỗi quý | 0 |
| Tài khoản còn hoạt động của người đã nghỉ việc | Đếm mỗi tháng | 0 |
| WHM dùng báo cáo năng suất | Số lượt mở báo cáo mỗi tuần | TBD |
| Việc dở không có người nhận sau khi nhân viên nghỉ việc | Đếm sau mỗi lần cho nghỉ việc | 0 |

---

## 11. Bước tiếp theo

1. Khách hàng và PO trả lời §9; ưu tiên Q-HRM-01 (AMIS hay SME, file mẫu MISA).
2. Solution Architect viết ADR cho các câu hỏi ở §4.3.
3. Duyệt tài liệu này (v0.1 → v1.0).
4. BA phân rã chức năng và viết story cho epic **E20 HRM**, bắt đầu từ đợt HRM-1.
5. Cập nhật Product Brief §0.6, phần "Ngoài phạm vi" của US-001, README danh sách epic.

---

## Phụ lục A. Thuật ngữ

| Thuật ngữ | Nghĩa trong tài liệu này |
|---|---|
| Nhân viên | Người làm việc cho doanh nghiệp, có hoặc không có tài khoản WMS |
| Tài khoản / người dùng | Bản ghi `app_user` dùng để đăng nhập và phân quyền (US-001) |
| Người thực hiện | Người dùng được ghi trên chứng từ là đã làm thao tác (nhận, soạn, xuất, đếm, giao…) |
| Năng suất | Khối lượng thao tác của một người trong một kỳ, tính từ chứng từ; không phải đánh giá hiệu quả công việc |
| Mã chấm công | Mã của nhân viên trên máy chấm công; có thể khác mã nhân viên |
| Nghỉ việc | Trạng thái cuối của nhân viên; hồ sơ được giữ lại, tài khoản bị khóa |
