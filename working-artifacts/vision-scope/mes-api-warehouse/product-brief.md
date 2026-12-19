# Product Brief — Hệ thống Quản lý Kho (WMS)
### Reverse-engineered từ `mes-api-warehouse` (AKAMES MES)

| Mục | Nội dung |
|---|---|
| Dự án nguồn | `mes-api-warehouse` v5.0.0 (+ thư viện `mes-core` v5.0.0) — FPT AKAMES MES |
| Mục đích | Tái dựng bức tranh nghiệp vụ kho của hệ thống hiện tại làm đầu vào để xây một sản phẩm Quản lý kho (WMS) mới |
| Đối tượng đọc | Product Owner, BA, Solution Architect, Dev lead, QA |
| Phương pháp | Reverse engineering: đọc controller (46), entity (~60), service, Kafka consumer, Quartz job, Feign client, migration và README nghiệp vụ có sẵn |
| Ngày | 2026-11-08 |
| Trạng thái | **Draft v0.5** — v0.5 (2026-11-15): thêm yêu cầu **lập kế hoạch giao 7 ngày, phân loại đơn MTO / STOCK / FLASH, chuyến xuất đầu ngày – cuối ngày, đóng kho cuối ngày và màn hình theo dõi đơn** (§0.9); khách hàng đã trả lời Q-35…Q-44 cùng ngày (§0.9.7), E17 vào R1. v0.4: khách hàng đã trả lời toàn bộ câu hỏi mở (§0.8). v0.3: đổi mô hình triển khai sang **mỗi doanh nghiệp một bản cài đặt riêng, không multi-tenant** (DC-05). v0.2: đã cập nhật theo câu trả lời ở §11 và bổ sung phân hệ Admin, Công nợ & Bán hàng (xem §0). Các mục *Inferred* / *Open* còn lại vẫn chờ xác nhận |

**Nhãn độ tin cậy** dùng trong tài liệu:
- **Confirmed** — thấy rõ trong code (service/logic thực thi).
- **Inferred** — suy ra từ cấu trúc code/tên/entity, cần xác nhận.
- **Open** — chưa đủ bằng chứng.
- **Decided** — khách hàng/PO đã trả lời (v0.2).

**Cách đọc tài liệu:** §1–§8 mô tả **hệ thống cũ** (kết quả reverse engineering), giữ nguyên làm tham chiếu. **§0 là định hướng cho sản phẩm mới** và được ưu tiên khi mâu thuẫn với §9–§10.

---

## 0. Cập nhật v0.2–v0.4 — Quyết định của khách hàng & phạm vi mới

> **v0.3 (2026-11-08):** khách hàng đổi câu trả lời số 5 — sản phẩm **triển khai riêng cho từng doanh nghiệp**, không dùng multi-tenant. Đã sửa DC-05 và mọi nội dung liên quan (tenant, quản trị nền tảng, giới hạn gói, cách ly tenant).

### 0.1 Quyết định từ câu trả lời §11

| # | Câu hỏi | Câu trả lời | Hệ quả cho sản phẩm | Mã quyết định |
|---|---|---|---|---|
| 1 | Khách hàng mục tiêu | Doanh nghiệp **chưa có hệ thống nào** | WMS độc lập, tự quản mọi danh mục. Sản phẩm phải đủ để vận hành một mình: kho + bán hàng + công nợ. Tích hợp MES/QMS vẫn là gói mở rộng | DC-01 |
| 2 | Đóng gói nhiều cấp | Một cấp kiện như hiện tại, **mở rộng được về sau** | Giữ mô hình Lô gốc → Kiện. Thiết kế dữ liệu để thêm được "đơn vị chứa" (pallet/thùng) mà không phải chuyển đổi dữ liệu | DC-02 |
| 3 | Quy đổi ĐVT | **Có** | Mỗi item có **ĐVT cơ sở** (dùng để lưu tồn) và các ĐVT quy đổi. Chứng từ nhập/xuất/bán dùng được bất kỳ ĐVT nào của item | DC-03 |
| 4 | Định giá tồn kho | **Có** — BA chọn phương pháp | **Bình quân gia quyền di động (tức thời)**, tính theo item × doanh nghiệp. Lý do ở §0.3 | DC-04 |
| 5 | Multi-tenant | ~~Có~~ → **Không** *(v0.3)* — mỗi doanh nghiệp dùng **một bản cài đặt riêng** | Mỗi doanh nghiệp có ứng dụng và CSDL riêng. Mọi khách hàng dùng **chung một mã nguồn sản phẩm**; khác biệt giữa khách hàng xử lý bằng **cấu hình và bật/tắt phân hệ**, không tạo nhánh code riêng (bài học từ hệ thống cũ có nhiều bản build riêng). Một bản cài đặt = một doanh nghiệp (một pháp nhân); cấu trúc: Doanh nghiệp → Chi nhánh → Kho → Vị trí | DC-05 |
| 6 | Bán hàng / outbound | **Có** | Thêm đơn bán, soạn theo đợt (wave), đóng gói, giao hàng, hóa đơn bán | DC-06 |
| 7 | Phê duyệt | **Cấu hình nhiều cấp** | Bộ máy duyệt dùng chung: theo loại chứng từ, theo ngưỡng giá trị, nhiều bước | DC-07 |
| 8 | GMP / chữ ký điện tử | **Không cần** | Giữ audit trail (ai/khi nào/trước–sau), không làm chữ ký điện tử 21 CFR Part 11 | DC-08 |

### 0.2 Định vị sản phẩm (thay cho §2.2)

> **Dành cho** doanh nghiệp vừa và nhỏ có kho hàng — thương mại, phân phối, sản xuất — **chưa dùng hệ thống quản lý nào**,
> **cần** quản lý tồn kho chính xác tới từng kiện/lô, bán hàng và theo dõi công nợ trên cùng một nơi,
> **sản phẩm** là phần mềm quản lý kho theo lô/serial, có bán hàng và công nợ, **triển khai riêng cho từng doanh nghiệp**, vận hành bằng quét mã trên PDA,
> **mang lại** tồn kho và giá vốn đúng theo thời gian thực, giao đúng hàng đúng lô, biết khách nợ bao nhiêu và nợ nhà cung cấp bao nhiêu.
> **Khác với** phần mềm bán hàng thông thường (chỉ quản lý tồn theo mã hàng), sản phẩm **quản lý tới từng kiện, hạn dùng và trạng thái chất lượng**, nên phù hợp với hàng có lô/hạn dùng.

**Ngoài phạm vi sản phẩm (cần khách hàng xác nhận):** kế toán tổng hợp (sổ cái, báo cáo tài chính, thuế), lương/nhân sự, sản xuất (BOM, lệnh sản xuất — chỉ có qua gói tích hợp), thương mại điện tử/POS bán lẻ tại quầy.

### 0.3 Lựa chọn phương pháp tính giá vốn (DC-04)

| Phương pháp | Ưu điểm | Nhược điểm | Kết luận |
|---|---|---|---|
| **Bình quân gia quyền di động** | Giá vốn có ngay khi xuất; không phụ thuộc kiện nào được soạn; được phép theo chế độ kế toán VN; dễ giải thích; phổ biến ở phần mềm kế toán VN | Chứng từ ghi lùi ngày phải tính lại giá các giao dịch sau đó | **Chọn** |
| Bình quân cuối kỳ | Đơn giản, chỉ tính một lần cuối tháng | Không có giá vốn và lãi gộp trong kỳ — không hợp với bán hàng hằng ngày | Không chọn |
| FIFO theo giá trị (lớp giá) | Sát giá thực tế khi giá biến động | Phức tạp; giá vốn bị lệch với lô vật lý khi soạn theo FEFO | Không chọn |
| Thực tế đích danh (theo kiện) | Hệ thống đã theo dõi tới kiện | Kiện bị tách/gộp, chi phí mua phân bổ sau và điều chỉnh kiểm kê khiến tính toán rất phức tạp | Để mở cho R3 nếu khách hàng có hàng giá trị cao |

**Quy tắc chính:**
- Giá bình quân tính theo **item trên toàn doanh nghiệp** (toàn bản cài đặt), không theo kho. Vì vậy chuyển kho nội bộ không làm đổi giá.
- Phương pháp **cố định sau giao dịch đầu tiên**.
- Giá nhập lấy theo đơn giá PO (quy về ĐVT cơ sở, chưa VAT, đã trừ chiết khấu). Khi có hóa đơn NCC thì điều chỉnh theo giá hóa đơn.
- Chi tiết ở story US-150…US-153.

### 0.4 Phân hệ của sản phẩm mới

| Phân hệ | Nội dung | Epic |
|---|---|---|
| **Admin (Quản trị hệ thống)** | Khởi tạo hệ thống, thông tin doanh nghiệp & bật/tắt phân hệ; người dùng & hồ sơ nhân sự; vai trò & ma trận quyền tự cấu hình; luồng duyệt nhiều cấp; chi nhánh/kho/vị trí; sản phẩm, nhóm hàng, ĐVT & quy đổi; NCC; mã lý do; mẫu mã chứng từ; audit | E01, E02 |
| **Kho** | Mua hàng, nhập kho, QC, điều chuyển, xuất kho nội bộ, xử lý lô, kiểm kê, tồn kho & báo cáo, cảnh báo | E03–E11 |
| **Bán hàng** | Khách hàng & chăm sóc, bảng giá, chiết khấu, đơn bán, giữ hàng, hóa đơn bán, hàng bán trả lại | E12, E13 |
| **Xuất kho theo đơn bán** | Đợt soạn (wave), soạn, đóng gói, giao hàng | E14 |
| **Điều phối giao hàng** *(v0.5)* | Phân loại đơn MTO / STOCK / FLASH, kế hoạch giao 7 ngày, chuyến xuất đầu ngày – cuối ngày, bàn giao đơn vị vận chuyển, đóng kho cuối ngày, theo dõi đơn | E17 (đề xuất) |
| **Công nợ** | Phải thu, phiếu thu, hóa đơn mua & phải trả, phiếu chi, tuổi nợ, đối chiếu, số dư đầu kỳ | E15 |
| **Giá vốn** | Giá nhập, giá xuất bình quân di động, giá trị tồn, khóa sổ kỳ | E16 |

### 0.5 Tính năng bổ sung (nối tiếp §5)

| ID | Phân hệ | Tính năng | Ưu tiên | Ghi chú |
|---|---|---|---|---|
| F-33 | Admin | Khởi tạo hệ thống khi triển khai: thiết lập lần đầu, dữ liệu mặc định, bật/tắt phân hệ | M | DC-05 (v0.3) |
| F-34 | Admin | Thông tin doanh nghiệp & tham số hệ thống (tiền tệ, múi giờ, VAT, logo trên chứng từ) | M | — |
| F-35 | Admin | Vai trò tự định nghĩa + ma trận quyền chỉnh được | M | Trước đây là R2 |
| F-36 | Admin | Luồng duyệt nhiều cấp cấu hình được theo loại chứng từ và ngưỡng giá trị | M | DC-07 |
| F-37 | Admin | Chi nhánh → Kho → Vị trí (thay cho Xưởng) | M | DC-01 |
| F-38 | Admin | Nhóm hàng dạng cây; ĐVT & quy đổi | M | DC-03 |
| F-55 | Admin | *(v0.4)* Quy đổi ĐVT chung (kg ↔ g) và theo dõi hai ĐVT song song (catch weight) | M | Q-32 |
| F-39 | Bán hàng | Quản lý khách hàng, nhóm KH, hạn mức công nợ | M | — |
| F-40 | Bán hàng | Lịch sử mua hàng & hoạt động chăm sóc khách hàng | S | — |
| F-41 | Bán hàng | Template bảng giá bán (theo KH/nhóm KH, bậc số lượng, hiệu lực) | M | — |
| F-42 | Bán hàng | Chính sách chiết khấu | S | — |
| F-43 | Bán hàng | Đơn bán hàng, duyệt, kiểm tra hạn mức công nợ, giữ hàng | M | — |
| F-44 | Bán hàng | Hóa đơn bán hàng; R1 ghi số HĐĐT thủ công, kết nối API ở R2 | M | Q-25 đã trả lời (v0.4) |
| F-45 | Bán hàng | Hàng bán bị trả lại | S | — |
| F-46 | Bán hàng | Báo cáo doanh số, lãi gộp | S | Cần giá vốn |
| F-47 | Outbound | Đợt soạn (wave), soạn theo đợt trên PDA | M | DC-06 |
| F-48 | Outbound | Đóng gói, nhãn thùng, phiếu đóng gói | M | — |
| F-49 | Outbound | Phiếu giao hàng, xác nhận giao/giao thất bại | M | — |
| F-50 | Công nợ | Công nợ phải thu, phiếu thu, cấn trừ | M | — |
| F-51 | Công nợ | Hóa đơn mua, đối chiếu 3 chiều, công nợ phải trả, phiếu chi | M | — |
| F-52 | Công nợ | Báo cáo tổng hợp, tuổi nợ, biên bản đối chiếu; số dư đầu kỳ | M | — |
| F-53 | Giá vốn | Giá nhập, giá xuất bình quân di động, tính lại giá khi ghi lùi ngày | M | DC-04 |
| F-54 | Giá vốn | NXT có giá trị, giá trị tồn kho, khóa sổ kỳ | M | — |
| F-56 | Điều phối | *(v0.5)* Phân loại đơn theo loại hàng: **MTO**, **STOCK**, **FLASH** | M | §0.9, Q-36 |
| F-57 | Điều phối | *(v0.5)* Luồng hàng MTO: giao thẳng cho khách, không tạo tồn kho | M | §0.9, Q-35 |
| F-58 | Điều phối | *(v0.5)* Kế hoạch giao 7 ngày tới, tự sắp xếp, cập nhật cuốn chiếu, sửa tay được | M | §0.9, Q-39 |
| F-59 | Điều phối | *(v0.5)* Chuyến xuất trong ngày: đầu ngày, cuối ngày; đơn FLASH đi trong ngày bằng Giao Hàng Nhanh | M | §0.9, Q-37, Q-38 |
| F-60 | Điều phối | *(v0.5)* Bàn giao đơn vị vận chuyển theo chuyến (danh sách đơn/thùng bàn giao) | M | *Inferred* từ "đưa cho bên vận chuyển" |
| F-61 | Điều phối | *(v0.5)* Đóng kho cuối ngày bắt buộc; đơn đã đi chuyển **Hoàn tất** | M | §0.9, Q-40…Q-42 |
| F-62 | Điều phối | *(v0.5)* Màn hình theo dõi đơn cho kho văn phòng | M | §0.9, Q-43 |

**Vai trò bổ sung:** Nhân viên bán hàng (SAL), Quản lý bán hàng (SAM), Nhân viên đóng gói/giao hàng (PCK). Kế toán (ACC) mở rộng sang công nợ, giá vốn, hóa đơn.

### 0.6 Phạm vi release đề xuất (thay cho §9)

| Release | Nội dung | Ghi chú |
|---|---|---|
| **R1 — MVP** | Toàn bộ story Must của Admin, Kho (48 story cũ đã điều chỉnh), Bán hàng cốt lõi (KH, bảng giá, đơn bán, duyệt, giữ hàng, hóa đơn), Outbound (wave, soạn, đóng gói, giao), Công nợ, Giá vốn | Khách hàng chưa có hệ thống nên cần bán hàng + công nợ ngay khi go-live, nếu không vẫn phải dùng Excel song song. **Go-live một lần khi đủ R1** (quyết định 2026-11-08). Thứ tự xây dựng: [Lộ trình R1](../../backlog-planning/mes-api-warehouse/build-roadmap.md) |
| **R2** | Chiết khấu nâng cao/khuyến mãi tặng hàng, chăm sóc KH, hàng bán trả lại, báo cáo lãi gộp, kết nối API hóa đơn điện tử, phân bổ chi phí mua vào giá vốn, yêu cầu mua, gộp kiện, điều chuyển nhanh, truy xuất nguồn gốc, kết nối đơn vị vận chuyển, ủy quyền duyệt | — |
| **R1** *(v0.5, bổ sung)* | E17 Điều phối giao hàng (F-56…F-62), mọi kho bán hàng | Quyết định ở §0.9.7; API Giao Hàng Nhanh vẫn ở R2 |
| **R3** | Gói tích hợp sản xuất & chất lượng (như §9.3), đơn vị chứa nhiều cấp (DC-02), giá thực tế đích danh (tùy chọn) | — |

Chi tiết capability và story: [Functional Decomposition v0.2](../../functional-decomposition/mes-api-warehouse/functional-decomposition.md), [User Stories](../../user-stories/mes-api-warehouse/README.md).

### 0.7 Giả định cũ bị thay thế

| Giả định cũ (§10 / FD §0) | Trạng thái v0.2 |
|---|---|
| A-01 WMS độc lập | **Giữ** (DC-01), mở rộng thêm bán hàng + công nợ |
| A-02 Một cấp đóng gói | **Giữ**, có yêu cầu mở rộng được (DC-02) |
| A-03 Một ĐVT | **Bỏ** → DC-03 |
| A-04 Không định giá | **Bỏ** → DC-04 |
| A-05 Triển khai riêng từng khách hàng | **Giữ** *(v0.3)* → DC-05: mỗi doanh nghiệp một bản cài đặt, cùng mã nguồn, khác biệt bằng cấu hình |
| A-06 Không có outbound theo đơn bán | **Bỏ** → DC-06 |
| A-07 Duyệt một cấp | **Bỏ** → DC-07 |
| A-08 Audit, chưa cần chữ ký điện tử | **Giữ** (DC-08) |

### 0.8 Câu trả lời đợt 2 (v0.4, 2026-11-08)

Khách hàng trả lời trực tiếp toàn bộ câu hỏi mở của bộ user story. Các quyết định ảnh hưởng tới phạm vi sản phẩm:

| Chủ đề | Quyết định | Hệ quả phạm vi |
|---|---|---|
| Mô hình triển khai (Q-26) | Hỗ trợ **cả on-premise tại khách hàng lẫn cloud riêng do nhà cung cấp vận hành**, tùy khách hàng | Bộ cài đặt phải chạy được ở cả hai môi trường; cần tài liệu sao lưu/nâng cấp cho cả hai |
| Kế toán tổng hợp (Q-21) | **Không làm** — chỉ quản lý công nợ theo chứng từ | Giữ ngoài phạm vi; doanh nghiệp dùng phần mềm kế toán riêng |
| Hóa đơn điện tử (Q-25) | R1 **ghi số thủ công** (phát hành trên cổng nhà cung cấp rồi nhập số HĐ); kết nối API ở R2 | Giảm phạm vi R1 |
| Đăng nhập (Q-08) | Tài khoản nội bộ | SSO ngoài phạm vi |
| Pháp nhân (Q-34) | Mỗi pháp nhân một bản cài đặt | Không có báo cáo hợp nhất |
| Ngoại tệ (Q-22) | R1 chỉ VND | — |
| Giá vốn (Q-33) | Bình quân di động trên toàn doanh nghiệp | Xác nhận D-06 |
| Chi phí mua (Q-29), kết nối vận chuyển (Q-28) | Để R2 | — |
| Đặt cọc theo đơn (Q-30) | **Có** — phiếu thu gắn đơn bán | Thêm vào R1 |
| Khóa khi kiểm kê (Q-16) | **Khóa theo vị trí trong lệnh**, không khóa cả kho | Kho vẫn bán hàng khi đang kiểm kê vị trí khác |
| ĐVT (Q-32) | **Có** quy đổi ĐVT chung (kg ↔ g) **và** theo dõi hai ĐVT song song (catch weight) | Thêm story US-017 |
| Lưu trữ (Q-20) | Audit 10 năm, thông báo 90 ngày, file xuất 30 ngày | — |

Danh sách đầy đủ (gồm các quyết định thiết kế kho D-01, D-05 và câu hỏi chi tiết): [User Stories README §6](../../user-stories/mes-api-warehouse/README.md).

### 0.9 Yêu cầu mới v0.5 — Điều phối giao hàng (2026-11-15)

**Nguồn:** yêu cầu trực tiếp của khách hàng ngày 2026-11-15. Đối chiếu với code hiện tại (đơn bán, đợt soạn, phiếu giao) để tách phần đã có và phần mới.

#### 0.9.1 Vấn đề

| Vấn đề | Ai bị ảnh hưởng | Tác động |
|---|---|---|
| Kho không có danh sách đơn phải xuất trong những ngày tới, phải tự lọc theo ngày giao | Thủ kho, quản lý kho, kho văn phòng | Không chuẩn bị trước nhân lực, xe, hàng; dễ sót đơn |
| Mọi đơn đi chung một luồng soạn – đóng gói – giao, không phân biệt hàng đặt riêng (MTO), hàng có sẵn (STOCK) và hàng gấp (FLASH) | Kho, bán hàng | Hàng MTO bị coi như hàng tồn kho; đơn gấp không được ưu tiên |
| Không có mốc chốt cuối ngày | Quản lý kho, kế toán | Đơn đã đi vẫn treo ở trạng thái trung gian; số liệu ngày không chốt được |
| Kho văn phòng không xem được tiến độ từng đơn ở một chỗ | Kho văn phòng, bán hàng | Phải hỏi kho hiện trường khi khách hỏi đơn đang ở đâu |

#### 0.9.2 Yêu cầu của khách hàng (diễn giải)

| # | Yêu cầu | Diễn giải | Độ tin cậy |
|---|---|---|---|
| R-17.1 | Tự động sắp xếp đơn sẽ bàn giao cho đơn vị vận chuyển trong **7 ngày tới** | Hệ thống tự lập danh sách theo ngày và chuyến. Danh sách **không cố định**: tự cập nhật khi có đơn mới, đơn đổi ngày, thiếu hàng; người điều phối sửa tay được (dời ngày, đổi chuyến, bỏ khỏi kế hoạch) | Confirmed (yêu cầu); quy tắc xếp lịch Open (Q-39) |
| R-17.2 | Phân loại đơn **MTO** | Hàng làm/đặt riêng cho khách, **xuất thẳng cho khách, không tồn kho** | Confirmed (yêu cầu); luồng vật lý Open (Q-35) |
| R-17.3 | Phân loại đơn **STOCK** | Hàng được **quét và tồn trong kho** — đúng luồng hiện tại: giữ hàng → đợt soạn → đóng gói → giao | Confirmed |
| R-17.4 | Phân loại đơn **FLASH** | Đơn **đi trong ngày**, dùng **Giao Hàng Nhanh** làm đơn vị vận chuyển | Confirmed (yêu cầu); cách kết nối Open (Q-37) |
| R-17.5 | Chuyến xuất **đầu ngày** và **cuối ngày** | Mỗi ngày có hai chuyến; mỗi đơn trong kế hoạch được gán vào một chuyến | Confirmed; giờ chốt Open (Q-38) |
| R-17.6 | **Đóng kho cuối ngày bắt buộc** | Cuối ngày phải thực hiện đóng kho; mọi đơn đã đi trong ngày chuyển trạng thái **Hoàn tất (Complete)** | Confirmed; điều kiện và hệ quả Open (Q-40…Q-42) |
| R-17.7 | **Màn hình theo dõi** cho kho văn phòng | Xem đơn nào đã giao, chưa giao, đã đóng gói chưa và các trạng thái khác | Confirmed; danh sách trạng thái chi tiết Open (Q-43) |

#### 0.9.3 Đối chiếu với hệ thống đang xây

| Chủ đề | Hiện có | Yêu cầu mới | Khoảng trống |
|---|---|---|---|
| Ngày giao | Đơn bán có *Ngày giao dự kiến* | Kế hoạch theo ngày × chuyến, 7 ngày tới | Chưa có khái niệm **chuyến**, chưa có kế hoạch cuốn chiếu |
| Loại đơn | Chỉ có *Phương thức giao*: tự giao / đơn vị vận chuyển / khách tự lấy | MTO / STOCK / FLASH | Thiếu trường loại đơn và luồng riêng cho MTO, FLASH |
| Soạn hàng | Đợt soạn (US-130) lọc được theo ngày giao ở backend, màn hình chưa dùng | Đợt soạn bám theo chuyến | Cần nối đợt soạn với chuyến; chỉ áp dụng cho STOCK |
| Giao hàng | Phiếu giao `READY → SHIPPED → DELIVERED / FAILED → RETURNED` (US-133) | Bàn giao theo chuyến, FLASH qua Giao Hàng Nhanh | Thiếu bàn giao theo chuyến; kết nối đơn vị vận chuyển đang để R2 (Q-28) |
| Trạng thái đơn | `DRAFT … APPROVED, IN_FULFILLMENT, PARTIALLY_SHIPPED, SHIPPED, CLOSED, CANCELLED` | **Hoàn tất** sau đóng kho | Phải chốt "Hoàn tất" trùng với `CLOSED` hay là trạng thái mới (Q-40) |
| Chốt ngày | Không có; chỉ có khóa sổ kỳ giá vốn (US-153) | Đóng kho cuối ngày bắt buộc | Chức năng mới |
| Theo dõi | Danh sách đơn bán lọc theo mã và trạng thái | Bảng theo dõi tiến độ đơn cho kho văn phòng | Chức năng mới |

#### 0.9.4 Phạm vi

**Trong phạm vi (đề xuất E17 — Điều phối giao hàng):**
1. Loại đơn MTO / STOCK / FLASH và luồng xử lý tương ứng.
2. Kế hoạch giao 7 ngày tới: tự sắp xếp, cập nhật cuốn chiếu, sửa tay có ghi lịch sử.
3. Chuyến xuất đầu ngày / cuối ngày; đơn FLASH đi trong ngày.
4. Bàn giao đơn vị vận chuyển theo chuyến, in danh sách bàn giao.
5. Đóng kho cuối ngày bắt buộc, chuyển đơn đã đi sang Hoàn tất, xử lý đơn chưa đi.
6. Màn hình theo dõi đơn cho kho văn phòng.

**Ngoài phạm vi (đề xuất, chờ xác nhận):** tối ưu tuyến xe; ứng dụng tài xế; quản lý đội xe và chi phí vận chuyển; kết nối API với đơn vị vận chuyển khác Giao Hàng Nhanh.

**Vai trò:** không thêm vai trò mới — **Quản lý kho (WHM) kiêm điều phối giao hàng**: sửa kế hoạch, ghi nhận giao thẳng, đóng kho, theo dõi (Q-47, 2026-11-15).

**Release:** **R1**, áp dụng mọi kho bán hàng (Q-44). Kết nối API Giao Hàng Nhanh vẫn ở R2 (Q-37).

#### 0.9.5 Rủi ro và điểm cần lưu ý

| Loại | Nội dung |
|---|---|
| Xung đột phạm vi | ~~FLASH có thể kéo API Giao Hàng Nhanh lên R1~~ → **Đã xử lý** (D-17.3): R1 nhập tay vận đơn |
| Mô hình dữ liệu | MTO giao thẳng không qua kho vẫn phải giữ BR-01, BR-02 và giá vốn bình quân (DC-04) → chứng từ giao thẳng ghi nhập và xuất cùng lúc (D-17.1). **Còn là rủi ro thiết kế**, cần kiến trúc sư xác nhận cách tính giá vốn |
| Trạng thái | ~~Hoàn tất mâu thuẫn với giao thất bại~~ → **Đã xử lý** (D-17.6): giao thất bại sau Hoàn tất đi qua phiếu hàng trả về hoặc hàng bán trả lại |
| Vận hành | ~~Đóng kho chặn công việc hôm sau~~ → **Đã xử lý** (D-17.8): đóng kho không chặn giao dịch, quên đóng thì tự đóng lúc nửa đêm |

#### 0.9.6 Câu hỏi mở (chờ khách hàng)

| # | Câu hỏi | Ảnh hưởng |
|---|---|---|
| Q-35 | Hàng **MTO** đi thế nào? (a) Hàng về kho rồi xuất ngay trong ngày, không cất lên kệ (cross-dock); (b) NCC/xưởng giao thẳng cho khách, hàng không qua kho (drop-ship). Có cần quét kiện, ghi sổ nhập – xuất và tính giá vốn không? | F-57, giá vốn, sổ giao dịch |
| Q-36 | Loại đơn đặt ở **mức đơn hay mức dòng hàng**? Một đơn có cả hàng MTO và STOCK thì tách thành nhiều lần giao hay chờ đủ? Ai chọn loại, có đổi được sau khi duyệt không? | F-56, đơn bán |
| Q-37 | **FLASH**: giờ chốt nhận đơn FLASH trong ngày là mấy giờ? Đi theo chuyến đầu/cuối ngày hay một chuyến riêng? R1 nhập tay mã vận đơn Giao Hàng Nhanh hay cần kết nối API (tạo vận đơn, tra trạng thái)? | F-59, Q-28 |
| Q-38 | Giờ chốt của **chuyến đầu ngày** và **chuyến cuối ngày**? Có cấu hình theo kho không? | F-59 |
| Q-39 | **Quy tắc xếp kế hoạch 7 ngày**: dựa trên ngày giao dự kiến? Có giới hạn số đơn/khối lượng mỗi chuyến không? Đơn thiếu hàng có tự dời ngày không? Đơn quá hạn xử lý ra sao? | F-58 |
| Q-40 | Khi đóng kho, đơn "đã đi" là đơn **đã xuất kho** hay **đã giao thành công**? "Hoàn tất" là trạng thái mới hay dùng `CLOSED`? Đơn đã Hoàn tất mà giao thất bại hoặc khách trả hàng thì xử lý thế nào? | F-61, US-133, US-124 |
| Q-41 | Đơn **chưa đi** lúc đóng kho: tự dời sang chuyến kế tiếp hay phải ghi lý do? | F-58, F-61 |
| Q-42 | Đóng kho **chặn những thao tác nào** cho tới sáng hôm sau (xuất, nhập, chuyển kho)? Ai được đóng, ai được mở lại? Quên đóng thì hệ thống xử lý thế nào? | F-61 |
| Q-43 | Màn hình theo dõi cần **những trạng thái nào** (ví dụ: chờ hàng, chờ soạn, đang soạn, đã đóng gói, đã bàn giao, đang giao, đã giao, giao thất bại, hoàn tất)? Ai xem? Có cần xuất Excel hay tự làm mới không? | F-62 |
| Q-44 | Áp dụng cho **mọi kho** hay bật/tắt theo kho (DC-05: khác biệt bằng cấu hình)? | E17 |

#### 0.9.7 Câu trả lời của khách hàng (2026-11-15)

| # | Quyết định | Hệ quả | Mã |
|---|---|---|---|
| Q-35 | MTO có **hai cách, chọn theo đơn**: (a) **qua kho, xuất ngay** — hàng về kho và xuất trong ngày, không cất kệ; vẫn quét kiện, ghi sổ nhập – xuất, tính giá vốn; (b) **giao thẳng** — NCC/xưởng giao cho khách, hàng không qua kho; kho không quét kiện, chỉ ghi nhận đã giao để tính công nợ và giá vốn | Cách (a) dùng lại nhập kho + xuất kho, bỏ bước cất kệ và giữ hàng. Cách (b) cần chứng từ giao thẳng ghi nhận nhập và xuất cùng lúc (không để lại tồn) để giữ đúng BR-01, BR-02 và giá vốn | D-17.1 |
| Q-36 | **MTO / STOCK gán theo dòng hàng; FLASH gán cho cả đơn** | Một đơn có thể vừa có dòng MTO vừa có dòng STOCK → tách lần giao theo loại dòng. FLASH là mức ưu tiên của đơn, không phải loại hàng | D-17.2 |
| Q-37 | FLASH đi **chuyến riêng** ngay khi đóng gói xong, không chờ chuyến đầu/cuối ngày; **R1 nhập tay mã vận đơn Giao Hàng Nhanh**, API để R2 | Giữ nguyên Q-28 (API đơn vị vận chuyển ở R2) | D-17.3 |
| Q-38 | Giờ chốt chuyến đầu ngày và cuối ngày **cố định toàn hệ thống** | Một tham số hệ thống cho mỗi chuyến, không cấu hình theo kho. Giá trị: **09:00 và 17:00** (Q-45) | D-17.4 |
| Q-39 | Kế hoạch 7 ngày xếp **theo ngày giao dự kiến, không giới hạn công suất** chuyến; đơn STOCK **chưa giữ đủ hàng vẫn giữ lịch, gắn cờ "Thiếu hàng"** | Mặc định vào chuyến cuối ngày của ngày giao dự kiến (*Inferred*). Điều phối dời tay khi cần. Không tự dời vì thiếu hàng | D-17.5 |
| Q-40 | Khi đóng kho, đơn **đã bàn giao / xuất kho** trong ngày → **Hoàn tất** | Giao thất bại sau đó xử lý bằng phiếu hàng trả về (US-133 AC 5) hoặc hàng bán trả lại (US-124), không mở lại đơn. "Hoàn tất" ánh xạ vào trạng thái đơn nào (mới hay `CLOSED`) do thiết kế quyết định | D-17.6 |
| Q-41 | Đơn đã xếp cho hôm nay mà chưa đi lúc đóng kho → **tự dời sang chuyến đầu ngày hôm sau, đánh dấu "Trễ"**, không bắt ghi lý do | — | D-17.7 |
| Q-42 | Đóng kho **không chặn giao dịch**, chỉ chốt trạng thái và số liệu ngày; giao dịch sau khi đóng tính cho ngày hôm sau. **Quản lý kho** đóng và mở lại; quên đóng thì **hệ thống tự đóng lúc nửa đêm** và báo cáo | Không cần cơ chế khóa giống kiểm kê | D-17.8 |
| Q-43 | Màn hình theo dõi cần: **đủ bộ trạng thái tiến độ** (chờ hàng, chờ soạn, đang soạn, đã đóng gói, đã bàn giao, đang giao, đã giao, giao thất bại, hoàn tất); **ô đếm theo ngày × chuyến × loại**, cảnh báo trễ và thiếu hàng; **xuất Excel**. Không cần tự làm mới | — | D-17.9 |
| Q-44 | Áp dụng **mọi kho bán hàng**, làm trong **R1** | E17 vào phạm vi R1 trước go-live | D-17.10 |

**Câu hỏi bổ sung đã trả lời (2026-11-15):** giờ chuyến **09:00 / 17:00**, chốt FLASH **15:00** (Q-45); WHM kiêm điều phối (Q-47); mặc định xếp chuyến cuối ngày (Q-48); 500–2.000 lần giao/ngày/kho (Q-49). **Còn chờ:** giá vốn MTO giao thẳng do kiến trúc sư quyết (Q-46) — US-175 Blocked.

**Đã thực hiện (2026-11-15):** Functional Decomposition v0.5 thêm C17; story [E17 — US-170…US-177](../../user-stories/mes-api-warehouse/E17-dieu-phoi-giao-hang.md). Câu hỏi bổ sung Q-45…Q-49 đã trả lời; chỉ còn Q-46 chờ kiến trúc sư.

---

## 1. Tóm tắt điều hành

`mes-api-warehouse` là microservice kho của một hệ thống MES cho nhà máy sản xuất (dược phẩm, thép, điện tử, đóng tàu… — có các bản build riêng cho HDVN, STADA, Yoko Steel, PTSC, Demo JP). Lõi nghiệp vụ là **quản lý tồn kho theo từng kiện có serial (lot/parcel level)**, gắn chặt với **kiểm soát chất lượng (IQC/PQC/FQC)** và **sản xuất (Lệnh sản xuất, tiêu hao NVL, nhập thành phẩm)**.

Các khối nghiệp vụ chính:

1. **Mua hàng** — Yêu cầu mua → Đơn mua hàng (PO) có phê duyệt.
2. **Nhập kho** — Phiếu nhập → In tem QR → Quét nhận vào vị trí → Chờ IQC.
3. **Điều chuyển** — Yêu cầu chuyển kho (7 loại) → Soạn hàng → Nhận hàng, có ghi nhận thất lạc và tái kiểm IQC.
4. **Xuất kho** — Phiếu xuất → Giữ chỗ → Thực xuất nhiều lần; xuất tự động khi sản xuất tiêu hao.
5. **Xử lý lô** — Tách lô, gộp kiện, hủy lô, sinh lô mẫu.
6. **Kiểm kê** — Lệnh kiểm kê → Chụp tồn → Quét đếm → Duyệt → Điều chỉnh; khóa kho khi đang kiểm.
7. **Tồn kho & báo cáo** — On-hand, Nhập–Xuất–Tồn tháng, lịch sử giao dịch, truy xuất nguồn gốc, biểu đồ Min/Max.
8. **Tồn tại dây chuyền (Kanban/Roke)** — Quét PDA vào/ra công đoạn, kệ chờ, hàng dự trữ, hàng lẻ.
9. **Giao hàng** — Delivery Order theo dõi trạng thái vận chuyển.
10. **Cảnh báo** — Lô sắp/đã hết hạn, thông báo/email theo sự kiện, chốt sổ tháng.

**Khuyến nghị cho sản phẩm mới:** giữ nguyên mô hình *Lô gốc → Kiện (serial)*, sổ cái giao dịch bất biến, máy trạng thái chứng từ và cơ chế khóa kho khi kiểm kê — đây là phần giá trị nhất. Tách phần dính sản xuất (Kanban/Roke, đóng gói, tiêu hao NVL) và chất lượng thành **module tích hợp tùy chọn**, để WMS đứng độc lập được.

---

## 2. Định vị sản phẩm

### 2.1 Vấn đề (theo bằng chứng trong hệ thống hiện tại)

| Vấn đề | Ai bị ảnh hưởng | Tác động | Hệ thống giải quyết bằng |
|---|---|---|---|
| Không biết chính xác kiện hàng nào đang ở đâu, còn bao nhiêu | Thủ kho, kế hoạch | Soạn sai, thiếu NVL cho sản xuất | Tồn theo serial kiện + vị trí, đồng bộ sau mỗi giao dịch |
| Hàng chưa qua kiểm tra chất lượng bị đưa vào dùng | QA/QC, sản xuất | Rủi ro chất lượng, thu hồi | Trạng thái lô chi phối khả dụng (IQC/PQC/FQC) |
| Hàng hết hạn nằm trong kho | Thủ kho, QA | Hủy hàng, vi phạm GMP | Hạn dùng ở lô gốc, quét hằng ngày + gợi ý FEFO |
| Chênh lệch sổ sách – thực tế | Kế toán, quản lý kho | Sai lệch giá vốn, thất thoát | Kiểm kê có chụp tồn, duyệt chênh lệch, khóa kho |
| Không truy được nguồn gốc lô | QA, khách hàng | Không đáp ứng audit/thu hồi | Lịch sử giao dịch đầy đủ + quan hệ kiện cha–con + báo cáo traceability |
| Cấp NVL cho sản xuất thủ công, chậm | Sản xuất, kho | Dừng chuyền | Tự tạo yêu cầu cấp NVL từ Lệnh sản xuất, soạn–nhận bằng quét |

### 2.2 Tuyên bố định vị (đề xuất cho sản phẩm mới)

> **Dành cho** nhà máy sản xuất vừa và lớn có yêu cầu truy xuất lô (dược, thực phẩm, điện tử, cơ khí),
> **cần** kiểm soát tồn kho tới từng kiện, gắn với chất lượng và sản xuất,
> **sản phẩm** là một WMS theo lô/serial, vận hành bằng quét mã trên PDA,
> **mang lại** tồn kho chính xác theo thời gian thực, chặn dùng hàng chưa đạt hoặc hết hạn, truy xuất nguồn gốc đầy đủ.
> **Khác với** WMS thương mại thuần logistics (tập trung pallet/đơn hàng), sản phẩm này **tích hợp sẵn trạng thái QC và luồng cấp phát cho Lệnh sản xuất**.

### 2.3 Mục tiêu kinh doanh & chỉ số (đề xuất — *Inferred*, cần xác nhận)

| Mục tiêu | Chỉ số đo |
|---|---|
| Tồn kho chính xác | Độ chính xác tồn sau kiểm kê ≥ 99,5% |
| Không dùng hàng chưa đạt / hết hạn | 0 kiện xuất ra ở trạng thái không khả dụng |
| Cấp NVL đúng hạn | % yêu cầu cấp NVL hoàn tất trước giờ chạy lệnh |
| Truy xuất nhanh | Truy ngược một lô thành phẩm về lô NVL < 1 phút |
| Giảm hàng hết hạn | Giá trị hàng hủy do hết hạn giảm X%/năm |

---

## 3. Stakeholder & người dùng

### 3.1 Vai trò người dùng (*Inferred* từ luồng nghiệp vụ — service không tự phân quyền, có thể do gateway/orchestration xử lý)

| Vai trò | Trách nhiệm chính | Thiết bị | Chức năng dùng nhiều |
|---|---|---|---|
| Nhân viên phòng ban | Lập yêu cầu mua | Web | Purchase Request |
| Mua hàng | Lập/gửi PO, import CSV | Web | Purchase Order |
| Người duyệt (trưởng bộ phận) | Duyệt/từ chối yêu cầu mua, PO, kết quả kiểm kê, Re-IQC | Web | Approval |
| Thủ kho | Lập phiếu nhập, in tem, quét nhận, soạn, nhận, xuất, tách/gộp | PDA + Web | Goods Receipt, Picking, Receiving, Goods Issue |
| Nhân viên kiểm kê | Quét đếm tại vị trí | PDA | Stocktaking Result |
| Quản lý kho | Lập lệnh kiểm kê, theo dõi tồn, Min/Max, báo cáo | Web | Stocktaking Order, On-hand, Reports |
| QA/QC | Cập nhật trạng thái kiểm tra lô, lấy mẫu | Web (phân hệ Quality) | Lot status, Sampling |
| Công nhân/tổ trưởng chuyền | Quét vào/ra công đoạn, kệ Roke, e-Kanban | PDA | Lot Execution |
| Kế hoạch sản xuất | Phát hành Lệnh sản xuất (sinh nhu cầu NVL) | Hệ thống Production | — |
| Kế toán | Nhận dữ liệu nhập kho, điều chỉnh kiểm kê | Hệ thống kế toán | Accounting Integration |

### 3.2 Môi trường sử dụng

- Nhà máy nhiều **Xưởng → Kho → Vị trí (locator)**; khu vực sản xuất định danh bằng **Shop code**.
- Thao tác hiện trường bằng **PDA quét QR** (QR kiện, QR vị trí, QR Kanban, OCR số lô).
- Hệ thống đa khách hàng triển khai riêng (mỗi khách một bản build), hỗ trợ **PostgreSQL hoặc MS SQL Server**.

---

## 4. Tổng quan sản phẩm

### 4.1 Sơ đồ ngữ cảnh

```mermaid
flowchart LR
    subgraph WMS[Warehouse Service]
      PUR[Mua hàng]
      GR[Nhập kho]
      TR[Điều chuyển / Soạn / Nhận]
      GI[Xuất kho]
      LOT[Xử lý lô]
      ST[Kiểm kê]
      INV[Tồn kho & Báo cáo]
      LINE[Tồn tại dây chuyền]
      DO[Giao hàng]
    end
    MD[(Danh mục / Orchestration<br/>Item, UoM, Vendor, Workshop,<br/>Locator, Line, Department,<br/>sinh mã chứng từ)] -->|Feign| WMS
    PROD[Sản xuất<br/>Production Order, Production Lot,<br/>Plan, BOM, Routing] <-->|Kafka + Feign| WMS
    QUAL[Chất lượng<br/>Sampling, IQC/PQC/FQC] <-->|Kafka + Feign| WMS
    WMS -->|Kafka| NOTI[Thông báo / Email]
    EXT[Hệ thống giao vận] -->|Kafka xác nhận nhận hàng| DO
    WMS -->|API| ACC[Kế toán / CRM]
    INV -->|FTP / SMB| FILE[File server]
```

### 4.2 Mô hình dữ liệu cốt lõi (*Confirmed*)

```mermaid
erDiagram
    WORKSHOP ||--o{ WAREHOUSE : has
    WAREHOUSE ||--o{ LOCATOR : has
    ITEM ||--o{ ORIGINAL_LOT : "lô NSX/NCC"
    ORIGINAL_LOT ||--o{ LOT : "chia thành kiện (serial)"
    LOT }o--|| LOCATOR : "đang ở"
    LOT ||--o| ON_HAND_BALANCE : "tồn"
    LOT ||--o{ TRANSACTION_HISTORY : "mọi biến động"
    LOT ||--o{ LOT : "cha-con (tách/gộp)"
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT : "nguồn nhập"
    GOODS_RECEIPT ||--o{ LOT : "tạo"
    GOODS_TRANSFER_REQUEST ||--o{ PICKING_ITEM : "soạn theo"
    PICKING_ITEM ||--o{ PICKING_ITEM_DETAIL : "kiện đã soạn"
    GOODS_ISSUE ||--o{ GOODS_ISSUE_EXECUTION : "thực xuất"
    STOCKTAKING_ORDER ||--o{ STOCKTAKING_RESULT : "kết quả theo kiện"
```

**Khái niệm then chốt:**

| Khái niệm | Ý nghĩa |
|---|---|
| **Lô gốc** (Original Lot) | Lô của NSX/NCC: số lô, ngày SX, **hạn dùng**, ngày tái kiểm, NSX, nước SX, số đăng ký, quy cách. |
| **Kiện** (Lot) | Đơn vị vật lý nhỏ nhất, có **serial** + tem QR. Mọi giao dịch thực hiện trên kiện. |
| Số lượng của kiện | `quantity` (ban đầu), `remainQuantity` (tồn), `reserveQuantity` (giữ chỗ), `pickingQuantity` (đang chuyển). **Khả dụng = remain − reserve.** |
| **Loại kho** | NVL, BTP, TP, Sản xuất, Tạm, Hàng trả, Phế liệu, Vật tư kỹ thuật, Thất lạc, (PTSC: Công ty/Tàu/Phòng ban). |
| **Chiến lược xuất** | Theo item: **FIFO** (ngày nhập), **FEFO** (hạn dùng), **LIFO** — dùng để sắp xếp gợi ý kiện khi soạn/xuất. |

---

## 5. Danh mục tính năng (Feature Catalogue)

Ưu tiên đề xuất cho sản phẩm mới: **M** = Must (MVP), **S** = Should, **C** = Could, **W** = Won't (giai đoạn đầu).

| ID | Nhóm | Tính năng | Lợi ích người dùng | Ưu tiên | Độ tin cậy | Bằng chứng |
|---|---|---|---|---|---|---|
| F-01 | Danh mục | Cấu trúc Xưởng → Kho → Vị trí, loại kho, Shop code | Biết hàng ở đâu | M | Confirmed | `WarehouseTypeEnum`, `ShopController`, `LocatorClient` |
| F-02 | Danh mục | Item, ĐVT, NCC, chiến lược xuất, cờ yêu cầu IQC, cho phép xuất dư, tồn an toàn, Min/Max | Cấu hình hành vi theo mặt hàng | M | Confirmed (lấy từ service danh mục) | `ItemClient`, `RemovalStrategyEnum` |
| F-03 | Mua hàng | Yêu cầu mua có phê duyệt | Kiểm soát chi tiêu | S | Confirmed | `PurchaseOrderRequestServiceImpl` |
| F-04 | Mua hàng | Đơn mua hàng (STANDARD / từ yêu cầu), import CSV, theo dõi số còn phải nhận | Nhập đúng số đã đặt | M | Confirmed | `PurchaseOrderServiceImpl`, `PurchaseOrderDetailCSVImpl` |
| F-05 | Nhập kho | Phiếu nhập: khai lô gốc, chia kiện, kiểm trùng serial/số lô | Dữ liệu lô sạch từ đầu | M | Confirmed | `GoodsReceiptServiceImpl` |
| F-06 | Nhập kho | In tem QR kiện | Định danh vật lý | M | Confirmed | `LABELLING`, `/raw-material-lot-label` |
| F-07 | Nhập kho | Quét nhận vào vị trí, tạo tồn, chuyển IQC_PENDING/EXEMPTED | Tồn chính xác ngay khi nhận | M | Confirmed | `/lot/confirm-receive` |
| F-08 | Nhập kho | Hủy kiện khi đang in tem (hoàn số PO) | Sửa sai nhập | M | Confirmed | `/lot/cancel-lot` |
| F-09 | Điều chuyển | Yêu cầu chuyển kho 7 loại, phát hành, theo dõi số còn phải cấp | Chuẩn hóa mọi di chuyển | M (STOCK_TRANSFER) / S (loại SX) | Confirmed | `GoodsTransferRequestServiceImpl` |
| F-10 | Điều chuyển | Soạn hàng theo yêu cầu hoặc tự do, gợi ý kiện theo FIFO/FEFO | Soạn nhanh, đúng lô | M | Confirmed | `PickingItemServiceImpl`, `LotRepository` |
| F-11 | Điều chuyển | Nhận hàng, ghi nhận thất lạc khi nhận thiếu | Phát hiện thất thoát | M | Confirmed | `PickingItemDetailServiceImpl`, `LOST_PACKAGES` |
| F-12 | Điều chuyển | Tái kiểm IQC khi chuyển sang xưởng khác | Bảo đảm chất lượng liên xưởng | C | Confirmed | `RE_IQC_REQUIRED_*` |
| F-13 | Điều chuyển | Phiếu điều chuyển đơn giản (không qua yêu cầu) | Di chuyển nhanh nội bộ | S | Confirmed | `GoodsTransferServiceImpl` |
| F-14 | Xuất kho | Phiếu xuất 9 loại, giữ chỗ khi phát hành | Không xuất trùng hàng | M | Confirmed | `GoodsIssueServiceImpl` |
| F-15 | Xuất kho | Thực xuất bằng quét, xuất nhiều lần | Linh hoạt hiện trường | M | Confirmed | `GoodsIssueExecutionServiceImpl` |
| F-16 | Xuất kho | Xuất tự động khi SX tiêu hao NVL / QC tiêu hao mẫu | Không phải nhập tay | C (tích hợp SX/QC) | Confirmed | Kafka `goods-issue.raw-material-lot.create` |
| F-17 | Xử lý lô | Tách lô (serial con `_001…`) | Chia kiện theo nhu cầu | M | Confirmed | `/lot/create-separate-lot` |
| F-18 | Xử lý lô | Gộp kiện | Gom hàng lẻ | S | Confirmed | `/lot/create-merge-of-parcels` |
| F-19 | Kiểm kê | Lệnh kiểm kê theo vị trí, chụp tồn, quét đếm, duyệt, điều chỉnh | Tồn chính xác, có kiểm soát | M | Confirmed | `StocktakingOrderServiceImpl`, `StocktakingResultServiceImpl` |
| F-20 | Kiểm kê | Khóa kho khi đang kiểm kê | Không sai số trong lúc kiểm | M | Confirmed | Kiểm tra trong GR/Picking/Separation |
| F-21 | Tồn kho | Tra cứu on-hand, khả dụng, dưới/trên tồn an toàn, xuất Excel | Nắm tồn tức thì | M | Confirmed | `OnHandBalanceServiceImpl` |
| F-22 | Báo cáo | Nhập–Xuất–Tồn theo tháng/khoảng ngày | Đối soát kế toán | M | Confirmed | `InOutHistoryServiceImpl` + job tháng |
| F-23 | Báo cáo | Lịch sử giao dịch theo kiện/item/kho/loại | Kiểm toán | M | Confirmed | `TransactionHistory` |
| F-24 | Báo cáo | Truy xuất nguồn gốc lô qua công đoạn, xuất FTP/SMB | Audit / thu hồi | S | Confirmed | `TraceabilityReportServiceImpl` |
| F-25 | Báo cáo | Biểu đồ tồn so với Min/Max theo chuyền–item, ghi chú | Cảnh báo thiếu/thừa | C | Confirmed | `InventoryChartServiceImpl` |
| F-26 | Cảnh báo | Quét lô sắp/đã hết hạn hằng ngày, gửi thông báo + email | Giảm hàng hết hạn | M | Confirmed | `LotExpirationScannerExecutor` |
| F-27 | Cảnh báo | Thông báo theo sự kiện nghiệp vụ | Phối hợp nhanh | S | Confirmed | `NotificationServiceImpl` |
| F-28 | Dây chuyền | Quét PDA vào/ra công đoạn, kệ Roke, e-Kanban, hàng dự trữ, hàng lẻ | Tồn WIP tại chuyền | W (module mở rộng) | Confirmed | `LotExecutionServiceImpl` + 17 handler |
| F-29 | Giao hàng | Delivery Order theo dõi trạng thái vận chuyển | Theo dõi giao hàng | C | Confirmed (logic mỏng) | `DeliveryOrderServiceImpl` |
| F-30 | Tích hợp | Cung cấp dữ liệu nhập kho / CRM / điều chỉnh kiểm kê cho kế toán | Không nhập liệu hai lần | S | Confirmed | `AccountingIntegrationServiceImpl` |
| F-31 | Chất lượng | Nhận kết quả QC cập nhật trạng thái lô, gán số AR, lấy mẫu | QC chi phối khả dụng | S (tối thiểu: trạng thái QC thủ công) | Confirmed | Kafka `lot.result`, `quality-assignment-arno` |
| F-32 | Sản xuất | Lô cho đóng gói, đồng bộ lô sản xuất sang kho | Liên thông SX–kho | W | Confirmed | `/available-for-packaging`, Kafka `production.lot.*` |

**Module chỉ có CRUD, không có logic nghiệp vụ (*Inferred: legacy/không dùng*):** `ChangeLocation`, `PurchaseReceipt*`, `ReceivingOrder`, `GoodsTransaction*`, `RequestedItem`, `AutoItem`, `InventoryTransaction`, `HistoricalApproval*`, `StockTaking` cũ. → **Không đưa vào phạm vi sản phẩm mới**; trừ ý tưởng *Đổi vị trí kiện* (ChangeLocation) và *Lịch sử phê duyệt* (HistoricalApproval) nên được thiết kế lại đúng nghĩa (xem §9).

---

## 6. Luồng nghiệp vụ chi tiết

### 6.1 Luồng tổng thể

```mermaid
flowchart LR
    PR[Yêu cầu mua] --> PO[Đơn mua hàng]
    PO --> GR[Phiếu nhập]
    GR -->|In tem, quét nhận| STOCK[(Tồn kho<br/>theo kiện)]
    STOCK -.IQC.-> QC{Chất lượng}
    QC -.đạt.-> STOCK
    WO[Lệnh sản xuất] -->|Kafka| GTR[Yêu cầu chuyển kho]
    GTR --> PICK[Soạn hàng]
    STOCK --> PICK
    PICK --> RECV[Nhận hàng]
    RECV --> STOCK
    STOCK --> GI[Phiếu xuất] --> GIE[Thực xuất]
    STOCK --> ST[Kiểm kê] -->|duyệt| ADJ[Điều chỉnh] --> STOCK
    STOCK --> SEP[Tách / Gộp / Hủy] --> STOCK
```

### 6.2 Mua hàng

**Yêu cầu mua:** `NEW → SUBMITTED → APPROVED → IN_PROGRESS (đã tạo PO) → COMPLETED → CLOSED`; nhánh `REJECTED → NEW`, `CANCELLED`.
- Chỉ sửa khi `NEW`/`REJECTED`. Hủy yêu cầu `APPROVED` chỉ khi mọi PO liên quan đã hủy.
- Hệ thống tổng hợp NCC/item từ các yêu cầu đã duyệt để lập PO. Mỗi lần đổi trạng thái gửi thông báo/email.

**Đơn mua hàng:** `NEW → SUBMITTED → APPROVED → IN_PROGRESS → COMPLETED` (+ `REJECTED`, `CANCELLED`).
- `APPROVED → IN_PROGRESS` khi phiếu nhập đầu tiên chuyển sang In tem.
- Mỗi dòng có `remainingQuantity`; tổng nhập theo item **không vượt** số còn lại. Hết số còn lại → PO tự `COMPLETED`.
- Hủy kiện đã nhập → hoàn số còn lại, PO `COMPLETED → IN_PROGRESS`.

### 6.3 Nhập kho

```mermaid
sequenceDiagram
    actor TK as Thủ kho
    participant GR as Phiếu nhập
    participant LOT as Kiện
    participant INV as Tồn kho
    TK->>GR: Tạo phiếu (INPUTTING), khai lô gốc + kiện
    GR->>GR: Kiểm SL>0, serial/số lô không trùng, ≤ số còn lại PO
    TK->>GR: Chuyển In tem (LABELLING)
    GR->>GR: Chặn nếu kho nhận đang kiểm kê
    GR->>LOT: Kiện → LABELLING; PO APPROVED → IN_PROGRESS
    TK->>LOT: Chọn vị trí, quét serial từng kiện
    LOT->>LOT: Gán vị trí; → IQC_PENDING (nếu item cần IQC) hoặc IQC_EXEMPTED
    LOT->>INV: Tạo tồn + ghi GOODS_RECEIPT
    GR->>GR: Hết kiện LABELLING → FINISHED, gửi thông báo
```

Trạng thái phiếu ↔ kiện: `INPUTTING/DRAFT`, `LABELLING/LABELLING`, `FINISHED/IQC_*`, `VOID/VOID`.
Nguồn nhập: PO, Lệnh sản xuất, khác (Material request, Sales order, Miscellaneous).

### 6.4 Yêu cầu chuyển kho → Soạn → Nhận

| Loại yêu cầu | Mục đích | Nơi đi → nơi đến bắt buộc |
|---|---|---|
| `STOCK_TRANSFER` | Chuyển kho nội bộ | Kho → Kho |
| `WORK_ORDER` | Cấp NVL cho Lệnh SX (tự sinh qua Kafka) | Xưởng/Kho → Xưởng/Shop/Kho |
| `REQUEST_MORE_MATERIAL` | Xin cấp bổ sung | như trên |
| `RECEIPT_FROM_PRODUCTION_ORDER` | Nhập TP/BTP sau SX | Xưởng/Shop/Kho → Xưởng/Kho |
| `RETURN_MATERIAL` | Trả NVL thừa | như trên |
| `SAMPLING_ORDER` / `INSPECTION_ORDER` | Chuyển mẫu QC (tự sinh từ QC) | — |
| `MAINTENANCE_ORDER` | Vật tư bảo trì | — |

**Trạng thái:** Yêu cầu `NEW → RELEASED → IN_PROGRESS → COMPLETED` (+`CANCELLED`); Phiếu soạn `NEW → PICKED → COMPLETED` (+`CANCELLED`); Chi tiết soạn `DRAFT → PICKED → RECEIVED | REPORTED | CANCELLED`.

```mermaid
sequenceDiagram
    actor K as Kho đi
    actor N as Bên nhận
    participant R as Yêu cầu chuyển
    participant P as Phiếu soạn
    participant L as Kiện / Tồn
    K->>R: Phát hành (đủ SL, đủ nơi đi/đến)
    K->>P: Quét kiện (gợi ý FIFO/FEFO), tạo phiếu NEW
    K->>P: Xác nhận soạn (PICKED)
    P->>R: Trừ SL còn phải cấp (chặn vượt, trừ khi item cho xuất dư)
    P->>L: remain −= x, picking += x; ghi *_PICKING
    R->>R: RELEASED → IN_PROGRESS
    N->>P: Quét nhận, chọn vị trí
    P->>L: Chuyển kiện sang nơi đến, cộng tồn; ghi *_RECEIVING
    alt Nhận thiếu
      P->>L: Ghi LOST_PACKAGES, chi tiết REPORTED, cảnh báo
    end
    alt STOCK_TRANSFER sang xưởng khác & item cần IQC
      P->>P: RE_IQC_REQUIRED_PENDING → duyệt (kiện về IQC_PENDING) / từ chối
    end
    alt WORK_ORDER
      P->>L: Gắn mã Lệnh SX, gửi danh sách kiện sang Production
    end
    P->>P: Nhận hết → COMPLETED; R → COMPLETED khi hết phiếu PICKED
```

- Hủy phiếu soạn chỉ khi chưa nhận kiện nào → hoàn SL, ghi `*_REVERT`.
- Lệnh SX bị hủy/dừng → yêu cầu `NEW/RELEASED` bị hủy; `IN_PROGRESS` thì hủy cưỡng bức phiếu soạn chưa nhận và hoàn trả.

### 6.5 Xuất kho

`NEW → RELEASED (giữ chỗ) → IN_PROGRESS (xuất một phần) → COMPLETED`; `CANCELLED` trả giữ chỗ.

Loại: `GENERIC`, `RETURN_TO_SUPPLIER`, `MANUFACTURING_CONSUMPTION`, `SAMPLING`, `DEDUCT_CANCELLED`, `ISSUE_TO_CRM`, `RECEIVING_FROM_CRM`, `RELEASE_LOT`, `CANCEL_LOT`.

- Lập: item không trùng, tổng ≤ tồn khả dụng kho; kiện chỉ định phải thuộc kho và đủ khả dụng.
- Phát hành: kiểm lại tồn, `reserveQuantity +=` cho kiện chỉ định.
- Thực xuất: quét kiện + SL, không vượt số còn phải xuất / khả dụng; trừ remain (và reserve), ghi `GOODS_ISSUE`.
- Tự động: SX báo tiêu hao (Kafka) → trừ kiện, ghi `MATERIAL_CONSUMPTION`; phiếu QC hoàn tất → phiếu xuất `SAMPLING_CONSUMPTION`.

### 6.6 Xử lý lô

| Thao tác | Điều kiện | Kết quả |
|---|---|---|
| **Tách lô** | reserve = 0; kho không đang kiểm kê; BTP/TP không gắn Lệnh SX/đóng gói; tổng kiện con = remain kiện cha | Kiện con serial `gốc_001…`, kế thừa thuộc tính; kiện cha `DISPOSED`; ghi `LOT_SEPARATION` |
| **Gộp kiện** | ≥ 2 kiện, chọn kiện chính | Kiện bị gộp `DISPOSED`; ghi `MERGING_OF_PARCELS` |
| **Hủy kiện** | Phiếu nhập đang In tem; kiện chưa dùng, không trong lệnh lấy mẫu, chưa chuyển kho | Kiện `CANCELLED`, xóa tồn, ghi `CANCEL_LOT` |
| **Sinh lô mẫu** | Theo lệnh lấy mẫu QC | Ghi `SAMPLING_GENERATION`; gán/xóa mã lệnh lấy mẫu trên kiện |

### 6.7 Kiểm kê

```mermaid
stateDiagram-v2
    direction LR
    state "Lệnh kiểm kê" as O {
      [*] --> NEW
      NEW --> RELEASED: có ngày dự kiến,<br/>vị trí không trùng lịch
      RELEASED --> IN_PROGRESS: không còn giao dịch dở dang<br/>→ chụp tồn hệ thống
      IN_PROGRESS --> COMPLETED: không còn kết quả SUBMITTED
      NEW --> CANCELLED
      RELEASED --> CANCELLED
      IN_PROGRESS --> CANCELLED
    }
```

Kết quả theo kiện: `N/A → DRAFT (quét) ↔ N/A (bỏ quét) → SUBMITTED → COMPLETED (duyệt) | CANCELLED (từ chối, bắt buộc ghi chú)`.

- Mỗi kiện chỉ một người kiểm; chỉ người quét được bỏ quét/lưu. Phải kiểm hết kiện của một lô gốc tại vị trí trước khi lưu.
- Duyệt: lô gốc chênh → phiếu điều chỉnh (số cũ/mới/người/thời điểm); kiện chênh → cập nhật remain + tồn, ghi `INVENTORY_ADJUSTMENT_INCREASE/DECREASE`.
- **Khóa kho** khi `IN_PROGRESS`: chặn In tem phiếu nhập, tách lô, soạn, nhận.
- "Giao dịch dở dang" = phiếu nhập đang In tem, phiếu soạn `NEW/PICKED`, lệnh lấy mẫu đang chạy.

### 6.8 Tồn tại dây chuyền (Kanban / Roke) — module mở rộng

Hành động quét: `PRODUCTION_IN/OUT`, `ROKE_IN/OUT`, `RE_ROKE_OUT`, `E_KANBAN`, `RESERVED_IN/OUT_{SFG, FG, RETAIL, COMPONENT}`, `RETAIL_IN/OUT`.
- Mã hàng Kanban khớp mã hàng vị trí; SL khớp lot size chuẩn của chuyền–item.
- Chu trình bắt buộc (đã `PRODUCTION_OUT`/`ROKE_IN` mới được `ROKE_OUT`); xuất lẻ ≤ đã nhập.
- Quét sai → khóa thiết bị, yêu cầu ghi lý do. Quản lý hàng lỗi, điều chỉnh SL thủ công kèm ghi chú.
- Hàng dự trữ: kế hoạch, người phụ trách, thời gian dự kiến/thực tế, lịch sử, hủy số lô dự trữ.

### 6.9 Giao hàng

`CREATED → PREPARING → IN_TRANSIT → ORDER_DELIVERED → SUCCESSFUL_DELIVERY | RETURNED`; trạng thái có thể cập nhật từ hệ thống ngoài qua Kafka.

### 6.10 Tác vụ định kỳ

| Tác vụ | Lịch | Nội dung |
|---|---|---|
| Quét hạn dùng lô | Hằng ngày, giờ cấu hình | Thông báo + email lô sắp hết hạn (N ngày) và đã hết hạn; có chu kỳ nhắc để tránh gửi trùng |
| Chốt Nhập–Xuất–Tồn | 23:59:59 ngày 1 hằng tháng | Tồn đầu kỳ tháng mới = tồn cuối kỳ tháng trước |

---

## 7. Quy tắc nghiệp vụ xuyên suốt (*Confirmed*)

| ID | Quy tắc |
|---|---|
| BR-01 | Mọi giao dịch ở mức **kiện (serial)**; tồn = Σ `remainQuantity` các kiện còn hàng. |
| BR-02 | **Không cho tồn âm**; mọi thao tác xuất/soạn/tách kiểm tra khả dụng = remain − reserve. |
| BR-03 | Chứng từ chỉ đi theo các bước chuyển trạng thái đã định nghĩa; bước không hợp lệ bị từ chối. |
| BR-04 | Kho đang kiểm kê không được nhập/soạn/nhận/tách lô. |
| BR-05 | Serial kiện, số lô gốc, mã chứng từ là **duy nhất**; mã chứng từ hệ thống tự sinh. Một số lô gốc chỉ thuộc một item. |
| BR-06 | Mọi thay đổi số lượng ghi **Transaction History** (loại giao dịch + hành động + nhập/xuất); tách/gộp giữ liên kết cha–con. |
| BR-07 | **Trạng thái QC quyết định khả dụng**: chỉ kiện đạt/miễn kiểm, không bị gắn lệnh lấy mẫu/Lệnh SX mới được gợi ý soạn/xuất. |
| BR-08 | Gợi ý kiện theo chiến lược xuất của item: FIFO (ngày nhập), FEFO (hạn dùng), LIFO. |
| BR-09 | Không soạn vượt số còn phải cấp, trừ khi item cho phép xuất dư (không áp dụng cho cấp bổ sung). |
| BR-10 | Nhận thiếu so với số đã soạn → ghi hàng thất lạc và cảnh báo. |

### Phụ lục trạng thái kiện (rút gọn)

| Nhóm | Trạng thái |
|---|---|
| Nhập | `DRAFT`, `LABELLING`, `VOID`, `CANCELLED` |
| Chất lượng | `IQC_PENDING/IN_PROGRESS/COMPLETED/EXEMPTED`, `IQC_POOLED_*`, `IQC_INDIVIDUAL_*`, `SAMPLING_*_PENDING`, `PQC_*`, `FQC_*` |
| Lưu kho | `READY`, `TRANSFERRING`, `IN_PRODUCTION`, `MANUFACTURING`, `STOPPED` |
| Kết thúc | `SEPARATED`, `DISPOSED`, `STOCK_OUT` |
| Điều chuyển (song song) | `READY → SCANNED → PICKED` |

### Danh mục giao dịch

| Loại | Hành động tiêu biểu |
|---|---|
| `GOODS_RECEIPT` (NK) | `PURCHASE_ORDER`, `PRODUCTION_ORDER`, `INVENTORY_ADJUSTMENT_INCREASE` |
| `GOODS_ISSUE` (XK) | `GENERIC`, `MATERIAL_CONSUMPTION`, `SAMPLING_CONSUMPTION`, `STOP_PRODUCTION_ORDER`, `CANCEL_LOT`, `LOST_PACKAGES`, `INVENTORY_ADJUSTMENT_DECREASE` |
| `GOODS_TRANSFER` (CK) | `<loại yêu cầu>_PICKING / _RECEIVING / _REVERT` |
| Xử lý lô | `LOT_SEPARATION`, `MERGING_OF_PARCELS`, `SAMPLING_GENERATION` |

---

## 8. Tích hợp ngoài (hiện trạng)

| Hệ thống | Hướng | Cơ chế | Nội dung |
|---|---|---|---|
| Danh mục/Orchestration | Vào | Feign | Item, UoM, Vendor, Workshop, Locator, Line, Operation, Department, Device, cấu hình site/đối tượng, quy tắc phân loại, **sinh mã tự tăng** |
| Production | Vào | Kafka | Nhu cầu NVL → tạo yêu cầu `WORK_ORDER`; tiêu hao NVL → xuất tự động; migrate/sync lô sản xuất sang kho |
| Production | Vào/Ra | Feign | Production Order, Production Lot, Plan, BOM, Routing, Releasing Order |
| Quality | Vào | Kafka | Cập nhật trạng thái/kết quả lô, gán số AR, lệnh lấy mẫu → tạo yêu cầu chuyển mẫu |
| Notification | Ra | Kafka | Thông báo in-app + email theo mã cảnh báo |
| Giao vận | Vào | Kafka | Xác nhận nhận hàng cho Delivery Order |
| Kế toán / CRM | Ra | REST (pull) | Phiếu nhập, kiện nhận từ CRM, điều chỉnh kiểm kê |
| File server | Ra | FTP / SMB | Xuất báo cáo truy xuất |

---

## 9. Phạm vi đề xuất cho sản phẩm WMS mới (v0.1 — đã được thay bằng §0.6)

### 9.1 MVP (Release 1) — WMS độc lập

1. Danh mục nội bộ: Xưởng/Kho/Vị trí, Item (ĐVT, chiến lược xuất, cần QC, tồn an toàn), NCC, sinh mã chứng từ. *(Hệ thống hiện tại lấy từ service khác — sản phẩm mới cần tự có.)*
2. Đơn mua hàng (không bắt buộc yêu cầu mua) + import CSV.
3. Nhập kho: lô gốc → kiện, in tem QR, quét nhận vào vị trí.
4. Trạng thái QC thủ công tối giản: `PENDING / PASSED / FAILED / EXEMPTED` chi phối khả dụng.
5. Chuyển kho nội bộ: yêu cầu → soạn (gợi ý FIFO/FEFO) → nhận, ghi thất lạc.
6. Xuất kho: phiếu xuất, giữ chỗ, thực xuất bằng quét.
7. Tách lô.
8. Kiểm kê theo lệnh + khóa kho + duyệt điều chỉnh.
9. Tồn kho on-hand, lịch sử giao dịch, Nhập–Xuất–Tồn, xuất Excel.
10. Cảnh báo hết hạn + thông báo email.
11. Phân quyền theo vai trò + lịch sử phê duyệt (thiết kế mới).

### 9.2 Release 2

Yêu cầu mua có phê duyệt; gộp kiện; phiếu điều chuyển nhanh / đổi vị trí kiện; truy xuất nguồn gốc; tích hợp kế toán; biểu đồ Min/Max; trả hàng NCC.

### 9.3 Release 3 — gói tích hợp sản xuất & chất lượng

Cấp NVL cho Lệnh SX, cấp bổ sung, trả NVL, nhập TP từ SX, tiêu hao tự động; lấy mẫu QC, Re-IQC liên xưởng, gộp/riêng lẻ IQC, số AR; Delivery Order.

### 9.4 Ngoài phạm vi (giai đoạn đầu)

- Tồn tại dây chuyền Kanban/Roke, hàng dự trữ SFG/FG/Component (rất đặc thù một khách hàng).
- Lô cho đóng gói theo kế hoạch, migrate/sync lô sản xuất.
- Loại kho đặc thù PTSC (Công ty/Tàu/Phòng ban), quy tắc riêng kho tiền tố `GONSA`.
- Các module CRUD legacy liệt kê ở §5.
- Tính giá vốn/định giá tồn kho (hệ thống hiện tại không làm — có trường `unitPrice` nhưng không có logic).

---

## 10. Giả định, ràng buộc, rủi ro

| Loại | Nội dung | Hướng xác nhận |
|---|---|---|
| Giả định | Người dùng thao tác hiện trường bằng PDA quét QR | Khảo sát khách hàng mục tiêu |
| Giả định | Phân quyền do gateway/IAM đảm nhận (service không có `@PreAuthorize`) | Xem gateway / `mes-core` |
| Giả định | Đơn vị tính một cấp, không quy đổi ĐVT trong kho | Kiểm tra `UnitClient` và nghiệp vụ thực |
| Ràng buộc | Hệ thống hiện tại: Java 8, Spring Boot 2.5, Spring Cloud (Eureka, Config, Feign), Kafka, Quartz, Flyway, PostgreSQL/MSSQL | Quyết định stack mới |
| Rủi ro | Logic nghiệp vụ tập trung trong các service rất lớn (`LotServiceImpl` ~2.000 dòng, `GoodsTransferRequestServiceImpl` ~1.600 dòng) — có thể còn quy tắc ẩn chưa được liệt kê | Đọc sâu từng service khi viết SRS |
| Rủi ro | Nhiều nhánh tùy biến theo khách hàng (bản build riêng, mã kho đặc thù) | Tách thành cấu hình theo doanh nghiệp và bật/tắt phân hệ, không tạo nhánh code (DC-05) |
| Rủi ro | Phụ thuộc chặt vào service danh mục/sản xuất/chất lượng — tách ra làm WMS độc lập cần thiết kế lại ranh giới | Kiến trúc sư xác nhận |

---

## 11. Câu hỏi mở cần quyết định

> **Đã trả lời (v0.2).** Hệ quả của từng câu trả lời: xem §0.1. Câu hỏi mới phát sinh từ phân hệ Bán hàng & Công nợ: [User Stories README §6](../../user-stories/mes-api-warehouse/README.md) (Q-21…Q-33).

1. Khách hàng mục tiêu của sản phẩm mới là ai — nhà máy có MES sẵn hay doanh nghiệp chưa có hệ thống nào? (Quyết định WMS độc lập hay gói tích hợp.)
- Doanh nghiệp chưa có hệ thống nào
2. Có cần quản lý **pallet / thùng / kiện** nhiều cấp, hay chỉ một cấp kiện như hiện tại?
- Trước hết như hiện tại nhưng có thể mở rộng về sau.
3. Có cần **quy đổi đơn vị tính** (thùng ↔ hộp ↔ viên)?
- Có
4. Có cần **định giá tồn kho** (bình quân, FIFO giá trị) hay để kế toán xử lý?
- Có, hãy chọn cách phù hợp
5. Có cần **đa doanh nghiệp (multi-tenant SaaS)** thay vì mỗi khách một bản build?
- multi tenant
- *v0.3: khách hàng đổi quyết định — **không** multi-tenant; mỗi doanh nghiệp một bản cài đặt riêng (DC-05).*
6. Có cần quản lý **sales order / outbound theo đơn bán** (wave picking, packing, shipping) — hiện tại hệ thống chủ yếu phục vụ nội bộ sản xuất?
- Có hãy thêm vào
7. Quy trình phê duyệt có cần **cấu hình được** (nhiều cấp, theo giá trị) hay cố định một cấp?
- Có thể cấu hình nhiều cấp.
8. Yêu cầu GMP/audit trail (chữ ký điện tử, 21 CFR Part 11) có bắt buộc không? (Khách hàng dược như STADA gợi ý có.)
- không cần

---

## 12. Phụ lục — Truy vết nguồn

| Nguồn | Nội dung khai thác |
|---|---|
| `mes-api-warehouse/README.md` | Mô tả nghiệp vụ có sẵn — đã đối chiếu với code |
| `controller/*` (46 controller) | Danh sách chức năng & endpoint |
| `data/entity/*` | Mô hình dữ liệu |
| `service/impl/*`, `service/lot/*` | Quy tắc nghiệp vụ, chuyển trạng thái |
| `message/KafkaConsumer.java` | 10 luồng tích hợp sự kiện |
| `feign/*` (24 client) | Phụ thuộc dịch vụ ngoài |
| `quartzjob/*` | Tác vụ định kỳ |
| `data/repository/LotRepository.java` | Gợi ý kiện theo FIFO/FEFO/LIFO |
| `mes-core/.../RemovalStrategyEnum.java` | Định nghĩa chiến lược xuất |
| `Dockerfile.*`, `build-*.ps1` | Các khách hàng/môi trường triển khai |
| `pom.xml`, `application-*.yml`, `*.migration` | Stack kỹ thuật, CSDL kép |
