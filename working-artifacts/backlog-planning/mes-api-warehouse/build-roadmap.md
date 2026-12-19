# Lộ trình xây dựng R1 — WMS + Bán hàng + Công nợ

| Field | Value |
|---|---|
| Project | Phần mềm quản lý kho theo lô/serial, có bán hàng và công nợ, triển khai riêng cho từng doanh nghiệp |
| Module | Release 1 (toàn bộ phân hệ) |
| Mục đích | Thứ tự xây dựng 75 story R1 theo phụ thuộc, chia thành các mốc có kết quả kiểm chứng được |
| Đối tượng đọc | Chủ dự án (phát triển cá nhân) |
| Đầu vào | [User Stories v0.4](../../user-stories/mes-api-warehouse/README.md) · [Functional Decomposition v0.4](../../functional-decomposition/mes-api-warehouse/functional-decomposition.md) · [Product Brief v0.4](../../vision-scope/mes-api-warehouse/product-brief.md) |
| Phiên bản / Ngày | v0.1 / 2026-11-08 |
| Trạng thái | Draft |

**Quyết định lập kế hoạch (chủ dự án, 2026-11-08):**
- **PD-01** — Dự án cá nhân: **không chia sprint**, không ước lượng velocity hay quy mô đội. Làm tuần tự theo mốc.
- **PD-02** — **Go-live một lần khi đủ R1** (không tách R1a/R1b).

---

## 1. Mục tiêu R1

Một doanh nghiệp chưa có hệ thống nào vận hành được hằng ngày trên phần mềm, không cần Excel song song:
- Nhập, lưu, di chuyển, xuất, kiểm kê hàng tới từng kiện, có hạn dùng và trạng thái QC.
- Bán hàng: khách hàng, bảng giá, đơn bán, giữ hàng, soạn – đóng gói – giao, hóa đơn.
- Biết công nợ phải thu, phải trả và giá vốn, giá trị tồn tại mọi thời điểm.

**Phạm vi:** 75 story (79 story trừ 4 story để R2). Không có câu hỏi mở chặn việc xây dựng.

---

## 2. Nguyên tắc sắp thứ tự

1. **Làm theo đường găng của dữ liệu**: khởi tạo hệ thống → danh mục → có tồn → di chuyển/xuất → kiểm kê → bán hàng → hóa đơn → công nợ.
2. **Nền móng khó làm lại sau làm trước** (README §9): bật/tắt phân hệ và migration (D-08), ĐVT cơ sở (D-07), giá vốn ghi ngay trên sổ giao dịch (D-06), khung thông báo (US-102), luồng duyệt (US-006).
3. **Mỗi mốc kết thúc bằng một kịch bản chạy được từ đầu đến cuối**, không để chức năng làm dở qua mốc sau.
4. **Phân hệ chưa xong thì tắt** bằng US-007, nên luôn có một bản chạy được để tự kiểm thử.

---

## 3. Các mốc

```mermaid
flowchart LR
    M0[M0 Nền móng kỹ thuật] --> M1[M1 Nền tảng & danh mục]
    M1 --> M2[M2 Mua hàng & tạo tồn + giá vốn]
    M2 --> M3[M3 QC & điều chuyển]
    M3 --> M4[M4 Xuất nội bộ, cảnh báo, hai ĐVT]
    M4 --> M5[M5 Kiểm kê & báo cáo]
    M2 --> M6[M6 Hóa đơn mua & phải trả]
    M5 --> M7[M7 Bán hàng & xuất theo đơn]
    M6 --> M7
    M7 --> M8[M8 Hóa đơn bán & phải thu]
    M8 --> M9[M9 Ổn định & go-live]
```

### M0 — Nền móng kỹ thuật (không có story nghiệp vụ)

| Hạng mục | Mục đích | Liên quan |
|---|---|---|
| SP-01 Khung ứng dụng: cơ chế bật/tắt phân hệ, migration CSDL tự chạy khi nâng cấp | Một mã nguồn cho mọi khách hàng | D-08, R-10, US-007 |
| SP-02 Đóng gói triển khai chạy được cả on-premise và cloud riêng; sao lưu/khôi phục | Q-26 | US-007 AC 10 |
| SP-03 Khung sổ giao dịch bất biến có trường giá vốn, khóa mức kiện, cùng transaction | Mọi story thay đổi tồn | D-04, D-06, R-07, E10, E16 |
| SP-04 Khung phân quyền: ma trận quyền, phạm vi dữ liệu, ẩn giá vốn | CA-01, CA-12 | US-005 |
| SP-05 Ứng dụng PDA: ô quét, âm báo, xử lý mất mạng | CA-09 | Mọi story PDA |
| SP-06 In tem: máy in nhiệt từ web/PDA + PDF A4 | Q-04 | US-011, US-032, US-132 |
| SP-07 Đo hiệu năng tính lại giá vốn (10.000 giao dịch/item < 1 phút) | Rủi ro R-03 | US-151 |

**Xong khi:** cài đặt được bản trống ở cả hai môi trường, chạy migration, mở được màn thiết lập lần đầu; PDA quét được mã thử và in được tem thử.

### M1 — Nền tảng & danh mục (15 story: 7 S · 8 M)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-007 Khởi tạo hệ thống & bật/tắt phân hệ | Điểm vào của mọi thứ |
| 2 | US-008 Thông tin doanh nghiệp & tham số | Tiền tệ, múi giờ, ngày bắt đầu sử dụng |
| 3 | US-005 Vai trò & ma trận quyền | Trên SP-04 |
| 4 | US-001 Người dùng & hồ sơ nhân sự | — |
| 5 | US-004 Nhật ký audit | Hạ tầng cho CA-02, làm sớm để mọi story sau tự có audit |
| 6 | US-102 Thông báo theo sự kiện | Làm sớm để story sau chỉ việc phát sự kiện |
| 7 | US-010 Chi nhánh / Kho / Vị trí | — |
| 8 | US-002 Giới hạn người dùng theo kho | Cần US-010 |
| 9 | US-015 Nhóm hàng | — |
| 10 | US-012 Item | — |
| 11 | US-016 ĐVT & quy đổi (gồm ĐVT chung) | D-07 |
| 12 | US-013 Nhà cung cấp | — |
| 13 | US-014 Mã lý do | — |
| 14 | US-003 Quy tắc sinh mã | Có cấu hình mặc định ở US-007, nên chỉ là màn chỉnh |
| 15 | US-011 In tem QR vị trí | Trên SP-06 |

**Kịch bản kiểm chứng:** cài mới → thiết lập lần đầu → tạo vai trò "Thủ kho" chỉ thấy kho K1 → khai báo kho, vị trí, item có ĐVT Thùng = 48 Hộp → in tem vị trí → kiểm tra audit ghi đủ.

### M2 — Mua hàng & tạo tồn + giá vốn (16 story: 4 S · 8 M · 4 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-020 Lập PO | — |
| 2 | US-021 Import dòng PO từ CSV | — |
| 3 | US-006 Luồng duyệt nhiều cấp | Dùng lại ở kiểm kê, phiếu chi, đơn bán |
| 4 | US-022 Duyệt PO | Trường hợp dùng đầu tiên của US-006 |
| 5 | US-030 Lập phiếu nhập theo PO | Serial, dung sai |
| 6 | US-032 In tem kiện | — |
| 7 | US-033 Quét nhận kiện → **tạo tồn** | Nút cổ chai của toàn hệ thống |
| 8 | US-150 Giá nhập kho | **Trừ AC 3** (điều chỉnh theo hóa đơn mua làm ở M6) |
| 9 | US-151 Giá xuất bình quân di động | Có thể làm 151a (tính tức thời) trước, 151b (tính lại khi ghi lùi ngày) cuối mốc |
| 10 | US-091 Lịch sử giao dịch | Công cụ kiểm tra sổ giao dịch cho mọi mốc sau |
| 11 | US-090 Tra cứu tồn | — |
| 12 | US-034 Hủy kiện / phiếu nhập | — |
| 13 | US-036 Import tồn đầu kỳ | Tạo dữ liệu thử nhanh cho các mốc sau |
| 14 | US-023 Theo dõi còn phải nhận của PO | — |
| 15 | US-031 Phiếu nhập không theo PO | — |
| 16 | US-035 In lại tem | — |

**Kịch bản kiểm chứng:** PO 10 Thùng qua 2 bước duyệt → nhập 2 đợt có dung sai → in tem → quét nhận → tồn 480 Hộp, giá BQ đúng như ví dụ ở E16 → import tồn đầu kỳ → lịch sử giao dịch khớp tồn.

### M3 — QC & điều chuyển (11 story: 3 S · 6 M · 2 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-040 Cập nhật QC | — |
| 2 | US-041 Chặn kiện không khả dụng + tái kiểm theo ngày | K1–K6, job tái kiểm |
| 3 | US-070 Tách kiện + hoàn tác | Logic tách dùng lại cho D-05 |
| 4 | US-071 Cây cha–con | — |
| 5 | US-050 Yêu cầu chuyển kho | — |
| 6 | US-051 Gợi ý kiện FIFO/FEFO/LIFO | Dùng lại ở US-130/131 |
| 7 | US-052 Soạn (tự tách khi soạn một phần) | — |
| 8 | US-053 Hủy phiếu soạn | — |
| 9 | US-054 Nhận tại kho đến | — |
| 10 | US-055 Nhận thiếu → kho ảo Thất lạc | — |
| 11 | US-056 Đổi vị trí kiện | — |

**Kịch bản kiểm chứng:** kiện chờ QC không được gợi ý → QC đạt → chuyển kho, soạn một phần kiện (tách kiện con) → nhận thiếu → phần thiếu nằm ở kho Thất lạc → giá BQ không đổi sau chuyển kho.

### M4 — Xuất nội bộ, cảnh báo, hai ĐVT (7 story: 2 S · 3 M · 2 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-060 Lập phiếu xuất | Hủy hàng qua luồng duyệt |
| 2 | US-061 Phát hành & giữ chỗ | — |
| 3 | US-062 Thực xuất bằng quét | Ghi giá vốn |
| 4 | US-063 Hoàn tất / hủy phiếu xuất | — |
| 5 | US-100 Cảnh báo hết hạn | — |
| 6 | US-101 Cảnh báo tồn an toàn theo kho | — |
| 7 | US-017 Hai ĐVT song song | Làm sau khi nhập, soạn, xuất đã ổn để bổ sung SL phụ vào cả chuỗi |

**Kịch bản kiểm chứng:** xuất hủy hàng hết hạn qua duyệt → nhận cảnh báo hết hạn đúng (không trùng) → item cá hồi theo Con + Kg: nhập cân, tách kiện, xuất theo kg thực tế.

### M5 — Kiểm kê & báo cáo (10 story: 3 S · 3 M · 4 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-080 Lập lệnh kiểm kê (có đếm mù) | — |
| 2 | US-081 Bắt đầu: chụp tồn, **khóa theo vị trí** | D-11 |
| 3 | US-082 Quét đếm + phiếu đếm giấy | — |
| 4 | US-083 Kiện lạ | — |
| 5 | US-084 Duyệt kết quả & điều chỉnh | Dùng US-006, ghi giá vốn |
| 6 | US-085 Hoàn tất / hủy lệnh | — |
| 7 | US-092 Báo cáo NXT, chốt sổ tháng | — |
| 8 | US-152 NXT có giá trị, giá trị tồn | — |
| 9 | US-153 Khóa sổ kỳ | — |
| 10 | US-093 Xuất Excel | Áp cho mọi màn đã có |

**Kịch bản kiểm chứng:** kiểm kê một dãy vị trí trong lúc vẫn xuất kho từ vị trí khác → thừa/thiếu/kiện lạ → duyệt → NXT tháng có giá trị khớp giá trị tồn → khóa sổ tháng → chứng từ lùi ngày bị chặn.

### M6 — Hóa đơn mua & công nợ phải trả (3 story: 1 S · 1 M · 1 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-145 Số dư công nợ đầu kỳ | Làm trước để có dữ liệu cho cả phải thu (dùng ở M7) |
| 2 | US-142 Hóa đơn mua, đối chiếu 3 chiều | Kèm **US-150 AC 3** (điều chỉnh giá vốn theo HĐ) |
| 3 | US-143 Phiếu chi & cấn trừ | — |

**Kịch bản kiểm chứng:** HĐ mua lệch giá 3% → qua duyệt → giá vốn được tính lại từ ngày nhập → phiếu chi 2 bước duyệt → công nợ NCC về 0.

### M7 — Bán hàng & xuất theo đơn (9 story: 6 M · 3 L)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-110 Khách hàng | — |
| 2 | US-112 Bảng giá | R1 chỉ có chiết khấu tay (US-113 ở R2) |
| 3 | US-120 Đơn bán (gồm đặt cọc) | AC 13 đặt cọc cần phiếu thu → làm phần ghi nhận ở M8, giao diện ở đây |
| 4 | US-121 Duyệt đơn | Lý do hạn mức dùng dư nợ từ số dư đầu kỳ (US-145); số dư từ hóa đơn bán bổ sung ở M8 |
| 5 | US-122 Giữ hàng | Công thức khả dụng mới, áp ngược cho US-050/060 |
| 6 | US-130 Đợt soạn | — |
| 7 | US-131 Soạn theo đợt | — |
| 8 | US-132 Đóng gói | — |
| 9 | US-133 Phiếu giao (gồm phiếu giao đơn giản khi tắt E14) | Trừ tồn + giá vốn |

**Kịch bản kiểm chứng:** KH vượt hạn mức → duyệt → giữ hàng → đơn khác và yêu cầu chuyển kho không lấy được hàng đã giữ → gom 3 đơn cùng ngày giao → soạn, đóng gói, giao, giao thất bại một thùng → nhận lại đúng giá vốn. Tắt E14 và giao một đơn bằng phiếu giao đơn giản.

### M8 — Hóa đơn bán & công nợ phải thu (4 story: 1 S · 3 M)

| Thứ tự | Story | Ghi chú |
|---|---|---|
| 1 | US-123 Hóa đơn bán (ghi số thủ công) | — |
| 2 | US-140 Công nợ phải thu | Hoàn thiện lý do R-HM của US-121 với dư nợ từ hóa đơn |
| 3 | US-141 Phiếu thu, cấn trừ, đặt cọc | Hoàn thiện US-120 AC 13 |
| 4 | US-144 Báo cáo công nợ, tuổi nợ, đối chiếu | — |

**Kịch bản kiểm chứng:** đơn có đặt cọc → giao → hóa đơn tự cấn trừ đặt cọc → phiếu thu phần còn lại → tuổi nợ và biên bản đối chiếu khớp số.

### M9 — Ổn định & go-live

| Hạng mục | Nội dung |
|---|---|
| Diễn tập chuyển dữ liệu | Chạy US-036 (tồn đầu kỳ) và US-145 (công nợ đầu kỳ) với dữ liệu thật của doanh nghiệp đầu tiên; đối chiếu số |
| Kiểm thử toàn luồng | Chạy lại mọi kịch bản M1–M8 trên bản cài đặt sạch, ở cả on-premise và cloud |
| Hiệu năng | Quét PDA < 1 giây; tính lại giá vốn; snapshot kiểm kê với số kiện lớn |
| Vận hành | Sao lưu – khôi phục thử; nâng cấp phiên bản thử bằng migration |
| Tài liệu | Hướng dẫn cài đặt cho hai môi trường, hướng dẫn sử dụng theo vai trò |

**Go-live khi:** mọi story R1 đạt DoD (README §5), các kịch bản M1–M8 chạy đúng trên dữ liệu thật, đã khôi phục thử thành công từ bản sao lưu.

---

## 4. Ghi chú phụ thuộc

| # | Phụ thuộc | Cách xử lý |
|---|---|---|
| DN-01 | US-150 ↔ US-142 phụ thuộc vòng | US-150 làm ở M2 trừ AC 3; AC 3 làm cùng US-142 ở M6 |
| DN-02 | US-121 cần dư nợ (US-140), US-140 cần hóa đơn (US-123), hóa đơn cần giao hàng (US-133) | US-121 dùng số dư đầu kỳ (US-145, M6) trước; dư nợ từ hóa đơn bổ sung ở M8 |
| DN-03 | US-120 AC 13 (đặt cọc) cần US-141 | Giao diện ở M7, ghi nhận tiền ở M8 |
| DN-04 | US-122 làm thay đổi công thức khả dụng đã dùng ở US-050/051/060/061 | Viết công thức khả dụng thành một hàm dùng chung từ M3 để M7 chỉ thêm phần giữ chỗ item |
| DN-05 | US-102 thông báo được nhiều story dùng | Làm ở M1; mỗi story sau chỉ phát sự kiện EV-xx |
| DN-06 | US-113 chiết khấu tự động ở R2 | R1: dòng đơn chỉ có chiết khấu tay; trường "CK tự động" để trống |

---

## 5. Để sang R2 (4 story của bộ hiện tại)

| Story | Lý do để sau |
|---|---|
| US-111 Lịch sử mua & chăm sóc KH | Không chặn vận hành bán hàng |
| US-113 Chính sách chiết khấu | Chiết khấu tay đủ dùng ban đầu |
| US-124 Hàng bán bị trả lại | Giao thất bại đã xử lý ở US-133; trả hàng sau khi đã xuất hóa đơn tạm xử lý bằng nghiệp vụ thủ công |
| US-125 Báo cáo doanh số & lãi gộp | Giá vốn đã có ở US-151/152; báo cáo phân tích làm sau |

Cùng các mục R2 đã chốt: kết nối API hóa đơn điện tử, phân bổ chi phí mua, kết nối đơn vị vận chuyển, ngoại tệ, yêu cầu mua, gộp kiện, điều chuyển nhanh, truy xuất nguồn gốc.

---

## 6. Rủi ro khi phát triển một mình

| # | Rủi ro | Ảnh hưởng | Cách giảm |
|---|---|---|---|
| R-01 | Phạm vi R1 lớn (75 story, 13 story cỡ L) | Thời gian tới go-live dài | Bám thứ tự mốc; mỗi mốc có kịch bản chạy được; cân nhắc đưa thêm US-017 hoặc US-153 sang R2 nếu cần rút ngắn |
| R-02 | Logic đồng thời (soạn/xuất cùng kiện) khó tự kiểm thử | Tồn âm, sai giá vốn | Test tự động cho khóa mức kiện (SP-03) ngay từ M0 |
| R-03 | Tính lại giá vốn khi ghi lùi ngày chậm | Báo cáo sai tạm thời | SP-07 đo sớm; giới hạn ghi lùi bằng khóa sổ kỳ |
| R-04 | Hỗ trợ hai môi trường triển khai | Gấp đôi công kiểm thử cài đặt | Đóng gói bằng container chung cho cả hai (SP-02) |
| R-05 | Phần cứng PDA, máy in nhiệt khác nhau giữa khách hàng | Lỗi in/quét khi triển khai | SP-05, SP-06 chọn một danh sách thiết bị được hỗ trợ |

---

## 7. Truy vết

| Mốc | Epic | Story R1 | Mục tiêu kinh doanh |
|---|---|---|---|
| M1 | E01, E02 | 15 | Nền cho O1–O7 |
| M2 | E03, E04, E10, E16 | 16 | O1, O5, O7 |
| M3 | E05, E06, E08 | 11 | O1–O4 |
| M4 | E07, E11, E02 | 7 | O1, O2 |
| M5 | E09, E10, E16 | 10 | O1, O5, O7 |
| M6 | E15, E16 | 3 | O7 |
| M7 | E12, E13, E14 | 9 | O6 |
| M8 | E13, E15 | 4 | O6, O7 |
| **Tổng** | | **75** | |

---

## 8. Việc tiếp theo

| Việc | Đầu ra |
|---|---|
| Duyệt lộ trình này (đặc biệt có giữ US-017, US-153 trong R1 không) | Lộ trình chốt |
| Thiết kế kiến trúc và M0 (SP-01…SP-07) | Tài liệu kiến trúc, bản cài đặt trống |
| Wireframe các màn của M1–M2 trước (thiết lập lần đầu, item & ĐVT, PO, phiếu nhập, quét nhận PDA) | `working-artifacts/mockup-wireframe/mes-api-warehouse/` |
