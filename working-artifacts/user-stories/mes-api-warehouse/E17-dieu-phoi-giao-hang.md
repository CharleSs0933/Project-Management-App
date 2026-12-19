# E17 — Điều phối giao hàng *(v0.5)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Nguồn: yêu cầu khách hàng 2026-11-15 và câu trả lời Q-35…Q-44 — [Product Brief §0.9](../../vision-scope/mes-api-warehouse/product-brief.md). Quyết định D-17.1…D-17.10 ở Brief §0.9.7.
> Epic này **bọc quanh E14**: không thay luồng đợt soạn – đóng gói – phiếu giao, mà thêm loại đơn, kế hoạch theo chuyến, bàn giao, chốt ngày và màn theo dõi. Thay đổi kéo theo ở E13/E14 liệt kê ở cuối file.

| Thuộc tính | Giá trị |
|---|---|
| Release | R1 (D-17.10), áp dụng mọi kho bán hàng |
| Story | US-170 … US-179 (10 story) |
| Vai trò chính | WHM (kiêm điều phối — Q-47), WHK, PCK, SAL |
| Trạng thái | US-170…177 Approved — PO duyệt 2026-11-17 (chấp nhận A-170.1, A-170.2; Q-46 = giá đích danh). US-178 Approved — PO duyệt 2026-11-17 (Q-50…Q-53 theo mặc định đề xuất). US-179 Approved — PO duyệt 2026-11-21 (Q-54…Q-57 theo mặc định đề xuất) |

## Khái niệm dùng chung của E17

| Khái niệm | Định nghĩa |
|---|---|
| **Loại hàng của dòng** | `STOCK` — hàng có sẵn, quét và tồn trong kho (luồng E13/E14 hiện có). `MTO` — hàng đặt riêng cho khách, không tồn kho, có hai **cách giao**: `QUA_KHO` (hàng về kho rồi xuất ngay trong ngày, không cất kệ) và `GIAO_THANG` (NCC/xưởng giao thẳng cho khách, không qua kho). Gán **theo dòng** (D-17.2) |
| **FLASH** | Cờ ưu tiên **của cả đơn**: đi trong ngày, chuyến riêng, đơn vị vận chuyển Giao Hàng Nhanh (D-17.2, D-17.3) |
| **Chuyến** | Một lượt hàng rời kho trong ngày. Có ba loại: `ĐẦU_NGÀY`, `CUỐI_NGÀY` (giờ xuất cố định toàn hệ thống — D-17.4) và `FLASH` (đi ngay khi đóng gói xong, mỗi ngày có thể nhiều chuyến FLASH) |
| **Lần giao kế hoạch** | Phần của một đơn đi cùng một chuyến. Một đơn tách thành nhiều lần giao khi có dòng khác loại hoặc khác cách giao (STOCK / MTO qua kho / MTO giao thẳng). Đây là đơn vị mà kế hoạch, bàn giao, đóng kho và màn theo dõi làm việc |
| **Ngày kho** | Ngày làm việc của một kho, kết thúc bằng **đóng kho** (US-176). Giao dịch sau khi đóng tính cho ngày kho kế tiếp (D-17.8) |

**Trạng thái tiến độ của lần giao** (dùng ở US-171, US-176, US-177 — D-17.9):

| Trạng thái | Điều kiện | Áp dụng cho |
|---|---|---|
| Chờ hàng | STOCK: giữ chỗ < SL cần giao. MTO qua kho: hàng chưa nhận về kho. MTO giao thẳng: NCC chưa báo đã giao | Mọi loại |
| Chờ soạn | Đủ hàng (đã giữ đủ / MTO đã về kho), chưa vào đợt soạn | STOCK, MTO qua kho |
| Đang soạn | Đã vào đợt soạn `RELEASED`/`PICKING` | STOCK, MTO qua kho |
| Đã đóng gói | Phiếu giao `READY` | STOCK, MTO qua kho |
| Đã bàn giao | Đã bàn giao cho đơn vị vận chuyển (phiếu giao `SHIPPED`, phương thức *Đơn vị vận chuyển*) | STOCK, MTO qua kho |
| Đang giao | Đã xuất kho bằng xe nhà (phiếu giao `SHIPPED`, phương thức *Tự giao*) | STOCK, MTO qua kho |
| Đã giao | Phiếu giao `DELIVERED`, hoặc NCC xác nhận đã giao (giao thẳng) | Mọi loại |
| Giao thất bại | Phiếu giao `FAILED`/`RETURNED` | STOCK, MTO qua kho |
| Hoàn tất | Đã rời kho (bàn giao/xuất kho) trong một ngày kho **đã đóng** (D-17.6) | Mọi loại |
| Trễ *(cờ)* | Bị dời sang ngày sau lúc đóng kho (D-17.7) | Đi kèm trạng thái khác |
| Thiếu hàng *(cờ)* | Đến ngày kế hoạch mà vẫn Chờ hàng (D-17.5) | Đi kèm trạng thái khác |

**Luồng tổng quát**

```mermaid
flowchart LR
    SO[Đơn bán APPROVED<br/>US-170 loại dòng, FLASH] --> PL[US-171 Kế hoạch 7 ngày<br/>ngày × chuyến]
    PL -->|STOCK| W[E14 đợt soạn theo chuyến]
    PL -->|MTO qua kho| X[US-174 Nhận về kho<br/>gắn đơn, không cất kệ]
    X --> W
    PL -->|FLASH| F[US-173 ưu tiên soạn<br/>chuyến FLASH]
    F --> W
    W --> P[E14 đóng gói → phiếu giao READY]
    P --> H[US-172 Bàn giao chuyến<br/>= xác nhận xuất kho]
    PL -->|MTO giao thẳng| D[US-175 Phiếu giao thẳng]
    H --> C[US-176 Đóng kho cuối ngày<br/>Hoàn tất / dời đơn trễ]
    D --> C
    C -.-> T[US-177 Màn theo dõi]
```

---

## US-170 — Phân loại dòng MTO / STOCK và đơn FLASH

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 Điều phối giao hàng |
| Vai trò | SAL (lập), SAM (duyệt) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-120, US-121, US-122 |
| Truy vết | C17.1 · F-56 · D-17.1, D-17.2 |
| Trạng thái | Approved |

**Phát biểu:** Là **Nhân viên bán hàng**, tôi muốn ghi rõ từng dòng là hàng có sẵn hay hàng đặt riêng, và đánh dấu đơn cần đi gấp trong ngày, để kho xử lý mỗi phần theo đúng luồng và không giữ tồn kho cho hàng đặt riêng.

**Giả định**
- A-170.1 Item có **loại hàng mặc định** (STOCK/MTO) và **cách giao MTO mặc định** khai trên danh mục item (US-012); dòng đơn lấy mặc định từ item và sửa được. *Đã duyệt — PO 2026-11-17.*
- A-170.2 Đơn chỉ có dòng MTO giao thẳng thì không đánh FLASH được (hàng không qua kho).

**Định nghĩa màn hình — bổ sung vào form đơn bán (US-120)**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / ghi chú |
|---|---|---|---|---|
| FLASH (giao trong ngày) | Công tắc, mức đơn | | Tắt | Bật thì *Phương thức giao* = Đơn vị vận chuyển, *Đơn vị vận chuyển* = Giao Hàng Nhanh, *Ngày giao dự kiến* = hôm nay (khóa, không sửa) |
| Loại hàng | Chọn `STOCK` / `MTO`, mức dòng | ✔ | Từ item | — |
| Cách giao MTO | Chọn `Qua kho` / `Giao thẳng`, mức dòng | ✔ nếu MTO | Từ item | Ẩn khi dòng là STOCK |
| NCC / nguồn hàng MTO | Chọn NCC | ✔ nếu MTO | NCC mặc định của item | Dùng ở US-174, US-175 |
| Ngày hàng MTO về dự kiến | Ngày | | — | ≤ Ngày giao dự kiến; lớn hơn thì cảnh báo, không chặn |

**Acceptance criteria**

1. **Giữ hàng chỉ cho STOCK** — Khi đơn được duyệt, hệ thống chỉ giữ hàng (US-122) cho dòng STOCK. Dòng MTO không giữ tồn, không trừ tồn khả dụng, không hiện cảnh báo thiếu tồn khi lập đơn.
2. **Tách lần giao** — Khi duyệt, đơn được tách thành các lần giao kế hoạch theo nhóm: STOCK, MTO qua kho, MTO giao thẳng (mỗi NCC giao thẳng một lần giao). Đơn chỉ có một nhóm thì có một lần giao.
3. **FLASH** — Bật FLASH ghi các giá trị khóa như bảng trên. Đơn FLASH được duyệt **sau giờ chốt nhận FLASH** (tham số, mặc định 15:00 — Q-45) thì hệ thống hỏi: giữ FLASH cho ngày mai hay bỏ FLASH. Không âm thầm dời.
4. **Đơn FLASH có dòng giao thẳng** — Không bật được FLASH; thông báo "Đơn có dòng MTO giao thẳng, không giao trong ngày được".
5. **Sửa sau duyệt** — Đổi loại hàng hoặc cách giao của dòng đã duyệt phải qua sửa đơn và duyệt lại (theo US-121). Không đổi được dòng đã vào đợt soạn hoặc đã giao.
6. **Hiển thị** — Danh sách đơn bán và chi tiết đơn hiện nhãn FLASH và số dòng theo loại (ví dụ "3 STOCK · 1 MTO").
7. **Quyền** — Chỉ người có quyền sửa đơn bán đặt được các trường trên; bật/tắt FLASH ghi audit (US-004).

**Ngoài phạm vi:** tự đề xuất loại hàng theo tồn hiện tại; ưu tiên khác ngoài FLASH (ví dụ "gấp 2 ngày").

---

## US-171 — Kế hoạch giao 7 ngày

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM (sửa); SAL (xem) |
| Ưu tiên / Cỡ | Must / **L** — tách 171a Kế hoạch tự xếp + xem · 171b Sửa tay + lịch sử |
| Phụ thuộc | US-170 |
| Truy vết | C17.2 · F-58 · D-17.4, D-17.5 |
| Trạng thái | Approved |

**Phát biểu:** Là **Quản lý kho** (điều phối giao hàng), tôi muốn hệ thống tự xếp các lần giao vào từng ngày và chuyến trong 7 ngày tới, và tôi chỉnh lại được, để kho biết trước mỗi chuyến cần chuẩn bị đơn nào và chuẩn bị người, xe, hàng kịp.

**Giả định**
- A-171.1 Mặc định xếp vào **chuyến cuối ngày** của ngày giao dự kiến; đơn FLASH vào chuyến FLASH của ngày hôm nay. *Đã xác nhận (Q-48).*
- A-171.2 Lần giao **MTO giao thẳng** hiện trong kế hoạch ở cột riêng "Giao thẳng" (không thuộc chuyến của kho) để theo dõi.
- A-171.3 Đơn *Khách tự lấy* hiện trong kế hoạch theo ngày, không gán chuyến, không vào bàn giao.
- A-171.4 "7 ngày" tính từ hôm nay (ngày kho hiện tại) tới hết ngày thứ 7. Ngày nghỉ của kho chưa xét ở R1.

**Định nghĩa màn hình — "Kế hoạch giao"**

Bộ lọc: Kho (bắt buộc; nhớ lựa chọn gần nhất), Loại (STOCK / MTO / FLASH), Khách hàng, Đơn vị vận chuyển, chỉ hiện cờ (Trễ / Thiếu hàng).

Bố cục: lưới **7 cột ngày × hàng chuyến** (Đầu ngày, Cuối ngày, FLASH, Giao thẳng, Tự lấy). Mỗi ô ghi số lần giao, số cờ Thiếu hàng/Trễ; bấm ô mở danh sách.

Danh sách trong ô — cột: Mã đơn, Khách hàng, Địa chỉ giao, Loại (STOCK/MTO qua kho/MTO giao thẳng/FLASH), Số dòng, SL đã giữ / SL cần, Trạng thái tiến độ, Cờ, Đơn vị vận chuyển, Ghi chú giao hàng. Thao tác: *Dời* (chọn ngày + chuyến), *Bỏ khỏi kế hoạch* (bắt buộc lý do), *Khóa vị trí* (không cho hệ thống tự xếp lại).

Khu **"Ngoài 7 ngày / chưa xếp"**: lần giao có ngày giao trước hôm nay mà chưa đi (quá hạn) và lần giao bị bỏ khỏi kế hoạch.

**Acceptance criteria**

1. **Tự xếp** — Mỗi lần giao của đơn `APPROVED`/`IN_FULFILLMENT`/`PARTIALLY_SHIPPED` có ngày giao dự kiến trong 7 ngày tới được xếp vào ô theo A-171.1. Không giới hạn số lần giao mỗi chuyến (D-17.5).
2. **Cuốn chiếu** — Kế hoạch tự cập nhật khi: đơn được duyệt, sửa ngày giao, hủy, tách lần giao, đóng kho (US-176 dời đơn trễ), sang ngày mới (cột ngày thứ 7 mới xuất hiện). Mở màn hình luôn thấy dữ liệu mới nhất tại thời điểm mở.
3. **Thiếu hàng giữ lịch** — Lần giao STOCK chưa giữ đủ hàng hoặc MTO chưa về vẫn nằm ở ô đã xếp, gắn cờ **Thiếu hàng** khi tới ngày kế hoạch (D-17.5). Hệ thống không tự dời.
4. **Sửa tay** *(171b)* — WHM dời một hoặc nhiều lần giao sang ngày + chuyến khác trong 7 ngày. Lần giao bị dời tay được **khóa vị trí**: thay đổi ngày giao dự kiến trên đơn sau đó không tự kéo nó đi; mở khóa thì xếp lại theo quy tắc.
5. **Không dời được** — Lần giao đã vào đợt soạn đã soạn kiện, đã đóng gói hoặc đã bàn giao thì không dời được ("Đã soạn hàng, trả kiện về kệ trước" hoặc "Đã rời kho"). Lần giao FLASH chỉ dời được sang chuyến thường (bỏ FLASH, ghi audit).
6. **Dời sau giờ chốt** — Dời vào chuyến đã qua giờ xuất của hôm nay bị chặn.
7. **Quá hạn** — Lần giao có ngày giao dự kiến trước hôm nay mà chưa đi hiện ở khu "Ngoài 7 ngày / chưa xếp" với cờ Trễ, chờ WHM xếp lại.
8. **Lịch sử** — Mỗi lần dời/bỏ/khóa ghi ai, khi nào, từ ô nào sang ô nào, lý do (nếu có); xem được trong chi tiết đơn (US-004).
9. **Quyền** — Xem: quyền xem đơn bán và quyền kho. Sửa: quyền mới `DELIVERY_PLAN:UPDATE` (mặc định cho WHM). Chỉ thấy kho mình có quyền.
10. **Xuất Excel** — Xuất danh sách lần giao đang lọc (US-093).

**Ngoài phạm vi:** giới hạn công suất chuyến; tối ưu ghép xe/tuyến; lịch nghỉ của kho.

---

## US-172 — Bàn giao chuyến cho đơn vị vận chuyển

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | PCK, WHM (bàn giao, theo dõi) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-171, US-132, US-133 |
| Truy vết | C17.3 · F-59, F-60 · D-17.3, D-17.4 |
| Trạng thái | Approved |

**Phát biểu:** Là **Nhân viên đóng gói / giao hàng**, tôi muốn bàn giao cả chuyến cho đơn vị vận chuyển trong một lần quét, có biên bản bàn giao, để hàng rời kho đúng chuyến và hai bên có chứng từ đối chiếu số thùng.

**Giả định**
- A-172.1 Bàn giao chuyến **là** bước *Xác nhận xuất kho* của US-133 làm cho nhiều phiếu giao cùng lúc: trừ tồn, ghi giá vốn, đơn cập nhật SL đã giao. Không có bước trừ tồn riêng.
- A-172.2 Một chuyến có thể giao cho nhiều đơn vị vận chuyển; mỗi đơn vị vận chuyển một biên bản bàn giao.

**Định nghĩa màn hình — "Bàn giao chuyến"** (Web và PDA)

Chọn: Kho, Ngày (mặc định hôm nay), Chuyến (Đầu ngày / Cuối ngày / FLASH-n), Đơn vị vận chuyển.

| Khu | Nội dung |
|---|---|
| Đầu trang | Giờ xuất của chuyến, số lần giao theo kế hoạch, số đã đóng gói, số thùng phải quét |
| Danh sách lần giao | Mã đơn, KH, số thùng, trạng thái (Đã đóng gói / Chưa đóng gói), mã vận đơn |
| Quét | Quét nhãn thùng; thùng đã quét chuyển xanh |
| Thông tin bàn giao | Tên người nhận của đơn vị vận chuyển, biển số xe, ghi chú |

**Acceptance criteria**

1. **Danh sách theo kế hoạch** — Màn hình lấy các lần giao của chuyến đã chọn từ kế hoạch (US-171), kèm phiếu giao `READY` của chúng.
2. **Quét đủ thùng** — Chỉ xác nhận được khi đã quét đủ thùng của các lần giao **được chọn**. Quét thùng không thuộc chuyến → "Thùng X thuộc đơn Y, chuyến Z". Quét trùng → báo đã quét.
3. **Bàn giao một phần chuyến** — Lần giao chưa đóng gói xong được bỏ chọn; xác nhận phần còn lại. Lần giao bỏ lại giữ nguyên ô kế hoạch, xử lý khi đóng kho (US-176 AC 3).
4. **Xác nhận** — Thực hiện như US-133 AC 2 cho từng phiếu giao (trừ tồn, giá vốn, `SHIPPED`, EV-21). Lần giao chuyển trạng thái tiến độ **Đã bàn giao** (đơn vị vận chuyển) hoặc **Đang giao** (xe nhà).
5. **Mã vận đơn** — Phương thức *Đơn vị vận chuyển* bắt buộc nhập mã vận đơn cho từng lần giao trước khi xác nhận (nhập tay ở R1 — D-17.3). Thiếu → "Còn N đơn chưa có mã vận đơn".
6. **Biên bản bàn giao** — In biên bản theo đơn vị vận chuyển: chuyến, ngày giờ, danh sách đơn – mã vận đơn – số thùng, tổng thùng, chỗ ký hai bên. Có PDF A4 và in lại được.
7. **Sau giờ xuất** — Bàn giao sau giờ xuất của chuyến vẫn làm được, nhưng ghi nhận "trễ X phút" để báo cáo (US-177).
8. **Vị trí đang kiểm kê / kỳ đã khóa** — Áp dụng như US-133 AC 8 và K5.

**Ngoài phạm vi:** đơn vị vận chuyển ký điện tử trên PDA; kết nối API tạo vận đơn (R2, Q-28).

---

## US-173 — Đơn FLASH đi trong ngày

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM, WHK, PCK |
| Ưu tiên / Cỡ | Must / S |
| Phụ thuộc | US-170, US-130, US-172 |
| Truy vết | C17.4 · F-59 · D-17.3 |
| Trạng thái | Approved |

**Phát biểu:** Là **Quản lý kho**, tôi muốn đơn FLASH được báo ngay và đi chuyến riêng khi đóng gói xong, để đơn gấp ra khỏi kho trong ngày mà không phải chờ chuyến cuối ngày.

**Acceptance criteria**

1. **Báo ngay** — Đơn FLASH được duyệt và giữ đủ hàng → WHM kho xuất nhận thông báo **EV-28** (In-app).
2. **Soạn ưu tiên** — Ở màn "Đơn chờ soạn" (US-130), đơn FLASH luôn nằm trên cùng, có nhãn FLASH. Nút *Soạn ngay* (US-130 AC 3) dùng được cho nhiều đơn FLASH một lần.
3. **Chuyến FLASH** — Khi PCK bấm *Bàn giao FLASH* (US-172), hệ thống mở một chuyến FLASH mới của hôm nay (FLASH-1, FLASH-2…) gồm các đơn FLASH đã đóng gói chưa bàn giao. Đơn vị vận chuyển cố định là Giao Hàng Nhanh.
4. **FLASH thiếu hàng** — Đơn FLASH chưa giữ đủ hàng: hiện cờ Thiếu hàng ở kế hoạch và màn theo dõi; không tự chuyển thành đơn thường.
5. **Chưa đi trước đóng kho** — Đơn FLASH chưa bàn giao lúc đóng kho được dời như US-176 AC 3, sang **chuyến đầu ngày** hôm sau, giữ nhãn FLASH và cờ Trễ.

**Ngoài phạm vi:** tạo vận đơn Giao Hàng Nhanh qua API, tra trạng thái vận đơn (R2).

---

## US-174 — MTO qua kho: nhận về và xuất ngay

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHK (nhận), WHM |
| Ưu tiên / Cỡ | Must / **L** — tách 174a Nhận hàng MTO gắn đơn · 174b Soạn – đóng gói – bàn giao hàng MTO |
| Phụ thuộc | US-170, US-030, US-033, US-130, US-172 |
| Truy vết | C17.5 · F-57 · D-17.1 |
| Trạng thái | Approved |

**Phát biểu:** Là **Thủ kho**, tôi muốn nhận hàng MTO về kho đã gắn sẵn với đơn bán và đưa thẳng tới khu đóng gói, để hàng đặt riêng đi được ngay trong ngày mà không bị cất lên kệ hay bị đơn khác lấy mất.

**Giả định**
- A-174.1 Hàng MTO về kho đi qua **phiếu nhập** (US-030) có nguồn "Theo đơn bán", tạo kiện như hàng thường để giữ BR-01 và tính giá nhập (US-150). *Inferred.*
- A-174.2 Hàng MTO không bắt buộc qua QC; nếu item yêu cầu QC thì vẫn theo E05.

**Acceptance criteria**

1. **Phiếu nhập theo đơn bán** *(174a)* — Từ lần giao MTO qua kho, WHM bấm *Tạo phiếu nhập MTO*: phiếu nhập điền sẵn NCC, item, SL theo dòng đơn. Nhận vượt SL dòng đơn bị chặn; nhận thiếu được, phần thiếu vẫn Chờ hàng.
2. **Nhận vào khu đóng gói** — Quét nhận (US-033) chỉ cho chọn vị trí loại *Nhận hàng* hoặc *Đóng gói – xuất hàng*, không cho *Lưu trữ*.
3. **Kiện gắn đơn** — Kiện MTO được gắn với dòng đơn bán: **không khả dụng** cho đơn khác, phiếu xuất, chuyển kho; không vào gợi ý FIFO/FEFO của hàng STOCK.
4. **Trạng thái** — Nhận đủ → lần giao chuyển **Chờ soạn**; WHM thấy ngay ở kế hoạch.
5. **Soạn – đóng gói** *(174b)* — Lần giao MTO qua kho vào đợt soạn như STOCK, nhưng danh sách soạn chỉ chỉ định đúng các kiện đã gắn đơn. Đóng gói và bàn giao theo US-132, US-172.
6. **Không đi trong ngày** — Hàng MTO đã về mà chưa bàn giao lúc đóng kho vẫn gắn đơn, lần giao được dời như US-176 AC 3. Kiện MTO nằm kho quá N ngày (tham số, mặc định 3) → cảnh báo WHM.
7. **Hủy đơn / bỏ dòng** — Dòng MTO bị hủy khi hàng đã về: kiện được **bỏ gắn đơn** và thành hàng thường ở vị trí *Nhận hàng* chờ cất kệ; WHM nhận thông báo. Không tự trả NCC.

**Ngoài phạm vi:** tự tạo PO từ dòng MTO; nhận MTO bằng PDA không qua phiếu nhập.

---

## US-175 — MTO giao thẳng từ NCC cho khách

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM (ghi nhận); ACC (kiểm tra) |
| Ưu tiên / Cỡ | Must / **L** |
| Phụ thuộc | US-170, US-150, US-151, US-142 |
| Truy vết | C17.6 · F-57 · D-17.1 |
| Trạng thái | Approved — Q-46 đã quyết 2026-11-17: giá đích danh (A-175.1, A-175.2) |

**Phát biểu:** Là **Quản lý kho** (điều phối giao hàng), tôi muốn ghi nhận NCC đã giao thẳng hàng MTO cho khách, để đơn được tính là đã giao, công nợ và giá vốn đúng mà không tạo tồn kho ảo.

**Giả định**
- A-175.1 Một **phiếu giao thẳng** ghi đồng thời: nhập theo giá NCC và xuất cùng số lượng, cùng thời điểm, vào **kho ảo Giao thẳng** (loại kho mới, không có vị trí vật lý). Tồn kho ảo này luôn về 0 sau mỗi phiếu. *Đã duyệt — 2026-11-17 (Q-46).*
- A-175.2 Giá vốn của hàng giao thẳng = giá nhập của chính phiếu đó (không trộn vào giá bình quân của item). *Đã duyệt — 2026-11-17 (Q-46): ngoại lệ có chủ đích của DC-04, chỉ áp cho hàng giao thẳng.*
- A-175.3 Không quét kiện, không in tem, không đóng gói (D-17.1).

**Định nghĩa màn hình — "Phiếu giao thẳng"**

| Trường | Kiểu | Bắt buộc | Mặc định | Ghi chú |
|---|---|---|---|---|
| Mã phiếu | Chỉ đọc | — | US-003 | — |
| Đơn bán, lần giao, KH, địa chỉ | Chỉ đọc | — | Từ lần giao | — |
| NCC | Chỉ đọc | — | Từ dòng đơn | — |
| Ngày giao thực tế | Ngày | ✔ | Hôm nay | Không thuộc kỳ đã khóa (R-11) |
| SL giao theo dòng | Số | ✔ | SL còn phải giao | ≤ SL còn phải giao |
| Đơn giá nhập | Tiền | ✔ | Từ PO/bảng giá NCC | Dùng tính giá vốn |
| Số chứng từ giao của NCC | Text | | — | — |
| Ảnh biên bản khách ký | Tệp | | — | Tùy chọn, như US-133 AC 4 |

**Acceptance criteria**

1. **Lập phiếu** — Từ lần giao MTO giao thẳng, WHM mở *Ghi nhận giao thẳng*. Giao một phần được; phần còn lại vẫn ở kế hoạch.
2. **Ghi sổ** — Xác nhận phiếu ghi hai giao dịch cùng thời điểm theo A-175.1; tồn của kho ảo Giao thẳng sau phiếu bằng 0. Không giao dịch nào làm tồn âm (BR-02).
3. **Đơn và hóa đơn** — SL đã giao của đơn tăng; đơn → `PARTIALLY_SHIPPED`/`SHIPPED`; lần giao → **Đã giao**. Đủ điều kiện xuất hóa đơn bán theo US-123.
4. **Công nợ phải trả** — Phiếu giao thẳng là căn cứ nhận hóa đơn mua và đối chiếu 3 chiều (US-142) thay cho phiếu nhập.
5. **Hủy phiếu** — Hủy được khi chưa xuất hóa đơn bán và chưa có hóa đơn mua đối chiếu; hủy ghi giao dịch đảo cả hai chiều.
6. **Báo cáo** — Hàng giao thẳng tách riêng trong NXT (US-092) và không làm đổi giá bình quân của item.

**Ngoài phạm vi:** NCC tự báo giao qua cổng/API; giao thẳng một phần rồi khách trả lại (dùng US-124).

---

## US-176 — Đóng kho cuối ngày

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM (đóng, mở lại); hệ thống (tự đóng) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-171, US-172, US-175 |
| Truy vết | C17.7 · F-61 · D-17.6, D-17.7, D-17.8 |
| Trạng thái | Approved |

**Phát biểu:** Là **Quản lý kho**, tôi muốn đóng kho mỗi cuối ngày để chốt các đơn đã đi thành Hoàn tất và đẩy đơn chưa đi sang ngày sau, để số liệu từng ngày rõ ràng và không có đơn treo ở trạng thái trung gian.

**Định nghĩa màn hình — "Đóng kho"**

Chọn kho; màn hình hiện **bản xem trước** của ngày kho đang mở:

| Khu | Nội dung |
|---|---|
| Sẽ Hoàn tất | Lần giao đã bàn giao / xuất kho / giao thẳng trong ngày — số lượng, danh sách |
| Sẽ dời sang ngày mai | Lần giao xếp cho hôm nay chưa rời kho — kèm trạng thái hiện tại |
| Chuyến trong ngày | Mỗi chuyến: số lần giao kế hoạch / đã bàn giao, giờ bàn giao thực tế, trễ bao nhiêu phút |
| Nút | *Đóng kho* (cần xác nhận) |

**Acceptance criteria**

1. **Đóng kho** — WHM bấm *Đóng kho*. Ngày kho của kho đó chuyển **Đã đóng**, ghi người đóng, thời điểm.
2. **Hoàn tất** — Mọi lần giao đã rời kho trong ngày (bàn giao/xuất kho/giao thẳng) → **Hoàn tất**. Đơn có **mọi** lần giao Hoàn tất → đơn **Hoàn tất**. Đơn còn lần giao chưa đi giữ trạng thái hiện tại (D-17.6). *Thiết kế quyết định ánh xạ "Hoàn tất" của đơn vào trạng thái mới hay `CLOSED`.*
3. **Dời đơn trễ** — Lần giao xếp cho hôm nay mà chưa rời kho → tự dời sang **chuyến đầu ngày hôm sau**, gắn cờ **Trễ**, không bắt ghi lý do (D-17.7). Lần giao bị khóa vị trí (US-171 AC 4) cũng được dời và vẫn giữ khóa. SAL phụ trách đơn nhận **EV-29**.
4. **Không chặn giao dịch** — Sau khi đóng, mọi thao tác kho vẫn làm được. Giao dịch phát sinh sau thời điểm đóng được tính cho **ngày kho kế tiếp** trong báo cáo ngày và màn theo dõi (D-17.8).
5. **Giao thất bại sau Hoàn tất** — Lần giao đã Hoàn tất mà giao thất bại: xử lý bằng nhận hàng trả về (US-133 AC 5) hoặc hàng bán trả lại (US-124); **không** mở lại trạng thái Hoàn tất. Màn theo dõi hiện thêm cờ "Giao thất bại sau hoàn tất".
6. **Mở lại** — WHM mở lại ngày kho vừa đóng (chỉ ngày gần nhất, trước khi ngày kế tiếp được đóng), bắt buộc lý do. Lần giao đã chuyển Hoàn tất trong lần đóng đó trở về trạng thái trước; lần giao đã dời được trả về ô cũ nếu chưa được xử lý ở ngày mới.
7. **Tự đóng** — Kho chưa đóng tới **00:00** thì hệ thống tự đóng với kết quả như AC 1–3, người đóng ghi "Hệ thống". WHM nhận **EV-30** kèm tóm tắt (số Hoàn tất, số dời).
8. **Báo cáo ngày** — Mỗi lần đóng lưu một **biên bản đóng kho**: số lần giao kế hoạch, đã đi, Hoàn tất, dời; theo loại STOCK/MTO/FLASH và theo chuyến. Xem lại và xuất Excel được.
9. **Quyền** — Quyền mới `WAREHOUSE_DAY:CLOSE` (mặc định cho WHM). Chỉ đóng/mở kho mình có quyền.
10. **Chạy hai lần** — Đóng kho đã đóng → "Ngày kho đã được đóng lúc … bởi …". Tự đóng và đóng tay cùng lúc chỉ một lần có hiệu lực.

**Ngoài phạm vi:** chặn giao dịch sau đóng; đóng kho nhiều ngày một lần; lịch nghỉ của kho.

---

## US-177 — Màn hình theo dõi đơn cho kho văn phòng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM, SAL, SAM (xem) |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-171, US-172, US-176 |
| Truy vết | C17.8 · F-62 · D-17.9 |
| Trạng thái | Approved |

**Phát biểu:** Là **nhân viên kho văn phòng**, tôi muốn xem ở một màn hình đơn nào đã giao, chưa giao, đã đóng gói hay đang kẹt ở đâu, để trả lời khách và xử lý đơn trễ mà không phải hỏi kho hiện trường.

**Định nghĩa màn hình — "Theo dõi giao hàng"**

| Khu | Nội dung |
|---|---|
| Bộ lọc | Kho (nhiều kho có quyền), Khoảng ngày kế hoạch (mặc định hôm nay), Chuyến, Loại (STOCK / MTO qua kho / MTO giao thẳng / FLASH), Trạng thái tiến độ, Cờ (Trễ, Thiếu hàng, Giao thất bại sau hoàn tất), Khách hàng, Đơn vị vận chuyển, Mã đơn / mã vận đơn |
| Ô tổng hợp | Số lần giao theo **trạng thái tiến độ**; bảng đếm **ngày × chuyến × loại**; số cờ Trễ, Thiếu hàng. Bấm ô để lọc danh sách |
| Danh sách | Mã đơn, KH, Ngày & chuyến kế hoạch, Loại, Trạng thái tiến độ, Cờ, Số thùng, Đơn vị vận chuyển, Mã vận đơn, Thời điểm đổi trạng thái gần nhất, Người phụ trách (SAL) |
| Chi tiết (bấm dòng) | Dòng thời gian của lần giao: duyệt → giữ hàng → vào đợt soạn → đóng gói → bàn giao → giao → hoàn tất, có người và giờ; lịch sử dời kế hoạch |

**Acceptance criteria**

1. **Trạng thái** — Mỗi lần giao hiện đúng một trạng thái tiến độ theo bảng ở đầu file, cộng các cờ đang có.
2. **Tổng hợp khớp danh sách** — Tổng các ô đếm bằng số dòng của danh sách cùng bộ lọc.
3. **Làm mới** — Dữ liệu tính tại thời điểm mở hoặc bấm *Tải lại*; không tự làm mới (D-17.9). Hiện "Cập nhật lúc hh:mm".
4. **Ngày kho** — Lọc theo ngày dùng **ngày kho** (US-176 AC 4): việc làm sau giờ đóng kho thuộc ngày kế tiếp.
5. **Liên kết** — Từ dòng mở được đơn bán, đợt soạn, phiếu giao, biên bản bàn giao.
6. **Xuất Excel** — Xuất danh sách đang lọc kèm cột trạng thái và cờ (US-093).
7. **Quyền** — Chỉ thấy kho có quyền. SAL chỉ thấy đơn mình phụ trách nếu vai trò bị giới hạn theo người phụ trách (US-005).
8. **Hiệu năng** — Mở màn với bộ lọc mặc định (một kho, hôm nay) trong ≤ 3 giây với 2.000 lần giao/ngày/kho (khối lượng thực tế 500–2.000 — Q-49).

**Ngoài phạm vi:** tự làm mới; tra trạng thái vận đơn từ đơn vị vận chuyển (R2); bản đồ vị trí xe.

---

## US-178 — Bảng điều phối kho tập trung (7 ngày trước · hôm nay · 7 ngày tới)

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 |
| Vai trò | WHM (kiêm điều phối — Q-47), nhân viên kho văn phòng (vai trò doanh nghiệp tự tạo ở US-005), SAM (xem) |
| Ưu tiên / Cỡ | Should / M — nếu cần tách: 178a Dải 15 ngày + khu Hôm nay · 178b Khu Cần xử lý |
| Phụ thuộc | US-171, US-176, US-177 (dùng lại trạng thái tiến độ, cờ, ngày kho, danh sách và dòng thời gian của US-177) |
| Truy vết | Yêu cầu chủ dự án 2026-11-17 · đề xuất **C17.9** (chưa có trong Functional Decomposition) · D-17.5, D-17.8, D-17.9 |
| Trạng thái | **Approved** — PO duyệt 2026-11-17, chấp nhận A-178.1…A-178.5 và mặc định của Q-50…Q-53 |

**Phát biểu:** Là **nhân viên kho văn phòng**, tôi muốn xem trên một màn hình các đơn cần xuất hôm nay, kết quả các ngày đã qua và khối lượng 7 ngày tới, để điều phối người – xe – hàng trong ngày, phát hiện sớm ngày sắp quá tải hoặc thiếu hàng, và trả lời được "đơn ngày X đã đi chưa" mà không phải mở nhiều màn.

**Khoảng trống so với màn hiện có** (lý do cần story mới, không chỉ sửa US-177)

| Màn hiện có | Thấy được | Không thấy được |
|---|---|---|
| US-171 Kế hoạch giao | 7 ngày tới, theo ngày × chuyến, sửa được | Ngày đã qua; tiến độ trong ngày |
| US-176 Đóng kho | Kết quả **một** ngày kho | So sánh nhiều ngày |
| US-177 Theo dõi giao hàng | Danh sách + đếm theo khoảng ngày bất kỳ (mặc định hôm nay) | Không có dải ngày để nhìn xu hướng; ngày đã đóng tính lại từ dữ liệu sống, không theo biên bản đóng kho |

**Giả định** *(đã duyệt — PO 2026-11-17)*
- A-178.1 Cửa sổ mặc định **7 ngày trước + hôm nay + 7 ngày tới** (15 ngày), tính theo **ngày kho** (D-17.8). Người dùng đổi được số ngày quá khứ (1–30) — Q-50.
- A-178.2 Màn này **chỉ xem**. Dời, bỏ, khóa lần giao vẫn làm ở Kế hoạch giao (US-171); bàn giao ở US-172; đóng kho ở US-176. Màn chỉ cung cấp liên kết tới đó.
- A-178.3 Không tự làm mới, giữ D-17.9; có nút *Tải lại* và "Cập nhật lúc hh:mm" — Q-51.
- A-178.4 Số liệu **ngày đã đóng** lấy từ **biên bản đóng kho** (US-176 AC 8) để không đổi theo thời gian; ngày hôm nay và tương lai tính từ dữ liệu sống như US-177.
- A-178.5 Ngày tương lai hiện chỉ báo **"Chưa đủ hàng"** (lần giao STOCK chưa giữ đủ, hoặc MTO có ngày hàng về dự kiến sau ngày kế hoạch / chưa có ngày về). Đây là **chỉ báo dự báo**, không phải cờ *Thiếu hàng* (cờ đó chỉ gắn khi tới ngày — D-17.5).

**Tiền điều kiện**
- PR-01 Người dùng có quyền xem đơn bán và quyền trên ít nhất một kho.
- PR-02 Tham số giờ xuất chuyến đã khai (US-008).

**Bố cục màn hình — "Bảng điều phối kho"** (Web, desktop ≥ 1280 px; không làm cho PDA)

```
+----------------------------------------------------------------------------------+
| Bảng điều phối kho                         Cập nhật lúc 10:42  [Tải lại] [Excel] |
| Kho [KHO-HN, KHO-HCM v]  Quá khứ [7 ngày v]  Loại [Tất cả v]  KH [....]  ĐVVC [v] |
+----------------------------------------------------------------------------------+
| DẢI NGÀY                                                                         |
| 10/11 | 11/11 | ... | 16/11 | >17/11 HÔM NAY< | 18/11 | ... | 24/11 | Quá hạn     |
| Đã đóng (biên bản)        | KH 312 Đi 280 Còn 32 | KH / Chưa đủ hàng | chưa đi: 6 |
| KH 120  Đi 117  Dời 3     | Trễ 4  Thiếu hàng 7  | 140 / 12          |             |
+----------------------------------------------------------------------------------+
| HÔM NAY THEO CHUYẾN                          | CẦN XỬ LÝ                         |
| Chuyến     Giờ  KH  Chờ  Soạn Gói  Đã đi    | Quá hạn chưa đi           6  >    |
| Đầu ngày  09:00  80   0    0   0   80       | Thiếu hàng hôm nay        7  >    |
| FLASH-1     -    12   0    2   4    6       | FLASH chưa giữ đủ         2  >    |
| Cuối ngày 17:00 190  25   40  60   65       | Chưa đủ hàng ngày mai    12  >    |
| Giao thẳng  -    20   8    -   -   12       | Giao thất bại sau HT      1  >    |
| Tự lấy      -    10   2    3   0    5       | Kiện MTO nằm kho > 3 ngày 3  >    |
+----------------------------------------------------------------------------------+
| DANH SÁCH (ngày / ô đang chọn) — như danh sách US-177, bấm dòng mở dòng thời gian |
+----------------------------------------------------------------------------------+
```

**Định nghĩa màn hình**

| Khu / trường | Kiểu | Bắt buộc | Mặc định | Quy tắc |
|---|---|---|---|---|
| Kho | Chọn nhiều | ✔ | Kho đã chọn lần trước; lần đầu = mọi kho có quyền | Chỉ kho có quyền. Nhiều kho thì số liệu cộng gộp; dải ngày có thêm dòng theo kho khi chọn > 1 kho |
| Quá khứ | Chọn số ngày | ✔ | 7 | 1–30. Tương lai cố định 7 ngày (theo US-171) |
| Loại | Chọn | | Tất cả | STOCK / MTO qua kho / MTO giao thẳng / FLASH |
| Khách hàng, Đơn vị vận chuyển | Chọn | | — | Lọc áp cho mọi khu |
| Ô ngày quá khứ — đã đóng | Chỉ đọc | — | — | Từ biên bản đóng kho: Kế hoạch, Đã đi, Dời (Trễ), tỷ lệ đi đúng ngày = Đã đi / Kế hoạch. Nhãn "Đã đóng hh:mm · người đóng" (hoặc "Hệ thống") |
| Ô ngày quá khứ — chưa đóng | Chỉ đọc | — | — | Nhãn đỏ "Chưa đóng kho" (xảy ra khi mở lại ngày — US-176 AC 6); số tính từ dữ liệu sống |
| Ô hôm nay | Chỉ đọc | — | — | Kế hoạch, Đã rời kho, Còn lại, cờ Trễ, Thiếu hàng. Được làm nổi |
| Ô ngày tương lai | Chỉ đọc | — | — | Kế hoạch, Chưa đủ hàng (A-178.5). Ô có Chưa đủ hàng > 0 có nhãn cảnh báo |
| Ô Quá hạn | Chỉ đọc | — | — | Bằng khu "Ngoài 7 ngày / chưa xếp" của US-171 |
| Bảng Hôm nay theo chuyến | Chỉ đọc | — | — | Hàng = chuyến của hôm nay (Đầu ngày, FLASH-n, Cuối ngày, Giao thẳng, Tự lấy). Cột = giờ xuất, Kế hoạch, Chờ hàng, Chờ soạn + Đang soạn, Đã đóng gói, Đã rời kho (Đã bàn giao + Đang giao + Đã giao + Hoàn tất) |
| Khu Cần xử lý | Danh sách đếm | — | — | Sáu mục như bố cục; bấm mục → lọc danh sách. Mục = 0 vẫn hiện, màu xám |
| Danh sách | Bảng | — | Hôm nay | Cột và dòng thời gian như US-177 |

**Acceptance criteria**

1. **Mở màn** — Given người dùng có quyền trên kho A, When mở "Bảng điều phối kho", Then thấy dải 15 ngày (7 ngày kho trước, ngày kho hiện tại, 7 ngày tới) của kho A, ô hôm nay được làm nổi, danh sách hiện các lần giao của hôm nay.
2. **Ngày kho** — Given kho A đã đóng ngày 17/11 lúc 18:00, When mở màn lúc 19:00 cùng ngày, Then "hôm nay" là 18/11 và 17/11 nằm ở phần quá khứ (D-17.8).
3. **Ngày đã đóng theo biên bản** — Given ngày 15/11 đã đóng với biên bản Kế hoạch 120, Đã đi 117, Dời 3, When một lần giao của 15/11 sau đó giao thất bại, Then ô 15/11 vẫn hiện 120 / 117 / 3; lần giao đó hiện ở khu Cần xử lý mục "Giao thất bại sau hoàn tất".
4. **Danh sách của ngày quá khứ** — When bấm ô ngày đã đóng, Then danh sách gồm (a) lần giao đã rời kho trong ngày kho đó và (b) lần giao bị dời khỏi ngày đó lúc đóng kho (từ biên bản), cột Ngày & chuyến kế hoạch hiện vị trí **hiện tại** của lần giao bị dời. Số dòng = Đã đi + Dời của ô.
5. **Ngày quá khứ chưa đóng** — Given ngày 16/11 được mở lại và chưa đóng, Then ô 16/11 có nhãn "Chưa đóng kho" và số liệu tính từ dữ liệu sống.
6. **Hôm nay theo chuyến** — Tổng cột Kế hoạch của bảng chuyến = số Kế hoạch của ô hôm nay. Mỗi lần giao nằm ở đúng một cột tiến độ. Chuyến đã qua giờ xuất mà còn lần giao chưa rời kho → hàng chuyến tô cảnh báo kèm "trễ X phút".
7. **Ngày tương lai** — Ô ngày D+n hiện số lần giao kế hoạch và số Chưa đủ hàng theo A-178.5. Bấm ô → danh sách lần giao của ngày đó, có liên kết *Mở Kế hoạch giao* tới US-171 đã lọc đúng ngày.
8. **Cần xử lý** — Mỗi mục đếm đúng tập lần giao tương ứng; bấm mục thì danh sách lọc đúng tập đó và số dòng = số đếm.
9. **Khớp với US-177** — Với cùng kho, ngày (hôm nay hoặc tương lai) và bộ lọc, số lần giao của ô ngày bằng số dòng màn Theo dõi giao hàng.
10. **Chỉ xem** — Màn không có thao tác dời, bỏ, khóa, bàn giao, đóng kho; chỉ có liên kết tới US-171, US-172, US-176, đơn bán, phiếu giao, biên bản bàn giao.
11. **Làm mới** — Không tự làm mới; *Tải lại* tính lại mọi khu và cập nhật "Cập nhật lúc hh:mm".
12. **Quyền** — Chỉ thấy kho có quyền; vai trò phạm vi `OWN` (US-005) chỉ thấy đơn mình phụ trách, số đếm cũng chỉ tính các đơn đó. Không có quyền kho nào → "Bạn chưa được gán kho nào".
13. **Không có dữ liệu** — Ngày không có lần giao hiện 0, không ẩn ô. Ngày quá khứ trước khi hệ thống go-live (không có biên bản) hiện "Không có dữ liệu".
14. **Xuất Excel** — Sheet 1: dải ngày (mỗi ngày × kho một dòng, các cột số liệu như trên ô). Sheet 2: danh sách đang lọc như US-177 AC 6.
15. **Hiệu năng** — Một kho, cửa sổ mặc định, 2.000 lần giao/ngày (Q-49): dải ngày + bảng chuyến + Cần xử lý hiện trong ≤ 3 giây; danh sách của một ngày theo US-177 AC 8. Danh sách chỉ tải khi chọn ngày/ô, không tải cả 15 ngày.

**Ngoài phạm vi:** sửa kế hoạch trên màn này; tự làm mới / chế độ màn hình treo tường (chờ Q-51); dự báo công suất người – xe; biểu đồ xu hướng dài hơn 30 ngày (dùng báo cáo); ngày nghỉ của kho.

**Yêu cầu phi chức năng**

| Hạng mục | Yêu cầu |
|---|---|
| Hiệu năng | AC 15 |
| Bảo mật | Áp quyền kho và phạm vi `OWN` ở API, không chỉ ở giao diện |
| Hiển thị | Desktop ≥ 1280 px; màu cảnh báo kèm chữ/nhãn (không chỉ dựa vào màu) |
| Nhất quán | Dùng cùng định nghĩa trạng thái tiến độ, cờ và ngày kho với US-171, US-176, US-177 |

**Câu hỏi của US-178 — đã trả lời (2026-11-17)**

| # | Câu hỏi | Trả lời (PO chấp nhận mặc định) | Ảnh hưởng |
|---|---|---|---|
| Q-50 | Kho văn phòng cần xem lùi bao nhiêu ngày? Cố định 7 hay chọn được? | Mặc định 7, chọn 1–30 | A-178.1, AC 1 |
| Q-51 | Có treo màn trên TV/màn lớn ở văn phòng không? Nếu có thì cần tự làm mới (ngoại lệ D-17.9) | Không tự làm mới ở R1 | A-178.3, AC 11 |
| Q-52 | Màn này có thay trang chủ mặc định của WHM / kho văn phòng không? | Thêm mục menu riêng, không đổi trang chủ | Điều hướng |
| Q-53 | Chỉ báo "Chưa đủ hàng" cho ngày tương lai (A-178.5) có cần không, hay chỉ cần số lượng? | Có | AC 7, Cần xử lý |

---

## US-179 — Danh mục đơn vị vận chuyển và đơn vị vận chuyển mặc định

| Thuộc tính | Giá trị |
|---|---|
| Epic | E17 Điều phối giao hàng |
| Vai trò | WHM (quản lý danh mục), SAL (chọn trên đơn), PCK (lọc khi bàn giao) |
| Ưu tiên / Cỡ | Should / S — nếu cần tách: 179a Danh mục + mặc định trên đơn mới · 179b Bộ lọc chọn từ danh mục ở US-171/172/177/178 |
| Phụ thuộc | US-120 (form đơn bán), US-170 (FLASH), US-172 (bàn giao theo đơn vị vận chuyển) |
| Truy vết | Yêu cầu chủ dự án 2026-11-21 · đề xuất **C17.10** (chưa có trong Functional Decomposition) · D-17.3 |
| Trạng thái | **Approved** — PO duyệt 2026-11-21, chấp nhận A-179.1…A-179.6 và mặc định của Q-54…Q-57 |

**Phát biểu:** Là **Quản lý kho**, tôi muốn quản lý danh sách đơn vị vận chuyển công ty đang dùng và chọn một đơn vị làm mặc định, để đơn bán giao qua đơn vị vận chuyển tự được gán đúng đơn vị mà không phải gõ tay, tên đơn vị thống nhất giữa đơn, phiếu giao và biên bản bàn giao, và lọc theo đơn vị vận chuyển cho kết quả đúng.

**Hiện trạng (lý do cần story)**
- Trường *Đơn vị vận chuyển* trên đơn bán là ô **gõ tay**, không bắt buộc. Cùng một đơn vị có thể bị gõ nhiều cách ("GHN", "Giao Hàng Nhanh", "giao hang nhanh") nên bàn giao chuyến (US-172 A-172.2 — mỗi đơn vị vận chuyển một biên bản) và bộ lọc ở US-171/177/178 bị tách sai.
- Đơn vị vận chuyển của FLASH được **gắn cứng** "Giao Hàng Nhanh" (D-17.3); đổi đơn vị phải sửa phần mềm.

**Giả định** *(đã duyệt — PO 2026-11-21)*
- A-179.1 Danh mục dùng chung cho toàn công ty, không tách theo kho hay chi nhánh.
- A-179.2 Luôn có **đúng một** đơn vị vận chuyển mặc định khi danh mục có ít nhất một đơn vị đang dùng. Chọn đơn vị khác làm mặc định thì đơn vị cũ tự bỏ mặc định.
- A-179.3 Mặc định chỉ **gợi ý khi lập đơn**: tự điền khi đơn có *Phương thức giao* = Đơn vị vận chuyển; SAL đổi được sang đơn vị khác đang dùng. Đổi mặc định **không** đổi đơn đã lập.
- A-179.4 FLASH giữ D-17.3 nhưng bỏ gắn cứng: danh mục có thêm cờ **"Dùng cho FLASH"** (đúng một đơn vị), nạp sẵn Giao Hàng Nhanh. Đơn bật FLASH (US-170) hoặc *Chuyển FLASH* trên Kế hoạch giao lấy đơn vị này, không lấy đơn vị mặc định — xem Q-54.
- A-179.5 Đơn, phiếu giao, biên bản bàn giao lưu **tên đơn vị tại thời điểm lập** (chụp lại); đổi tên trong danh mục không sửa chứng từ cũ.
- A-179.6 Quản lý danh mục dùng quyền danh mục hiện có `CATALOG:UPDATE` (WHM, ADM); ai xem được đơn bán thì xem được danh mục — xem Q-56.

**Tiền điều kiện**
- PR-01 Phân hệ Bán hàng (SALES) đang bật.
- PR-02 Người quản lý danh mục có quyền `CATALOG:UPDATE`.

**Định nghĩa màn hình — "Đơn vị vận chuyển"** (Web, menu *Danh mục*; mockup: TBD)

Danh sách — cột: Mã, Tên, Điện thoại, Ghi chú, Mặc định, Dùng cho FLASH, Trạng thái. Bộ lọc: tìm theo mã/tên, trạng thái. Thao tác: *Thêm*, *Sửa*, *Đặt làm mặc định*, *Dùng cho FLASH*, *Ngừng dùng / Dùng lại*.

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / ghi chú |
|---|---|---|---|---|
| Mã | Chữ, ≤ 20 | ✔ | Theo quy tắc mã (US-003) hoặc nhập tay | Duy nhất; không sửa sau khi lưu |
| Tên | Chữ, ≤ 100 | ✔ | — | Duy nhất, không phân biệt hoa thường và khoảng trắng đầu/cuối |
| Điện thoại liên hệ | Chữ, ≤ 20 | | — | — |
| Ghi chú | Chữ, ≤ 500 | | — | Ví dụ giờ đến lấy hàng, đầu mối |
| Mặc định | Có/Không | | Không | Đúng một đơn vị (A-179.2) |
| Dùng cho FLASH | Có/Không | | Không | Đúng một đơn vị (A-179.4) |
| Trạng thái | Đang dùng / Ngừng dùng | ✔ | Đang dùng | Không có xóa |

**Thay đổi ở form đơn bán (US-120 / US-170)**

| Trường | Trước | Sau |
|---|---|---|
| Đơn vị vận chuyển | Ô gõ tay, không bắt buộc | Chọn từ danh mục (đơn vị **Đang dùng**); tự điền đơn vị mặc định khi *Phương thức giao* chuyển sang *Đơn vị vận chuyển*; **bắt buộc** khi phương thức là *Đơn vị vận chuyển* (Q-55). Bật FLASH → đơn vị *Dùng cho FLASH*, khóa |

**Acceptance criteria**

1. **Thêm đơn vị** — Given WHM có quyền danh mục, When thêm "Viettel Post" với mã và tên hợp lệ, Then đơn vị xuất hiện trong danh sách với trạng thái Đang dùng và chọn được trên đơn bán.
2. **Trùng mã / tên** — Given đã có "Giao Hàng Nhanh", When thêm đơn vị tên " giao hàng nhanh " hoặc trùng mã, Then hệ thống từ chối và báo trường bị trùng; không có đơn vị nào được tạo.
3. **Đặt mặc định** — Given "Giao Hàng Nhanh" đang là mặc định, When WHM đặt "Viettel Post" làm mặc định, Then chỉ "Viettel Post" mang nhãn Mặc định và thay đổi được ghi audit (US-004).
4. **Tự gán trên đơn mới** — Given mặc định là "Viettel Post", When SAL lập đơn mới và chọn *Phương thức giao* = Đơn vị vận chuyển, Then ô *Đơn vị vận chuyển* tự điền "Viettel Post"; SAL đổi được sang đơn vị Đang dùng khác trước khi lưu.
5. **Không đổi đơn đã lập** — Given đơn SO-100 đã lưu với "Viettel Post", When WHM đổi mặc định sang "Giao Hàng Nhanh", Then SO-100 vẫn là "Viettel Post"; chỉ đơn lập sau đó nhận mặc định mới.
6. **Phương thức khác** — Given đơn có *Phương thức giao* = Xe nhà hoặc Khách tự lấy, Then ô *Đơn vị vận chuyển* ẩn và đơn không gán đơn vị vận chuyển.
7. **FLASH** — Given "Giao Hàng Nhanh" là đơn vị *Dùng cho FLASH* và "Viettel Post" là mặc định, When SAL bật FLASH trên đơn hoặc WHM bấm *Chuyển FLASH* trên Kế hoạch giao, Then đơn mang "Giao Hàng Nhanh" (không phải đơn vị mặc định) và ô bị khóa.
8. **Ngừng dùng** — Given "Ahamove" đã dùng trên đơn cũ, When WHM ngừng dùng "Ahamove", Then "Ahamove" không còn trong danh sách chọn của đơn mới nhưng đơn, phiếu giao, biên bản cũ vẫn hiện "Ahamove". Không có thao tác xóa.
9. **Không ngừng đơn vị đang mặc định** — Given "Viettel Post" là mặc định (hoặc *Dùng cho FLASH*), When WHM ngừng dùng nó, Then hệ thống từ chối với thông báo "Chọn đơn vị mặc định khác trước khi ngừng dùng".
10. **Đổi tên không sửa chứng từ cũ** — Given biên bản bàn giao BG-5 lập với "GHN", When WHM sửa tên thành "Giao Hàng Nhanh", Then BG-5 in lại vẫn là "GHN"; đơn lập sau đó mang tên mới.
11. **Chuyển dữ liệu khi nâng cấp** — Given trước khi nâng cấp các đơn đã có tên đơn vị gõ tay, When nâng cấp lên phiên bản có US-179, Then mỗi tên khác nhau (bỏ khoảng trắng đầu/cuối, không phân biệt hoa thường) thành một đơn vị Đang dùng trong danh mục; "Giao Hàng Nhanh" được đặt *Dùng cho FLASH* và mặc định; đơn cũ không bị sửa (Q-57).
12. **Bộ lọc dùng danh mục** — Ô lọc *Đơn vị vận chuyển* ở Kế hoạch giao (US-171), Bàn giao chuyến (US-172), Theo dõi giao hàng (US-177) và Bảng điều phối kho (US-178) là danh sách chọn từ danh mục (gồm cả đơn vị đã ngừng dùng) thay cho ô gõ tay.
13. **Quyền** — Given người dùng không có `CATALOG:UPDATE`, When mở màn Đơn vị vận chuyển, Then chỉ xem được, không có nút Thêm/Sửa/Đặt mặc định/Ngừng dùng; gọi API sửa trả lỗi không đủ quyền và được ghi audit.
14. **Danh mục trống** — Given không có đơn vị nào Đang dùng, When SAL chọn *Phương thức giao* = Đơn vị vận chuyển, Then ô trống kèm thông báo "Chưa có đơn vị vận chuyển — liên hệ quản lý kho"; đơn không lưu được với phương thức này cho tới khi có đơn vị (theo Q-55).

**Ngoài phạm vi:** đơn vị vận chuyển mặc định theo khách hàng, theo kho hoặc theo vùng giao; bảng giá cước, tính phí vận chuyển; kết nối API đơn vị vận chuyển, tạo vận đơn tự động (R2, Q-28); đánh giá hiệu suất đơn vị vận chuyển.

**Yêu cầu phi chức năng**

| Hạng mục | Yêu cầu |
|---|---|
| Bảo mật | Kiểm quyền `CATALOG:UPDATE` ở API, không chỉ ở giao diện |
| Audit | Thêm, sửa, đặt mặc định, đặt FLASH, ngừng/dùng lại ghi audit (US-004) |
| Hiệu năng | Không có yêu cầu riêng — danh mục dự kiến < 50 đơn vị |

**Câu hỏi của US-179 — đã trả lời (2026-11-21)**

| # | Câu hỏi | Trả lời (PO chọn mặc định đề xuất) | Ảnh hưởng |
|---|---|---|---|
| Q-54 | FLASH dùng chung đơn vị mặc định, hay giữ một đơn vị riêng cho FLASH như D-17.3? | Giữ riêng (cờ *Dùng cho FLASH*, nạp sẵn Giao Hàng Nhanh) | A-179.4, AC 7 |
| Q-55 | Đơn có phương thức *Đơn vị vận chuyển* có **bắt buộc** chọn đơn vị không (hiện không bắt buộc)? | Bắt buộc — đơn vị mặc định đã tự điền nên không thêm thao tác | Form đơn bán, AC 14 |
| Q-56 | Quyền quản lý danh mục: dùng `CATALOG:UPDATE` hiện có hay tạo quyền riêng `CARRIER:UPDATE`? | Dùng `CATALOG:UPDATE` | A-179.6, AC 13 |
| Q-57 | Khi nâng cấp có tự tạo danh mục từ các tên đã gõ trên đơn cũ không, hay để trống cho WHM tự nhập? | Tự tạo; WHM gộp/ngừng các tên trùng nghĩa sau đó | AC 11 |

---

## Thay đổi kéo theo ở epic khác

| Story | Thay đổi | Nguồn |
|---|---|---|
| US-008 | Thêm tham số hệ thống: giờ xuất chuyến **đầu ngày**, **cuối ngày** (mặc định **09:00 / 17:00**), giờ chốt nhận FLASH (mặc định **15:00**) — Q-45, số ngày tối đa hàng MTO nằm kho (mặc định 3) | D-17.4 |
| US-005 / US-007 | Không thêm vai trò mới: **WHM kiêm điều phối giao hàng** (Q-47). Thêm quyền `DELIVERY_PLAN:UPDATE`, `WAREHOUSE_DAY:CLOSE`, gán mặc định cho WHM; doanh nghiệp muốn tách người làm kho văn phòng thì tự tạo vai trò ở US-005 | US-171, US-176 |
| US-010 | Thêm loại kho ảo **Giao thẳng** (như kho ảo Thất lạc, không có vị trí vật lý) | US-175 |
| US-012 | Item thêm *Loại hàng mặc định* (STOCK/MTO), *Cách giao MTO mặc định*, *NCC mặc định cho MTO* | US-170 |
| US-030 | Phiếu nhập thêm nguồn **Theo đơn bán (MTO)** | US-174 |
| US-120 / US-121 / US-122 | Loại hàng theo dòng, cờ FLASH; giữ hàng chỉ cho dòng STOCK; tách lần giao khi duyệt | US-170 |
| US-130 | "Đơn chờ soạn" thêm bộ lọc **Chuyến** và **Loại**; mặc định lọc ngày kế hoạch = hôm nay; đơn FLASH luôn trên cùng | US-171, US-173 |
| US-133 | AC 2 *Xác nhận xuất kho* làm được theo chuyến qua US-172 | US-172 |
| US-092 | NXT tách hàng giao thẳng | US-175 |
| US-102 / E11 | Thêm sự kiện **EV-28** Đơn FLASH sẵn sàng soạn → WHM kho xuất (In-app); **EV-29** Lần giao bị dời sang ngày sau khi đóng kho → SAL phụ trách, WHM (In-app); **EV-30** Hệ thống tự đóng kho → WHM (In-app + Email) | US-173, US-176 |

## Câu hỏi của E17 — đã trả lời (2026-11-15)

| # | Câu hỏi | Trả lời | Story bị ảnh hưởng |
|---|---|---|---|
| Q-45 | Giờ xuất chuyến đầu ngày, cuối ngày, giờ chốt nhận FLASH | **09:00 / 17:00 / 15:00**, là tham số hệ thống sửa được | US-008, US-170, US-171 |
| Q-46 | Giá vốn hàng MTO giao thẳng | **Đã quyết 2026-11-17 (chủ dự án): giá đích danh** — nhập rồi xuất ngay qua kho ảo Giao thẳng (tồn về 0), giá vốn = giá nhập của chính phiếu, không đổi giá bình quân của item (A-175.1, A-175.2) | US-175 |
| Q-47 | Vai trò điều phối có tách khỏi WHM không | **WHM kiêm.** Không có vai trò DSP mặc định; quyền E17 gán cho WHM | US-171, US-175, US-176, US-177 |
| Q-48 | Chuyến mặc định khi tự xếp | **Cuối ngày** của ngày giao dự kiến | US-171 |
| Q-49 | Khối lượng lần giao mỗi ngày | **500 – 2.000 lần giao/ngày/kho**; giữ mức thiết kế 2.000 | US-177 |

**Còn chặn:** không. Q-46 và Q-50…Q-53 đã quyết 2026-11-17.
