# Danh sách tính năng sơ bộ — Phân hệ HRM tích hợp WMS

| Mục | Nội dung |
|---|---|
| Sản phẩm | WMS (kho lô/serial + bán hàng + công nợ + giá vốn), cài đặt riêng từng doanh nghiệp |
| Phân hệ | **HRM — Hồ sơ nhân sự + Báo cáo năng suất** |
| Đợt phát hành | **R2** (sau go-live R1, giống E18 CRM) — Confirmed 2026-12-14 |
| Thay thế bởi | [Vision & Scope v0.1](vision-scope.md) (2026-12-14) |
| Mục đích | Bảng tính năng + ưu tiên MoSCoW để thảo luận; **chưa** phải Vision & Scope, **chưa** viết story |
| Ngày · Phiên bản | 2026-12-14 · Draft v0.1 · BA Agent · *Chưa duyệt* |

**Nhãn:** **Confirmed** (chủ dự án đã chốt hoặc có trong mã) · **Inferred** (BA đề xuất, cần xác nhận) · **Open** (thiếu thông tin).

---

## 1. Quyết định đã chốt (2026-12-14)

| ID | Quyết định | Độ tin cậy |
|---|---|---|
| D-HRM-01 | Phạm vi gồm **hồ sơ nhân sự** (nhân viên, phòng ban, chức danh, hợp đồng, liên kết với tài khoản đăng nhập) | Confirmed |
| D-HRM-02 | Có **báo cáo năng suất** từ dữ liệu WMS đã có; **không** tự động tính vào lương/thưởng | Confirmed |
| D-HRM-03 | Chấm công, nghỉ phép, tính lương **ngoài phạm vi**: doanh nghiệp đã có máy chấm công/phần mềm lương | Confirmed |
| D-HRM-04 | Phát hành ở R2 | Confirmed |

## 2. Hiện trạng trong mã (đối chiếu 2026-12-14)

| Điều đã có | Ý nghĩa cho HRM | Độ tin cậy |
|---|---|---|
| `orchestration.app_user` đã có `employee_code`, `full_name`, `phone`, `job_title`, `email`, trạng thái | Đã có một phần hồ sơ nhân viên nhưng gắn vào tài khoản. Nhân viên không đăng nhập (bốc xếp, tài xế thuê) thì chưa có chỗ lưu | Confirmed |
| Phân quyền theo chi nhánh/kho (`user_branch`, `user_warehouse`) | Dùng lại được làm "nơi làm việc" | Confirmed |
| Nhiều cột người thực hiện lưu **tên đăng nhập dạng chuỗi** (`picked_by`, `received_by`, `counted_by`, `issued_by`, `approved_by`…); chỉ một số lưu id (`counted_by_id`, `assignee_user_id`, `owner_user_id`, `performed_by_user_id`) | Báo cáo năng suất phải ghép theo tên đăng nhập. Đổi tên đăng nhập sẽ làm sai số liệu (rủi ro R-HRM-01) | Confirmed |
| Tài xế giao hàng lưu **văn bản tự do** (`driver VARCHAR(200)`) | Không thống kê được theo tài xế nếu tài xế không phải nhân viên trong danh mục | Confirmed |
| Nhân viên bán hàng gắn với công nợ/CRM (`V1_7__debt_sales_user`, `owner_user_id`) | Báo cáo doanh số theo nhân viên làm được ngay | Confirmed |

## 3. Danh sách tính năng và ưu tiên (MoSCoW)

### F1. Danh mục tổ chức

| ID | Tính năng | Mô tả ngắn | MoSCoW | Độ tin cậy |
|---|---|---|---|---|
| HRM-F01 | Phòng ban nhiều cấp | **Mở rộng** danh sách phòng ban phẳng đã có (US-001, `V1_22__department`): phòng ban cha, trưởng bộ phận, chi nhánh | Should | Inferred (sửa 2026-12-14) |
| HRM-F02 | Chức danh | Danh mục chức danh thay cho ô `job_title` nhập tự do | Must | Inferred |
| HRM-F03 | Sơ đồ tổ chức | Xem dạng cây: phòng ban → nhân viên | Could | Inferred |

### F2. Hồ sơ nhân viên

| ID | Tính năng | Mô tả ngắn | MoSCoW | Độ tin cậy |
|---|---|---|---|---|
| HRM-F10 | Hồ sơ nhân viên tách khỏi tài khoản | Thực thể `Employee` riêng; **có thể có hoặc không có** tài khoản đăng nhập (một nhân viên ↔ tối đa một tài khoản) | Must | Inferred |
| HRM-F11 | Thông tin cơ bản | Mã NV, họ tên, ngày sinh, giới tính, CCCD, SĐT, email, địa chỉ, phòng ban, chức danh, chi nhánh/kho, ngày vào làm, quản lý trực tiếp | Must | Inferred |
| HRM-F12 | Trạng thái làm việc | Đang làm / Thử việc / Tạm nghỉ / Đã nghỉ việc. Khi nghỉ việc thì **khóa tài khoản liên kết** | Must | Inferred |
| HRM-F13 | Di chuyển dữ liệu từ `app_user` | Tạo hồ sơ nhân viên từ tài khoản hiện có (mã NV, SĐT, chức danh) khi nâng cấp | Must | Inferred |
| HRM-F14 | Hợp đồng lao động | Loại hợp đồng, số, ngày bắt đầu/kết thúc, đính kèm file; **không** lưu mức lương | Should | Inferred |
| HRM-F15 | Cảnh báo hết hạn hợp đồng/thử việc | Thông báo trước N ngày (dùng cơ chế cảnh báo M4 và gửi email dùng chung) | Should | Inferred |
| HRM-F16 | Lịch sử công tác | Nhật ký đổi phòng ban, chức danh, chi nhánh (dùng tab Lịch sử của M1) | Should | Inferred |
| HRM-F17 | Giấy tờ / chứng chỉ | Đính kèm bằng lái xe nâng, chứng chỉ an toàn kho, kèm ngày hết hạn | Could | Inferred |
| HRM-F18 | Nhập/xuất Excel danh sách nhân viên | Nhập hàng loạt khi khởi tạo; xuất cho phần mềm lương | Should | Inferred |
| HRM-F19 | Bảo mật dữ liệu cá nhân | Quyền riêng để xem CCCD, ngày sinh, địa chỉ; che dữ liệu khi không có quyền; ghi nhật ký truy cập (Nghị định 13/2023/NĐ-CP) | Must | Inferred |

### F3. Liên kết với nghiệp vụ WMS

| ID | Tính năng | Mô tả ngắn | MoSCoW | Độ tin cậy |
|---|---|---|---|---|
| HRM-F20 | Chọn tài xế từ danh mục nhân viên | Phiếu giao chọn nhân viên thay cho văn bản tự do; vẫn cho phép tài xế thuê ngoài | Should | Inferred |
| HRM-F21 | Ghi id người thực hiện | Bổ sung cột `*_by_id` cạnh cột tên ở các chứng từ chính (soạn, nhận, xuất, kiểm kê, giao) để báo cáo không bị sai khi đổi tên đăng nhập | Must (điều kiện của F30) | Inferred |
| HRM-F22 | Nhân viên nghỉ việc còn việc dở | Cảnh báo khi cho nghỉ việc mà nhân viên còn đợt soạn, lần giao, cơ hội CRM hoặc công nợ đang phụ trách; cho phép chuyển giao | Should | Inferred |

### F4. Báo cáo năng suất (từ dữ liệu sẵn có, không tính lương)

| ID | Tính năng | Chỉ số đề xuất | MoSCoW | Độ tin cậy |
|---|---|---|---|---|
| HRM-F30 | Năng suất kho theo nhân viên | Số phiếu/dòng/số lượng **nhận**, **soạn**, **xuất**, **kiểm kê** theo ngày/tuần/tháng | Must | Inferred |
| HRM-F31 | Năng suất giao hàng | Số lần giao, tỷ lệ giao thành công/thất bại, đúng hẹn (E17) | Should | Inferred |
| HRM-F32 | Hiệu quả bán hàng | Doanh số, số đơn, công nợ quá hạn theo nhân viên bán hàng; tỷ lệ chuyển đổi lead/cơ hội (E18) | Should | Inferred |
| HRM-F33 | Chất lượng thao tác | Số lần soạn sai/điều chỉnh, chênh lệch kiểm kê theo người đếm | Could | Inferred |
| HRM-F34 | Lọc và xuất | Lọc theo chi nhánh, kho, phòng ban, khoảng ngày; xuất Excel | Must | Inferred |
| HRM-F35 | Tab "Năng suất" trên Dashboard | Top nhân viên và xu hướng theo tuần trên Dashboard tổng hợp hiện có | Could | Inferred |

### F5. Tích hợp hệ thống chấm công/lương đang có

| ID | Tính năng | Mô tả ngắn | MoSCoW | Độ tin cậy |
|---|---|---|---|---|
| HRM-F40 | Xuất danh sách nhân viên cho phần mềm lương | File theo định dạng của phần mềm lương (mã NV khớp mã chấm công) | Should | Open (chưa biết phần mềm) |
| HRM-F41 | Khớp mã chấm công | Lưu mã chấm công trên hồ sơ nhân viên | Should | Open |
| HRM-F42 | Nhập dữ liệu chấm công để đối chiếu năng suất | Ví dụ "số dòng soạn / giờ công" | Could | Open |

### Ngoài phạm vi (Won't trong R2)

| ID | Nội dung | Lý do |
|---|---|---|
| HRM-W01 | Chấm công, ca làm, tăng ca | D-HRM-03: đã có hệ thống |
| HRM-W02 | Nghỉ phép, duyệt đơn nghỉ | Chưa chọn |
| HRM-W03 | Tính lương, BHXH, thuế TNCN, phiếu lương | D-HRM-03: đã có phần mềm lương; rủi ro pháp lý cao |
| HRM-W04 | Tính KPI/hoa hồng vào lương | D-HRM-02: chỉ báo cáo |
| HRM-W05 | Tuyển dụng, đào tạo, đánh giá định kỳ | Chưa có yêu cầu |
| HRM-W06 | Cổng tự phục vụ cho nhân viên | Chưa có yêu cầu |

## 4. Đề xuất chia đợt

| Đợt | Nội dung | Lý do |
|---|---|---|
| HRM-1 | F01, F02, F10–F13, F19, F21 | Nền dữ liệu: có nhân viên, có id người thực hiện thì báo cáo mới đúng |
| HRM-2 | F30, F34, F20, F22 | Giá trị chính: báo cáo năng suất kho |
| HRM-3 | F14–F16, F18, F31, F32, F40, F41 | Hợp đồng, cảnh báo, báo cáo giao/bán, xuất cho phần mềm lương |
| Sau | Các mục Could | Theo phản hồi người dùng |

## 5. Rủi ro

| ID | Rủi ro | Giảm thiểu |
|---|---|---|
| R-HRM-01 | Cột người thực hiện lưu tên đăng nhập dạng chuỗi nên số liệu lịch sử có thể không ghép được với nhân viên | F21 + migration backfill id theo username; báo cáo hiện các dòng không ghép được |
| R-HRM-02 | Dữ liệu cá nhân (CCCD, địa chỉ) thuộc phạm vi Nghị định 13/2023 | F19; chỉ thu thập trường cần thiết; cần pháp chế khách hàng xác nhận |
| R-HRM-03 | Báo cáo năng suất có thể bị dùng để kỷ luật mà không xét bối cảnh (độ khó đơn, ca làm) | Ghi rõ giới hạn trên báo cáo; không xếp hạng công khai mặc định |
| R-HRM-04 | Tách `Employee` khỏi `AppUser` chạm vào module orchestration và nhiều màn hình chọn người | Giữ `AppUser` làm chuẩn đăng nhập; `Employee` là module mới tham chiếu một chiều |

## 6. Câu hỏi mở (cần chủ dự án trả lời trước khi viết Vision & Scope / story)

| ID | Câu hỏi | Ảnh hưởng |
|---|---|---|
| Q-HRM-01 | Máy chấm công và phần mềm lương đang dùng tên gì? Định dạng nhập/xuất (Excel/CSV/API)? | F40–F42 |
| Q-HRM-02 | Có nhân viên **không** đăng nhập hệ thống cần quản lý không (bốc xếp, tài xế thuê ngoài)? | F10, F20 |
| Q-HRM-03 | Ai được xem báo cáo năng suất: trưởng kho, quản lý chi nhánh hay chỉ giám đốc? Nhân viên có được xem số liệu của chính mình không? | F19, F30, R-HRM-03 |
| Q-HRM-04 | Cần lưu những trường cá nhân nào? Có cần ảnh, CCCD, người phụ thuộc không? | F11, F19 |
| Q-HRM-05 | Số nhân viên dự kiến mỗi doanh nghiệp (để đặt NFR cho báo cáo) | NFR |
| Q-HRM-06 | Chỉ số năng suất nào quan trọng nhất với khách hàng: số dòng, số lượng hay số phiếu? | F30 |
