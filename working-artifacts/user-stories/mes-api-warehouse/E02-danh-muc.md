# E02 — Danh mục (Phân hệ Admin)

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ lấy danh mục từ service Orchestration (`WorkshopClient`, `LocatorClient`, `ItemClient`, `VendorClient`, `UnitClient`). WMS mới tự quản danh mục (giả định A-01). Các trường dưới đây lấy theo những gì service kho cũ thực sự dùng.
> **v0.2:** Xưởng → **Chi nhánh** (US-010); thêm loại vị trí; Item có ĐVT cơ sở, nhóm hàng, thuế, giá mặc định (US-012); NCC có điều khoản thanh toán (US-013); thêm US-015 Nhóm hàng, US-016 ĐVT & quy đổi.

---

## US-010 — Khai báo Chi nhánh / Kho / Vị trí

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 Danh mục |
| Vai trò | WHM, ADM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | — |
| Truy vết | C1.1 · F-01 · `WarehouseTypeEnum` |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn khai báo cấu trúc Chi nhánh → Kho → Vị trí, để mỗi kiện hàng được gắn với một vị trí vật lý cụ thể.

**Định nghĩa màn hình — dạng cây, bên phải là form chi tiết**

| Cấp | Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|---|
| Chi nhánh *(v0.2, thay Xưởng)* | Mã, Tên, Địa chỉ, Điện thoại, Trạng thái | Text | Mã, Tên, Địa chỉ | Mã duy nhất. Địa chỉ in trên phiếu giao. Hệ thống có ít nhất một chi nhánh (tạo ở trình thiết lập US-007) |
| Kho | Mã, Tên, **Loại kho**, Chi nhánh cha, Trạng thái | Text / Chọn | Mã, Tên, Loại, Chi nhánh | Mã duy nhất |
| Vị trí | Mã, Tên, Kho cha, **Loại vị trí** *(v0.2)*: Lưu trữ / Nhận hàng / Đóng gói – xuất hàng, Trạng thái | Text / Chọn | Mã, Kho, Loại | Mã duy nhất trong kho. Mỗi kho bán hàng cần ít nhất một vị trí *Đóng gói – xuất hàng* (US-131) |

**Loại kho (MVP):** *Hàng hóa (v0.2, mặc định cho doanh nghiệp thương mại)*, Nguyên vật liệu, Bán thành phẩm, Thành phẩm, Tạm, Hàng trả về, Phế liệu, Vật tư kỹ thuật, **Thất lạc** (kho ảo — R-06, chờ câu hỏi #6 ở Functional Decomposition §9). Các loại kho đặc thù PTSC không đưa vào.

**Acceptance criteria**

1. *Given* WHM nhập đủ trường hợp lệ, *When* lưu, *Then* nút mới xuất hiện đúng vị trí trên cây.
2. *Given* mã kho đã tồn tại, *When* lưu, *Then* báo "Mã kho đã tồn tại".
3. *Given* vị trí đang có kiện còn tồn, *When* vô hiệu hóa, *Then* từ chối với thông báo "Vị trí còn N kiện tồn" (R-01).
4. *Given* kho bị vô hiệu hóa, *Then* kho và các vị trí con không xuất hiện trong danh sách chọn ở mọi chứng từ mới; chứng từ cũ vẫn hiển thị đúng.
5. Có thể tạo hàng loạt vị trí theo mẫu: tiền tố + dãy, kệ, tầng. Ví dụ `A-01-01` đến `A-10-05` sinh ra 50 vị trí.
6. Không có thao tác xóa (D-03), chỉ vô hiệu hóa.
7. Không đổi được kho cha của vị trí đang có tồn.
8. *(v0.2)* Gợi ý soạn (US-051, US-131) và tồn khả dụng cho bán hàng **không** lấy kiện đang nằm ở vị trí *Nhận hàng* hoặc *Đóng gói – xuất hàng*.

**Ngoài phạm vi:** sức chứa vị trí, sơ đồ kho trực quan, ràng buộc loại hàng theo vị trí.

---

## US-011 — In tem QR vị trí

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: WHM · Should / S |
| Phụ thuộc | US-010 |
| Truy vết | C1.6 |

**Phát biểu:** Là **Quản lý kho**, tôi muốn in tem QR cho các vị trí, để thủ kho quét vị trí khi cất hoặc lấy hàng thay vì gõ tay.

**Acceptance criteria**

1. Chọn một hoặc nhiều vị trí (hoặc cả kho) và in. File in gồm QR chứa mã vị trí, cùng mã và tên dạng chữ để đọc bằng mắt.
2. QR quét bằng PDA ở mọi màn có ô "Vị trí" thì điền đúng vị trí.
3. Quét QR của vị trí đã vô hiệu hóa thì báo "Vị trí không còn hoạt động".
4. In trực tiếp ra **máy in nhiệt** (khổ tem cấu hình, mặc định 50×30 mm) hoặc tải **PDF A4 nhiều tem** để in dự phòng bằng máy in văn phòng (Q-04, v0.4).

---

## US-012 — Khai báo Item

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: WHM, ADM · Must / M |
| Phụ thuộc | — |
| Truy vết | C1.2 · F-02 · BR-07, BR-08, BR-09 · `RemovalStrategyEnum`, `excessQuantityPermitted` |

**Phát biểu:** Là **Quản lý kho**, tôi muốn khai báo mặt hàng cùng các thuộc tính điều khiển nghiệp vụ, để hệ thống tự áp dụng đúng quy tắc QC, thứ tự xuất và cảnh báo cho từng mặt hàng.

**Định nghĩa màn hình**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra / Ý nghĩa | Sửa được |
|---|---|---|---|---|---|
| Mã item | Text ≤ 50 | ✔ | — | Duy nhất | Không sau khi tạo |
| Tên | Text ≤ 200 | ✔ | — | — | ✔ |
| Loại item | NVL / BTP / TP / Vật tư / Khác | ✔ | NVL | — | ✔ |
| **ĐVT cơ sở** *(v0.2)* | Chọn từ danh mục ĐVT | ✔ | — | ĐVT lưu tồn và trên kiện (R-08). ĐVT quy đổi khai ở US-016 | **Khóa khi đã có giao dịch** (R-02) |
| Nhóm hàng *(v0.2)* | Chọn (US-015) | ✔ | Nhóm "Chưa phân loại" | Chỉ chọn nhóm lá | ✔ |
| Mã vạch *(v0.2)* | Text ≤ 50, nhiều giá trị | | — | Duy nhất; mỗi mã vạch gắn với một ĐVT của item | ✔ |
| Thuế suất VAT *(v0.2)* | Chọn | ✔ | Theo US-008 | Dùng làm mặc định trên PO, đơn bán | ✔ |
| Giá mua mặc định *(v0.2)* | Tiền ≥ 0, theo ĐVT cơ sở | | — | Gợi ý trên PO | ✔ |
| Giá bán mặc định *(v0.2)* | Tiền ≥ 0, theo ĐVT cơ sở | | — | Dùng khi không bảng giá nào áp dụng (US-112) | ✔ |
| Giá bán tối thiểu *(v0.2)* | Tiền ≥ 0, theo ĐVT cơ sở | | — | Bán thấp hơn cần quyền đặc biệt hoặc duyệt (US-121) | ✔ |
| Được bán *(v0.2)* | Có / Không | ✔ | Có | Không → không chọn được trên đơn bán | ✔ |
| Chiến lược xuất | FIFO / FEFO / LIFO | ✔ | FIFO | Quyết định thứ tự gợi ý kiện (BR-08) | ✔ |
| Quản lý hạn dùng | Có / Không | ✔ | Không | Nếu Có thì HSD bắt buộc khi nhập. FEFO yêu cầu Có | ✔ |
| Yêu cầu kiểm tra QC khi nhập | Có / Không | ✔ | Không | Có → kiện nhập vào ở `QC PENDING`, ngược lại `EXEMPTED` | ✔ |
| Cho phép xuất dư | Có / Không | ✔ | Không | Cho soạn vượt số yêu cầu (BR-09) | ✔ |
| Dung sai nhập vượt PO (%) *(v0.4)* | Số 0–100 | ✔ | 0 | SL nhận lũy kế tối đa = SL PO × (1 + dung sai) (US-030, Q-05) | ✔ |
| Tồn an toàn, Min, Max **theo kho** *(v0.4)* | Bảng: Kho · Tồn an toàn · Min · Max (số ≥ 0) | | Trống = không cảnh báo | Min ≤ Max; mỗi kho một dòng. Cảnh báo theo item × kho (US-101, Q-17) | ✔ |
| Theo dõi hai ĐVT *(v0.4)* | Có / Không | ✔ | Không | Có → khai ở US-017 | Khóa khi đã có giao dịch |
| Số ngày cảnh báo trước hạn | Số nguyên ≥ 0 | | Theo cấu hình chung | Ghi đè cấu hình chung (US-100) | ✔ |
| Trạng thái | Hoạt động / Ngừng | ✔ | Hoạt động | — | ✔ |

**Acceptance criteria**

1. *Given* đủ trường hợp lệ, *When* lưu, *Then* item được tạo và dùng được ngay trong PO và phiếu nhập.
2. *Given* chọn chiến lược FEFO nhưng "Quản lý hạn dùng = Không", *When* lưu, *Then* báo "FEFO yêu cầu quản lý hạn dùng".
3. *Given* item đã có ít nhất một giao dịch kho, *When* sửa ĐVT, *Then* trường bị khóa, kèm chú thích lý do.
4. *Given* Min > Max ở bất kỳ dòng kho nào, *When* lưu, *Then* báo lỗi tại dòng đó.
5. *Given* đổi "Yêu cầu QC" từ Không sang Có, *Then* chỉ áp dụng cho kiện nhập sau thời điểm đổi; kiện đã có giữ nguyên trạng thái QC.
6. *Given* item bị ngừng, *Then* không chọn được trong chứng từ mới, nhưng vẫn tra cứu tồn và xuất được hàng còn lại.
7. Import danh sách item từ Excel là ngoài phạm vi MVP (C1.5, R2). MVP chỉ nhập từng item trên form.
8. *(v0.2)* Giá mặc định nhập theo ĐVT cơ sở; khi dùng ĐVT khác, giá được quy đổi theo hệ số ở US-016.
9. *(v0.2)* Quét mã vạch ở mọi ô chọn item (PO, đơn bán, soạn) thì chọn đúng item **và** đúng ĐVT gắn với mã vạch đó.

**Câu hỏi mở:** ~~Có cần nhiều mã vạch cho một item không?~~ *v0.2 — đề xuất:* hỗ trợ nhiều mã vạch, mỗi mã gắn một ĐVT (cần PO xác nhận). Mã hàng của NCC cho một item: chưa cần (R2).

---

## US-013 — Quản lý Nhà cung cấp

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: PUR · Should / S |
| Phụ thuộc | — |
| Truy vết | C1.3 · `VendorClient` |

**Phát biểu:** Là **Nhân viên mua hàng**, tôi muốn quản lý danh sách nhà cung cấp, để chọn NCC khi lập PO và truy được kiện hàng đến từ NCC nào.

**Trường:** Mã (bắt buộc, duy nhất), Tên (bắt buộc), Mã số thuế, Địa chỉ, Người liên hệ, Điện thoại, Email, Trạng thái. *v0.2:* **Số ngày được nợ** (mặc định 0 — dùng tính hạn thanh toán ở US-142), Tiền tệ giao dịch (mặc định theo US-008), Tài khoản ngân hàng của NCC (in trên phiếu chi/ủy nhiệm chi).

**Acceptance criteria**

1. Tạo, sửa, ngừng hoạt động NCC. Trùng mã thì báo lỗi.
2. NCC bị ngừng không chọn được trong PO mới; PO cũ vẫn hiển thị đúng.
3. Từ màn NCC xem được danh sách PO của NCC đó.
4. Mã số thuế, nếu nhập, chỉ gồm 10 hoặc 13 chữ số (định dạng VN). *Assumption.*
5. *(v0.2)* Từ màn NCC xem được công nợ phải trả hiện tại và danh sách hóa đơn mua còn nợ (US-144).

---

## US-014 — Quản lý mã lý do

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: ADM · Should / S |
| Phụ thuộc | — |
| Truy vết | C1.4 · R-03 (quy tắc mới, hệ thống cũ dùng ghi chú tự do) |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn quản lý danh mục lý do theo nhóm, để các thao tác điều chỉnh/hủy/từ chối được thống kê theo nguyên nhân.

**Acceptance criteria**

1. Trường: Mã, Tên, Nhóm (Hủy kiện, Từ chối duyệt, Điều chỉnh kiểm kê, Thất lạc, Xuất kho, Hoàn tất thiếu), Trạng thái. *v0.2 thêm nhóm:* Trả hàng bán (US-124), Giao hàng thất bại (US-133), Đóng đơn bán (US-120), Hủy chứng từ tài chính (US-141, US-143), Mở khóa sổ (US-153).
2. Ở mọi thao tác yêu cầu lý do, danh sách chỉ hiển thị lý do thuộc nhóm tương ứng.
3. Lý do "Khác" có sẵn trong mỗi nhóm; khi chọn "Khác" thì ghi chú bắt buộc.
4. Lý do đã dùng chỉ ngừng hoạt động được, không xóa được.
5. Có bộ lý do mặc định khi cài đặt (PO duyệt danh sách).

---

## US-015 — Nhóm hàng dạng cây *(v0.2)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: ADM, WHM · Must / S |
| Phụ thuộc | — |
| Truy vết | C1.7 · F-38 · yêu cầu "Cấu hình sản phẩm: nhóm hàng" |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn phân loại mặt hàng theo cây nhóm hàng, để lọc báo cáo theo nhóm, đặt giá và chiết khấu theo nhóm, và tạo item mới nhanh hơn nhờ thuộc tính mặc định của nhóm.

**Định nghĩa màn hình — dạng cây, bên phải là form**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Mã nhóm | Text ≤ 30 | ✔ | Duy nhất, không sửa sau khi tạo |
| Tên nhóm | Text ≤ 100 | ✔ | — |
| Nhóm cha | Chọn | | Tối đa 5 cấp |
| Mặc định cho item mới | Chiến lược xuất, Quản lý hạn dùng, Yêu cầu QC, Thuế suất VAT | | Chỉ là gợi ý khi tạo item |
| Trạng thái | Hoạt động / Ngừng | ✔ | — |

**Acceptance criteria**

1. Tạo, sửa, di chuyển nhóm trong cây (kéo thả hoặc đổi nhóm cha). Không tạo được vòng (nhóm làm cha của chính tổ tiên nó).
2. Item chỉ gán vào **nhóm lá**. Nhóm đang có item thì không thêm được nhóm con, trừ khi chuyển hết item sang nhóm khác.
3. Tạo item trong một nhóm thì form item điền sẵn các thuộc tính mặc định của nhóm (lấy từ nhóm gần nhất có khai báo); người dùng sửa được.
4. Không ngừng được nhóm còn item đang hoạt động; thông báo "Nhóm còn N item đang hoạt động".
5. Mọi màn tồn kho, NXT, doanh số, công nợ theo item đều có bộ lọc nhóm hàng; chọn nhóm cha thì gồm mọi nhóm con.
6. Có sẵn nhóm "Chưa phân loại" khi khởi tạo hệ thống (US-007); nhóm này không ngừng được.
7. Sửa thuộc tính mặc định của nhóm **không** làm đổi item đã có.

---

## US-016 — Đơn vị tính & quy đổi *(v0.2)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: ADM, WHM · Must / M |
| Phụ thuộc | US-012 |
| Truy vết | C1.8 · F-38 · DC-03 · R-08, R-09 · thay giả định A-03 |

**Phát biểu:** Là **Quản trị hệ thống**, tôi muốn khai báo các đơn vị tính và hệ số quy đổi cho từng mặt hàng, để mua theo thùng, bán theo hộp mà tồn kho vẫn đúng.

**Mô hình**
- **Danh mục ĐVT** dùng chung toàn hệ thống. Mỗi ĐVT có *số chữ số thập phân cho phép*: 0 cho ĐVT đếm (Cái, Hộp, Thùng); tối đa 3 cho ĐVT đo (Kg, Lít, Mét).
- **ĐVT của item:** mỗi item có một **ĐVT cơ sở** (US-012) và không hoặc nhiều **ĐVT quy đổi**: `1 [ĐVT quy đổi] = hệ số × [ĐVT cơ sở]`.
- **Tồn kho, số lượng trên kiện, sổ giao dịch, giá vốn** luôn tính theo ĐVT cơ sở (R-08). Chứng từ lưu: ĐVT giao dịch, SL theo ĐVT đó, **hệ số tại thời điểm lập**, và SL quy về cơ sở.

**Ví dụ:** Item *Sữa tươi 180 ml*, ĐVT cơ sở **Hộp**. Lốc = 4 Hộp, Thùng = 48 Hộp. Mua 10 Thùng thì tồn tăng 480 Hộp. Bán 3 Lốc thì tồn giảm 12 Hộp.

**Định nghĩa màn hình — tab "Đơn vị tính" trên item**

| Cột | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| ĐVT | Chọn từ danh mục | ✔ | Không trùng trong item; khác ĐVT cơ sở |
| Hệ số quy đổi | Số > 0, tối đa 6 chữ số thập phân | ✔ | Dòng ĐVT cơ sở luôn = 1, chỉ đọc |
| Mã vạch | Text | | Duy nhất (US-012) |
| Dùng khi mua | Có / Không | ✔ | — |
| Dùng khi bán | Có / Không | ✔ | — |
| Mặc định khi mua / khi bán | Chọn một dòng cho mỗi loại | | Phải là dòng được phép dùng cho loại đó |
| Trạng thái | Hoạt động / Ngừng | ✔ | — |

**Acceptance criteria**

1. **Quy đổi trên chứng từ** — *Given* item có Thùng = 48 Hộp, *When* nhập dòng PO 10 Thùng, *Then* dòng hiển thị "10 Thùng (= 480 Hộp)" và mọi số còn phải nhận, tồn, sổ giao dịch tính theo 480 Hộp.
2. **Giá theo ĐVT** — Đơn giá trên chứng từ là giá của ĐVT giao dịch. Đơn giá quy về cơ sở = đơn giá ÷ hệ số, dùng cho giá vốn (US-150). Gợi ý giá mặc định theo ĐVT = giá cơ sở × hệ số.
3. **Không lẻ ĐVT đếm** — *Given* ĐVT cơ sở Hộp có 0 chữ số thập phân, *When* nhập 0,3 Thùng (= 14,4 Hộp), *Then* báo "Số lượng quy đổi phải là số nguyên Hộp". Nhập SL theo ĐVT giao dịch cũng phải tuân số thập phân của ĐVT đó.
4. **Khóa hệ số** — *Given* ĐVT Thùng đã xuất hiện trên ít nhất một chứng từ, *When* sửa hệ số, *Then* trường bị khóa với chú thích "Đã dùng trên chứng từ" (R-09). Muốn đổi thì ngừng dòng cũ và thêm ĐVT mới.
5. **Ngừng ĐVT** — ĐVT bị ngừng không chọn được trên chứng từ mới; chứng từ cũ vẫn hiển thị đúng.
6. **Lọc theo mục đích** — Màn PO chỉ cho chọn ĐVT *Dùng khi mua*; đơn bán chỉ cho chọn ĐVT *Dùng khi bán*.
7. **Xem tồn theo ĐVT** — Màn tồn kho (US-090) và ô "Tồn khả dụng" trên đơn bán có tùy chọn hiển thị theo ĐVT khác; giá trị hiển thị = SL cơ sở ÷ hệ số, làm tròn xuống theo số thập phân của ĐVT, kèm phần lẻ. Ví dụ "500 Hộp = 10 Thùng + 20 Hộp".
8. **Kiện khi nhập** — Ở phiếu nhập (US-030), nút *Chia kiện theo ĐVT nhập* gợi ý mỗi kiện = 1 ĐVT giao dịch. Ví dụ 10 Thùng → 10 kiện × 48 Hộp. Người dùng vẫn chia tay được.
9. **Danh mục ĐVT** — Tạo, sửa tên, ngừng ĐVT. Không sửa được *số thập phân cho phép* của ĐVT đã dùng. Có sẵn bộ ĐVT thường dùng khi khởi tạo hệ thống (US-007).

10. **Quy đổi ĐVT chung** *(v0.4, Q-32)* — Danh mục ĐVT có thêm *Nhóm đo* (Khối lượng, Thể tích, Chiều dài) và *Hệ số chuẩn* trong nhóm (ví dụ kg = 1, g = 0,001, tấn = 1.000). Item có ĐVT cơ sở thuộc một nhóm đo thì **tự dùng được mọi ĐVT cùng nhóm** mà không phải khai từng item; quy đổi theo hệ số chuẩn. Item vẫn khai được ĐVT riêng (ví dụ Bao = 25 kg) như AC 1–9.

**Ngoài phạm vi:** quy đổi giữa hai nhóm đo khác nhau (ví dụ lít ↔ kg theo tỷ trọng). Theo dõi hai ĐVT song song: xem **US-017**.

---

## US-017 — Theo dõi hai ĐVT song song (catch weight) *(v0.4)*

| Thuộc tính | Giá trị |
|---|---|
| Epic | E02 · Vai trò: ADM (cấu hình), WHK (nhập/xuất), SAL (bán) · Must / **L** |
| Phụ thuộc | US-012, US-016 |
| Truy vết | C1.10 · F-55 · Q-32 (khách hàng xác nhận cần) |

**Phát biểu:** Là **Quản lý kho**, tôi muốn theo dõi đồng thời số lượng đếm và trọng lượng thực tế của hàng có trọng lượng không đồng đều (ví dụ thịt, cá, cuộn thép), để tồn kho đúng cả về số con/cuộn lẫn số kg, và bán, tính giá theo kg thực tế.

**Mô hình**
- Item bật *Theo dõi hai ĐVT* có: **ĐVT chính** = ĐVT cơ sở (đếm, ví dụ Con/Cuộn) và **ĐVT phụ** (đo, ví dụ Kg), cùng **trọng lượng chuẩn** trên một ĐVT chính (ước tính) và **dung sai %**.
- **ĐVT tính giá**: chọn ĐVT chính hoặc ĐVT phụ. Đơn giá bán, giá mua, giá vốn bình quân (E16) tính theo ĐVT tính giá.
- Mỗi kiện lưu **cả hai số lượng**: SL chính và SL phụ **thực tế**. Mọi giao dịch kho ghi cả hai.

**Ví dụ:** Item *Cá hồi nguyên con*, ĐVT chính Con, ĐVT phụ Kg, trọng lượng chuẩn 4 kg/con, dung sai 25%, ĐVT tính giá Kg. Nhập kiện 10 con cân được 41,6 kg. Đơn bán 3 con giá 300.000 đ/kg; soạn 3 con cân 12,3 kg → giao 3 con / 12,3 kg, thành tiền 3.690.000 đ.

**Định nghĩa màn hình — tab "Hai ĐVT" trên item**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| ĐVT phụ | Chọn từ danh mục ĐVT | ✔ | Khác nhóm với ĐVT chính |
| Trọng lượng chuẩn / 1 ĐVT chính | Số > 0 | ✔ | Dùng để gợi ý và kiểm tra dung sai |
| Dung sai (%) | 0–100 | ✔ | Mặc định 20 |
| ĐVT tính giá | ĐVT chính / ĐVT phụ | ✔ | Khóa khi đã có giao dịch |

**Acceptance criteria**

1. **Nhập kho** — Phiếu nhập (US-030) và quét nhận (US-033) bắt buộc nhập **SL phụ thực tế** cho từng kiện (cân). SL phụ lệch khỏi SL chính × trọng lượng chuẩn quá dung sai → cảnh báo, yêu cầu xác nhận.
2. **Tem kiện** — In cả hai số lượng, ví dụ "10 Con / 41,6 Kg".
3. **Xuất nguyên kiện** — Soạn/xuất cả kiện thì lấy luôn SL phụ của kiện.
4. **Xuất một phần** — Soạn một phần kiện (D-05): nhập SL chính và **SL phụ thực tế cân được** của phần soạn; kiện con nhận hai số này, kiện mẹ giữ phần còn lại của cả hai. SL phụ còn lại của kiện mẹ không được âm.
5. **Đơn bán** — Đặt hàng theo ĐVT chính (hoặc ĐVT phụ ước tính). Nếu ĐVT tính giá là ĐVT phụ thì thành tiền trên đơn là **ước tính** (SL × trọng lượng chuẩn × đơn giá), ghi rõ "Tạm tính". Thành tiền chính thức trên phiếu giao và hóa đơn tính theo **SL phụ thực tế đã giao**.
6. **Giá vốn** — Giá vốn bình quân và giá trị xuất tính theo ĐVT tính giá (E16), dùng SL thực tế của giao dịch.
7. **Kiểm kê** — Đếm cả hai số lượng; chênh lệch được điều chỉnh độc lập cho từng ĐVT (US-084).
8. **Báo cáo** — Tồn kho, lịch sử giao dịch, NXT hiển thị cả SL chính và SL phụ (E10).
9. **Khóa cấu hình** — Không tắt được *Theo dõi hai ĐVT*, không đổi ĐVT phụ và ĐVT tính giá khi item đã có giao dịch.

**Ngoài phạm vi:** kết nối cân điện tử trực tiếp (nhập tay số cân trong R1), nhãn có mã vạch chứa trọng lượng (GS1 variable weight).
