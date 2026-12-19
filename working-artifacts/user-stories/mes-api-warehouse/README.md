# User Stories — WMS + Bán hàng + Công nợ (Release 1)

| Field | Value |
|---|---|
| Project | Phần mềm quản lý kho theo lô/serial, có bán hàng và công nợ, **triển khai riêng cho từng doanh nghiệp** — tái dựng từ `mes-api-warehouse` (AKAMES MES) |
| Module | Release 1 — phân hệ Admin, Kho, Bán hàng, Outbound, Công nợ, Giá vốn |
| Mục đích | Story sẵn sàng để xây dựng: phát biểu, điều kiện tiên quyết, luồng, định nghĩa màn hình, acceptance criteria |
| Đối tượng đọc | PO, Dev, QA, Solution Architect, đại diện khách hàng (gồm kế toán) |
| Đầu vào | [Product Brief v0.2](../../vision-scope/mes-api-warehouse/product-brief.md) · [Functional Decomposition v0.2](../../functional-decomposition/mes-api-warehouse/functional-decomposition.md) · mã nguồn `mes-api-warehouse` |
| Phiên bản / Ngày | **Draft v0.4** / 2026-11-08 |
| Trạng thái | **Draft — 79 story** (48 story kho đã điều chỉnh + 31 story mới). Khách hàng đã trả lời toàn bộ câu hỏi mở; chờ PO duyệt nội dung story |

**Thay đổi v0.4:** áp dụng câu trả lời của khách hàng cho toàn bộ câu hỏi mở (§6). Thêm **US-017** hai ĐVT song song; thêm D-11 khóa kiểm kê theo vị trí; D-01, D-05, D-06 được duyệt; mỗi file epic có mục "Cập nhật v0.4".

**Thay đổi v0.3:** bỏ multi-tenant — **mỗi doanh nghiệp một bản cài đặt và CSDL riêng**, cùng mã nguồn, khác biệt bằng cấu hình (DC-05). US-007 đổi thành *Khởi tạo hệ thống & bật/tắt phân hệ*; bỏ vai trò PLA, giới hạn gói, CA-10 cách ly tenant; D-08 và Q-26 viết lại; thêm Q-34. Tổng số story không đổi (78).

**Thay đổi v0.2:** áp dụng 8 câu trả lời của khách hàng (Brief §0.1 — DC-01…DC-08); bổ sung phân hệ Admin (mở rộng E01, E02), Bán hàng (E12, E13), Outbound (E14), Công nợ (E15), Giá vốn (E16). Mỗi file E03–E11 có mục **"Cập nhật v0.2"** ở đầu, liệt kê thay đổi của từng story cũ.

---

## 1. Danh mục story

| Phân hệ | Epic | File | Story | Số story | Trạng thái |
|---|---|---|---|---|---|
| **Admin** | E01 Nền tảng | [E01-nen-tang.md](E01-nen-tang.md) | US-001 … US-008 | 8 | ✅ (v0.2: sửa 001–003, thêm 005–008) |
| | E02 Danh mục | [E02-danh-muc.md](E02-danh-muc.md) | US-010 … US-017 | 8 | ✅ (v0.2: sửa 010, 012, 013, thêm 015–016; v0.4: thêm 017) |
| **Kho** | E03 Mua hàng | [E03-mua-hang.md](E03-mua-hang.md) | US-020 … US-023 | 4 | ✅ + cập nhật v0.2 |
| | E04 Nhập kho | [E04-nhap-kho.md](E04-nhap-kho.md) | US-030 … US-036 | 7 | ✅ + cập nhật v0.2 |
| | E05 Chất lượng | [E05-chat-luong.md](E05-chat-luong.md) | US-040 … US-041 | 2 | ✅ + cập nhật v0.2 |
| | E06 Điều chuyển | [E06-dieu-chuyen.md](E06-dieu-chuyen.md) | US-050 … US-056 | 7 | ✅ + cập nhật v0.2 |
| | E07 Xuất kho nội bộ | [E07-xuat-kho.md](E07-xuat-kho.md) | US-060 … US-063 | 4 | ✅ + cập nhật v0.2 |
| | E08 Xử lý lô | [E08-xu-ly-lo.md](E08-xu-ly-lo.md) | US-070 … US-071 | 2 | ✅ + cập nhật v0.2 |
| | E09 Kiểm kê | [E09-kiem-ke.md](E09-kiem-ke.md) | US-080 … US-085 | 6 | ✅ + cập nhật v0.2 |
| | E10 Tồn kho & báo cáo | [E10-ton-kho-bao-cao.md](E10-ton-kho-bao-cao.md) | US-090 … US-093 | 4 | ✅ + cập nhật v0.2 |
| | E11 Cảnh báo | [E11-canh-bao.md](E11-canh-bao.md) | US-100 … US-102 | 3 | ✅ + cập nhật v0.2 (EV-14…25) |
| **Bán hàng** | E12 Khách hàng & giá bán | [E12-khach-hang-gia-ban.md](E12-khach-hang-gia-ban.md) | US-110 … US-113 | 4 | ✅ Mới |
| | E13 Bán hàng & hóa đơn | [E13-ban-hang-hoa-don.md](E13-ban-hang-hoa-don.md) | US-120 … US-125 | 6 | ✅ Mới |
| **Outbound** | E14 Xuất kho theo đơn bán | [E14-xuat-kho-don-ban.md](E14-xuat-kho-don-ban.md) | US-130 … US-133 | 4 | ✅ Mới |
| **Công nợ** | E15 Công nợ | [E15-cong-no.md](E15-cong-no.md) | US-140 … US-145 | 6 | ✅ Mới |
| **Giá vốn** | E16 Giá vốn | [E16-gia-von.md](E16-gia-von.md) | US-150 … US-153 | 4 | ✅ Mới |
| **Điều phối giao hàng** | E17 Điều phối giao hàng | [E17-dieu-phoi-giao-hang.md](E17-dieu-phoi-giao-hang.md) | US-170 … US-179 | 10 | ✅ Mới (v0.5) — US-170…178 Approved 2026-11-17; US-179 Approved 2026-11-21 |
| **CRM** | E18 CRM (đợt CRM-1) | [E18-crm.md](E18-crm.md) | US-180 … US-188 | 9 | Draft v0.1 (2026-12-12) — R2, viết mã sau M9 |
| **Truy vết** | E19 GLOBAL_NO | [E19-global-no.md](E19-global-no.md) | US-189 | 1 | Draft v0.2 (2026-12-13) — GLOBAL_NO có ngày giao + mã KH, chờ PO duyệt |
| **HRM** | E20 HRM (đợt HRM-1, HRM-2, HRM-3) | [E20-hrm.md](E20-hrm.md) | US-190 … US-209 | 20 | Draft v0.3 (2026-12-14) — R2, viết mã sau M9; chờ PO duyệt và Q-HRM-01…15 |
| | | | | **117** | |

**Khái niệm dùng chung giữa các epic** (định nghĩa một lần, các story khác chỉ tham chiếu):
- **Kiện khả dụng K1–K6** — [E05](E05-chat-luong.md) (K6 thêm ở v0.2; K5 đổi thành "không ở vị trí đang kiểm kê" ở v0.4). **Tồn khả dụng item × kho** (trừ giữ chỗ đơn bán) — [US-122](E13-ban-hang-hoa-don.md).
- **Sổ giao dịch & quy tắc NXT** — [E10](E10-ton-kho-bao-cao.md#sổ-giao-dịch-dùng-chung-cho-e10), bổ sung trường giá vốn ở [E16](E16-gia-von.md).
- **Mô hình giá vốn bình quân di động** — [E16](E16-gia-von.md).
- **Bộ máy luồng duyệt** — [US-006](E01-nen-tang.md). Dùng bởi PO, đơn bán, kết quả kiểm kê, phiếu Hủy hàng, HĐ mua lệch, phiếu chi.
- **Vòng đời đơn bán** — [E13](E13-ban-hang-hoa-don.md).
- **Quy đổi ĐVT** — [US-016](E02-danh-muc.md).
- **Danh mục sự kiện thông báo EV-01…EV-30** — [E11](E11-canh-bao.md) (EV-28…30 thêm ở v0.5).
- **Lần giao kế hoạch, chuyến, ngày kho, trạng thái tiến độ giao hàng** — [E17](E17-dieu-phoi-giao-hang.md#khái-niệm-dùng-chung-của-e17).
- **Danh sách thao tác bị chặn ở vị trí đang kiểm kê** — [E09 US-081 AC 4](E09-kiem-ke.md#us-081--bắt-đầu-kiểm-kê-kiểm-tra-dở-dang-chụp-tồn-khóa-kho).

---

## 2. Vai trò (persona)

Đây là **vai trò mặc định** nạp khi khởi tạo hệ thống (US-007); ADM tự tạo thêm vai trò ở US-005.

| Mã | Vai trò | Kênh | Ghi chú |
|---|---|---|---|
| ADM | Quản trị hệ thống (của doanh nghiệp) | Web | Thiết lập lần đầu (US-007) thường do đội triển khai làm cùng ADM |
| WHM | Quản lý kho | Web | — |
| WHK | Thủ kho | PDA + Web | — |
| PUR | Nhân viên mua hàng | Web | — |
| APR | Người duyệt | Web | Nay là vai trò chung; luồng cụ thể cấu hình ở US-006 |
| QA | Nhân viên chất lượng | Web | — |
| CNT | Nhân viên kiểm kê | PDA | — |
| ACC | Kế toán | Web | *v0.2* — mở rộng sang hóa đơn, công nợ, giá vốn |
| SAL | Nhân viên bán hàng | Web | *v0.2* |
| SAM | Quản lý bán hàng | Web | *v0.2* |
| PCK | Nhân viên đóng gói / giao hàng | PDA + Web | *v0.2* |
| HRA | Nhân sự / hành chính | Web | *Đã chốt 2026-12-14 (E20, Q-HRM-07)* — chỉ có khi bật phân hệ HRM |

---

## 3. Quyết định thiết kế (áp dụng cho mọi story)

| ID | Quyết định | Lý do | Trạng thái |
|---|---|---|---|
| D-01 | **Tách trạng thái kiện làm 2 trục.** *Vòng đời*: `DRAFT, LABELLING, ACTIVE, CANCELLED, VOID, DISPOSED, STOCK_OUT`. *Chất lượng*: `PENDING, PASSED, FAILED, EXEMPTED`. | Hệ thống cũ gộp mọi thứ vào một `LotStatusEnum` (>40 giá trị) nên khó kiểm tra tính khả dụng | **Đã duyệt** (Q-02, v0.4) |
| D-02 | Số lượng lưu dạng **thập phân 3 chữ số**, không âm | Hệ thống cũ dùng `Double`, dễ sai số | Đề xuất |
| D-03 | **Không xóa vật lý** chứng từ đã có giao dịch; dùng `VOID/CANCELLED` | Bảo toàn truy vết | Đề xuất |
| D-04 | Mọi thay đổi tồn, sổ giao dịch **và giá vốn** nằm trong **cùng một transaction**; khóa ở mức kiện khi trừ số lượng | Chặn tồn âm khi thao tác đồng thời | Đề xuất — Architect chọn cơ chế |
| D-05 | **Soạn một phần kiện thì tự tách kiện con** cho phần đã soạn. Kiện BTP/TP phải soạn nguyên kiện | Hệ thống cũ làm một serial nằm ở hai nơi | **Đã duyệt** (Q-09, v0.4); áp dụng cả soạn và đóng gói đơn bán (US-131, US-132) |
| D-06 | *(v0.2)* **Giá vốn bình quân gia quyền di động theo item trên toàn doanh nghiệp**; chuyển kho không đổi giá; ghi lùi ngày thì tính lại | Khách hàng giao BA chọn (DC-04). Lý do: Brief §0.3 | **Đã xác nhận** phạm vi toàn doanh nghiệp (Q-33, v0.4) |
| D-07 | *(v0.2)* **ĐVT cơ sở + ĐVT quy đổi theo từng item**; tồn, kiện, sổ giao dịch, giá vốn luôn theo ĐVT cơ sở; hệ số bị khóa khi đã dùng | DC-03; tránh sai số tồn khi đổi hệ số | Đề xuất |
| D-08 | *(v0.3)* **Mỗi doanh nghiệp một bản cài đặt + một CSDL riêng**; mọi khách hàng dùng **cùng một mã nguồn và cùng phiên bản sản phẩm**; khác biệt chỉ bằng tham số, danh mục, bật/tắt phân hệ (R-10); nâng cấp từng bản cài đặt bằng migration tự động, không chỉnh tay dữ liệu | DC-05 (v0.3). Tránh lặp lại tình trạng nhiều bản build riêng theo khách hàng của hệ thống cũ (HDVN, STADA, PTSC…) | **Q-26 đã trả lời:** hỗ trợ cả on-premise và cloud riêng — Architect thiết kế đóng gói |
| D-09 | *(v0.2)* **Đơn bán giữ hàng ở mức item × kho**, kiện chỉ chọn khi soạn. Phiếu xuất nội bộ vẫn giữ chỗ ở mức kiện như cũ | Bán hàng cần giữ hàng ngay khi duyệt nhưng chưa biết kiện nào sẽ soạn theo FEFO. Trả lời Q-15 cho đơn bán | Đề xuất |
| D-10 | *(v0.2)* **Một bộ máy luồng duyệt dùng chung** (US-006) cho mọi chứng từ cần duyệt | DC-07; tránh mỗi chứng từ một cơ chế | Đề xuất |
| D-11 | *(v0.4)* **Kiểm kê khóa theo vị trí trong lệnh**, không khóa cả kho. K5 = kiện không ở vị trí đang kiểm kê. Hai lệnh đang chạy không được trùng vị trí | Khách hàng chọn (Q-16) để kho vẫn bán hàng khi đang kiểm kê | Đã duyệt |

---

## 4. Acceptance criteria chung (CA)

Áp dụng cho mọi story, **không lặp lại** trong từng story. Story chỉ ghi khi có ngoại lệ.

| ID | Tiêu chí |
|---|---|
| CA-01 Phân quyền | Người dùng không có quyền: nút/menu bị ẩn; nếu gọi trực tiếp thì nhận lỗi "Không có quyền" và hệ thống không thay đổi dữ liệu. Thủ kho chỉ thấy và thao tác trên kho được gán (US-002). Dữ liệu bán hàng theo phạm vi dữ liệu của vai trò (US-005). |
| CA-02 Audit | Mọi thao tác tạo/sửa/đổi trạng thái đều ghi: người thực hiện, thời điểm, giá trị trước/sau (US-004). |
| CA-03 Mã chứng từ | Mã chứng từ do hệ thống sinh khi lưu lần đầu, duy nhất, không sửa được (US-003). |
| CA-04 Màn danh sách | Có phân trang (mặc định 20, chọn 20/50/100), tìm theo mã/tên, lọc theo trạng thái và khoảng ngày, sắp xếp theo cột, mặc định mới nhất trước. |
| CA-05 Sửa đồng thời | Nếu bản ghi đã bị người khác sửa sau khi mình mở, lưu sẽ bị từ chối với thông báo "Dữ liệu đã thay đổi, vui lòng tải lại". |
| CA-06 Trạng thái | Chỉ cho phép các bước chuyển trạng thái đã định nghĩa trong story. Bước không hợp lệ bị từ chối với thông báo nêu rõ trạng thái hiện tại. |
| CA-07 Định dạng | Ngày `dd/MM/yyyy`, ngày giờ `dd/MM/yyyy HH:mm`, theo múi giờ cấu hình (US-008). Số lượng tối đa 3 chữ số thập phân; tiền theo số thập phân cấu hình ở US-008, có dấu phân cách hàng nghìn. |
| CA-08 Thông báo lỗi | Lỗi nhập liệu hiển thị tại trường. Lỗi nghiệp vụ hiển thị bằng hộp thoại có nội dung cụ thể (ví dụ: "Serial ABC-001 đã tồn tại"), không dùng mã lỗi chung chung. |
| CA-09 PDA | Ô quét luôn được focus sau mỗi lần quét; âm thanh/rung khác nhau cho quét thành công và lỗi; dùng được bằng một tay. *v0.4:* R1 không hỗ trợ offline — mất mạng thì báo rõ "Mất kết nối", giữ lại thao tác quét chưa gửi được và cho gửi lại khi có mạng, không tự ghi nhận hai lần. |
| CA-10 | *(Bỏ ở v0.3 — không còn multi-tenant. Giữ số hiệu để không đổi tham chiếu.)* |
| CA-11 ĐVT *(v0.2)* | Ở mọi chứng từ có số lượng: hiển thị SL theo ĐVT giao dịch kèm quy đổi ĐVT cơ sở khi khác nhau; lưu ĐVT, SL, hệ số tại thời điểm lập và SL cơ sở (US-016). |
| CA-12 Tiền & làm tròn *(v0.2)* | Làm tròn nửa lên theo số thập phân tiền của doanh nghiệp (US-008), ở **từng dòng** trước khi cộng tổng. Thuế tính trên thành tiền sau chiết khấu của từng dòng. Giá vốn, giá trị tồn, lãi gộp chỉ hiển thị cho người có quyền (US-005 AC 9). |
| CA-13 Kỳ đã khóa *(v0.2)* | Không tạo, sửa, hủy, ghi sổ, phát hành chứng từ có ngày thuộc kỳ đã khóa (R-11, US-153). |

---

## 5. Definition of Ready / Done

**DoR** — story chỉ được bắt đầu xây dựng khi:
1. Có ID, epic, vai trò, giá trị, ưu tiên, cỡ.
2. AC kiểm thử được, có cả trường hợp lỗi.
3. Định nghĩa màn hình đầy đủ (nếu story có UI).
4. Story phụ thuộc đã Done hoặc làm cùng lúc.
5. Không còn câu hỏi mở mức **Cao** gắn với story.
6. PO đã duyệt.

**DoD:**
1. Đạt mọi AC của story và các CA liên quan.
2. Có unit test và test tích hợp cho quy tắc nghiệp vụ; *v0.3:* có test với từng tổ hợp phân hệ bật/tắt liên quan (US-007 AC 7).
3. QA đã chạy test case: happy path, lỗi, biên, phân quyền.
4. Ghi sổ giao dịch, giá vốn và audit đúng.
5. Không còn lỗi mức Critical/Major.
6. Tài liệu API/ghi chú phát hành đã cập nhật.

---

## 6. Nhật ký quyết định (câu hỏi đã trả lời)

**v0.4:** khách hàng đã trả lời **toàn bộ** câu hỏi mở trong chat ngày 2026-11-08. Không còn câu hỏi mở mức Cao. Mỗi file epic có mục **"Cập nhật v0.4"** ghi rõ thay đổi theo từng câu trả lời.

### Quyết định thiết kế & phạm vi

| # | Câu hỏi | Quyết định | Ảnh hưởng |
|---|---|---|---|
| Q-01 | Xác nhận giả định A-01…A-08 | Thay bằng DC-01…DC-08 (Brief §0.1) | Toàn bộ |
| Q-02 | Tách trạng thái kiện 2 trục (D-01) | **Đồng ý** | US-033, E05+ |
| Q-09 | Soạn một phần tự tách kiện con (D-05) | **Đồng ý** | US-052, US-053, US-131, US-132 |
| Q-26 | Mô hình triển khai | **Hỗ trợ cả on-premise và cloud riêng**, tùy khách hàng | US-007, D-08 |
| Q-34 | Nhiều pháp nhân | **Mỗi pháp nhân một bản cài đặt** | US-007 |
| Q-21 | Kế toán tổng hợp | **Không làm**, chỉ công nợ theo chứng từ | E15, E16 |
| Q-08 | Đăng nhập | **Tài khoản nội bộ** | US-001 |
| Q-25 | Hóa đơn điện tử | R1 **ghi số thủ công**; kết nối API ở R2 | US-123 |
| Q-22 | Ngoại tệ | **R1 chỉ VND** | US-020, US-112, US-142 |
| Q-33 | Phạm vi giá vốn bình quân | **Toàn doanh nghiệp** (xác nhận D-06) | E16 |
| Q-29 | Phân bổ chi phí mua vào giá vốn | **R2** | US-150, US-142 |
| Q-28 | Kết nối API đơn vị vận chuyển, COD | **R2** | US-133 |
| Q-16 | Phạm vi khóa khi kiểm kê | **Khóa theo vị trí trong lệnh** (D-11) | US-081, K5, E06, E07, E14 |
| Q-32 | ĐVT chung, hai ĐVT song song | **Có cả hai** → US-016 AC 10, story mới **US-017** | E02, E10, E13, E16 |

### Quyết định nghiệp vụ chi tiết

| # | Câu hỏi | Quyết định | Story |
|---|---|---|---|
| Q-03 | PO có cần duyệt | Có, theo luồng cấu hình (US-006) | US-022 |
| Q-04 | Thiết bị in tem/nhãn | **Máy in nhiệt** (khổ cấu hình) + **PDF A4** dự phòng | US-011, US-032, US-132 |
| Q-05 | Nhập vượt PO | Cho vượt trong **dung sai % theo item** (mặc định 0%) | US-012, US-030 |
| Q-06 | Nguồn serial kiện | **Hệ thống sinh**; cho quét mã NCC làm serial | US-030 |
| Q-07 | Cột QC trong file tồn đầu kỳ | Có, tùy chọn, **trống = Đạt** | US-036 |
| Q-10 | Hàng thất lạc khi nhận thiếu | **Kho ảo Thất lạc**; quá 30 ngày thì hủy | US-055 |
| Q-11 | Kiện lạ khi kiểm kê | **Tạo kiện khi duyệt kết quả** | US-083 |
| Q-12 | Kênh xuất kiện FAILED/hết hạn | **Chỉ Trả NCC và Hủy hàng** | US-041, US-060 |
| Q-13 | Đếm mù | **Cấu hình theo lệnh**, mặc định đếm mù | US-080, US-082 |
| Q-14 | Hoàn tất khi còn kiện chưa đếm | **Cho hoàn tất, không điều chỉnh** | US-085 |
| Q-15 | Mức giữ hàng | Đơn bán: item × kho (D-09); phiếu xuất nội bộ: mức kiện | US-122, US-061 |
| Q-17 | Phạm vi tồn an toàn | **Theo từng kho** | US-012, US-101 |
| Q-18 | Gộp kiện cùng trạng thái QC | **Có** | Gộp kiện (R2) |
| Q-19 | Khóa sổ kỳ | Có (US-153) | US-153 |
| Q-20 | Thời hạn lưu | Audit **10 năm**, thông báo **90 ngày**, file xuất **30 ngày** | US-004, US-102, US-093 |
| Q-23 | Giá gồm/chưa gồm VAT | **Cấu hình từng bảng giá** | US-112 |
| Q-24 | Vượt hạn mức công nợ | **Chuyển duyệt** | US-121 |
| Q-27 | Ảnh/chữ ký khi giao | **Ảnh biên bản, tùy chọn** | US-133 |
| Q-30 | Đặt cọc theo đơn | **Có**, phiếu thu gắn đơn, tự cấn trừ vào HĐ của đơn | US-120, US-123, US-141 |
| Q-31 | Tiêu chí gom đợt soạn | **Ngày giao, đơn vị vận chuyển, khách hàng** | US-130 |
| FD-4 | Hoàn tác tách kiện | **Có**, khi kiện con chưa phát sinh giao dịch | US-070 |
| FD-5 | Đến ngày tái kiểm | **Tự chuyển về Chờ QC** (chức năng lên R1) | US-041, EV-26 |
| FD-8 | Phiếu đếm giấy dự phòng | **Có** | US-082 |
| FD-9 | PDA offline | **Không ở R1** (CA-09) | Mọi story PDA |
| US-007 | Tắt E14 nhưng dùng Bán hàng | **Phiếu giao đơn giản**, quét kiện trực tiếp | US-007, US-133 AC 10 |
| — | Gộp kiện cùng lô gốc + cùng kho | Xác nhận từ code (`WAREHOUSE_SERIAL_NUMBERS_NOT_SAME_ORIGINAL_LOT`, `…_NOT_SAME_WAREHOUSE`) | Gộp kiện (R2) |
| — | Kiện BTP/TP soạn nguyên kiện | Xác nhận từ code (`WAREHOUSE_LOT_NEED_TO_BE_PICKED_FULL`) | US-052, US-131 |

### Điểm cần xác nhận khi PO duyệt story

Không còn câu hỏi chặn việc xây dựng. Các điểm dưới đây là **đề xuất của BA** nằm trong story, PO chỉ cần đồng ý hoặc sửa khi duyệt:
- Tham số mặc định: dung sai đơn giá HĐ mua 0% (US-142), quá hạn kho Thất lạc 30 ngày (US-055), tối đa 50 đơn/đợt soạn (US-130), giữ hàng quá hạn 3 ngày (US-122).
- Ưu tiên giá: riêng KH > nhóm KH > chung > giá mặc định (US-112); quy tắc chiết khấu "lấy mức có lợi nhất, không cộng dồn" (US-113).
- Thời điểm trừ tồn bán hàng là lúc xác nhận xuất kho (E14).

## 7. Khác biệt so với hệ thống cũ (cần PO xác nhận)

Mỗi mục đã được ghi chú *Mới* / *Assumption* / *Khác hệ thống cũ* trong story tương ứng.

| Nhóm | Thay đổi | Story | Lý do |
|---|---|---|---|
| **Sửa lỗ hổng** | Soạn một phần tự tách kiện (D-05) | US-052, US-131 | Một serial không được nằm ở hai nơi |
| | Kiểm kê thiếu trên kiện đang giữ chỗ thì giảm reserve theo | US-084 | Tránh reserve > remain |
| | Cảnh báo hết hạn không báo trùng kiện sắp hết hạn | US-100 | Hệ thống cũ gộp hai danh sách |
| | Yêu cầu chuyển chỉ `COMPLETED` khi đã cấp đủ hoặc đóng thủ công | US-054 | Cũ đóng dù chưa cấp đủ |
| | Chốt sổ tháng chạy đầu ngày 1, idempotent | US-092 | Cũ chạy 23:59:59 ngày 1 |
| **Siết kiểm soát** | Chặn hàng hết hạn khỏi soạn/xuất thông thường | US-041 | Cũ chỉ cảnh báo |
| | Chặn kiểm kê ở cả quét nhận, đổi vị trí, thực xuất, soạn đơn bán | US-033, US-056, US-062, US-081, US-131 | Cũ chỉ chặn một phần |
| | Người duyệt ≠ người lập/người kiểm | US-006, US-022, US-084 | Nguyên tắc bốn mắt |
| | Mã lý do chuẩn hóa thay cho ghi chú tự do | US-014 | Thống kê được |
| | *v0.2:* Khóa sổ kỳ, khóa tham số tiền tệ sau giao dịch đầu | US-153, US-008 | Số liệu đã báo cáo không bị đổi |
| **Bổ sung chức năng** | Đếm lại sau khi bị từ chối; kiện lạ; báo cáo kiểm kê | US-083…085 | Cũ không có |
| | Đổi vị trí kiện, cảnh báo tồn an toàn, hủy hàng, đóng chứng từ thủ công | US-056, US-101, US-060, US-023, US-050, US-063 | Vận hành thực tế |
| | *v0.2–v0.3:* Khởi tạo hệ thống & bật/tắt phân hệ, vai trò tự định nghĩa, luồng duyệt nhiều cấp, ĐVT quy đổi, nhóm hàng | US-005…008, US-015, US-016 | DC-03, DC-05, DC-07 |
| | *v0.2:* Khách hàng, bảng giá, chiết khấu, đơn bán, giữ hàng, hóa đơn, trả hàng | US-110…125 | DC-06 + yêu cầu phân hệ Bán hàng |
| | *v0.2:* Wave, soạn PDA, đóng gói, giao hàng (thay `DeliveryOrder` mỏng) | US-130…133 | DC-06 |
| | *v0.2:* Công nợ phải thu/phải trả, đối chiếu 3 chiều | US-140…145 | Yêu cầu phân hệ Công nợ |
| | *v0.2:* Giá vốn bình quân di động (cũ có `unitPrice` nhưng không có logic) | US-150…153 | DC-04 |
| **Đơn giản hóa** | Trạng thái kiện 2 trục (D-01) thay enum hơn 40 giá trị | Mọi epic | — |
| | QC thủ công, bỏ pooled/individual/sampling | US-040 | Đưa sang R3 |
| | Chỉ 3 loại phiếu xuất nội bộ, 1 loại yêu cầu chuyển | US-060, US-050 | Các loại còn lại phụ thuộc sản xuất (R3) |

---

## 8. Đánh giá INVEST & DoR (v0.4)

Sau khi khách hàng trả lời toàn bộ câu hỏi, **không còn story nào vướng câu hỏi mức Cao**. Điều kiện DoR còn lại cho mọi story là **PO duyệt nội dung** (DoR mục 6).

| Story | Cỡ | Đạt DoR (nội dung)? | Đề xuất tách nếu story quá lớn |
|---|---|---|---|
| US-030 | L | ✔ | 030a Lập phiếu & lưu · 030b Sinh kiện hàng loạt, serial NCC, dung sai, kiểm HSD |
| US-033 | L | ✔ | 033a Quét & xác nhận · 033b Hoàn tất phiếu/PO & thông báo |
| US-052 | L | ✔ | 052a Soạn nguyên kiện · 052b Soạn một phần + tách tự động |
| US-054, US-062, US-081, US-084, US-092 | L | ✔ | Như v0.1 |
| US-082 | L | ✔ | 082a Quét đếm (đếm mù) · 082b Không tìm thấy, tiến độ, phiếu giấy |
| US-006 | L | ✔ | 006a Cấu hình luồng + duyệt tuần tự + từ chối · 006b Quá hạn, thu hồi, hộp "Chờ tôi duyệt" |
| US-017 | L | ✔ | 017a Cấu hình + nhập/tem/tồn hai ĐVT · 017b Xuất một phần, bán theo kg thực tế, kiểm kê |
| US-120 | L | ✔ | 120a Đầu đơn, dòng hàng, giá/CK/thuế, gửi · 120b Mở lại, hủy, đóng, sao chép, in, đặt cọc |
| US-123 | L → M | ✔ | R1 chỉ ghi số thủ công nên nhỏ lại; kết nối HĐĐT tách thành story R2 |
| US-131 | L | ✔ | 131a Soạn kiện gợi ý + vị trí đóng gói · 131b Thay kiện, thiếu hàng, trả về vị trí |
| US-133 | L | ✔ | 133a Xuất kho + trừ tồn + giá vốn · 133b Giao thành công/thất bại · 133c Phiếu giao đơn giản (khi tắt E14) |
| US-142 | L | ✔ | 142a HĐ từ phiếu nhập + ghi nợ · 142b Đối chiếu lệch + duyệt + điều chỉnh giá vốn |
| US-151 | L | ✔ | 151a Tính tức thời khi xuất · 151b Tính lại khi ghi lùi ngày / hủy |
| 62 story còn lại | S/M | ✔ | — |

**Tổng hợp v0.4:** **79/79** story đủ nội dung để xây dựng, chờ PO duyệt. Phạm vi đã thay đổi theo câu trả lời: thêm US-017 (hai ĐVT), tái kiểm theo ngày lên R1, đặt cọc theo đơn vào R1; kết nối HĐĐT, phân bổ chi phí mua, kết nối vận chuyển chuyển sang R2.

## 9. Release & thứ tự xây dựng

**Quyết định (2026-11-08):** dự án phát triển cá nhân — **không chia sprint**; **go-live một lần khi đủ R1** (không tách R1a/R1b).

Thứ tự xây dựng 75 story R1 theo 10 mốc (M0 nền móng kỹ thuật → M9 ổn định & go-live), kèm kịch bản kiểm chứng từng mốc và cách xử lý phụ thuộc vòng: **[Lộ trình xây dựng R1](../../backlog-planning/mes-api-warehouse/build-roadmap.md)**.

4 story để R2: US-111, US-113, US-124, US-125.

Ba nền tảng **khó làm lại sau** nên có từ đầu (M0): cơ chế bật/tắt phân hệ và migration cho từng bản cài đặt (D-08), ĐVT cơ sở (D-07), giá vốn trên sổ giao dịch (D-06).

## 10. Bước tiếp theo đề xuất

| # | Hoạt động | Người thực hiện | Đầu ra |
|---|---|---|---|
| 1 | PO duyệt nội dung 79 story (đặc biệt các tham số mặc định ở §6) | PO | Story chuyển trạng thái *Ready* |
| 2 | Architect thiết kế đóng gói triển khai cho cả on-premise và cloud riêng, cơ chế bật/tắt phân hệ và migration (D-08) | Architect | Tài liệu kiến trúc triển khai |
| 3 | ✅ Lộ trình xây dựng theo mốc (thay cho sprint plan) | BA | [build-roadmap.md](../../backlog-planning/mes-api-warehouse/build-roadmap.md) |
| 5 | Wireframe: màn PDA (quét nhận, soạn theo đợt, đóng gói, giao hàng, kiểm kê, cân hai ĐVT) và màn web (đơn bán, bảng giá, hóa đơn, phiếu thu/chi, luồng duyệt) | BA / UX | `working-artifacts/mockup-wireframe/mes-api-warehouse/` |
