# E04 — Nhập kho

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Nguồn hệ thống cũ: `GoodsReceiptServiceImpl`, `LotServiceImpl` (`confirm-receive`, `cancel-lot`), entity `GoodsReceipt`, `OriginalLot`, `Lot`, `OnHandBalance`, `TransactionHistory`. Độ tin cậy: **Confirmed** trừ khi ghi khác.
> Trạng thái kiện dùng mô hình 2 trục theo **D-01** (Vòng đời + QC).

## Cập nhật v0.4 — theo câu trả lời của khách hàng

> Khách hàng đã trả lời toàn bộ câu hỏi mở (README §6). Các dòng dưới đây **thay cho** giả định / câu hỏi mở tương ứng trong story.

| Story | Quyết định & thay đổi | Câu hỏi |
|---|---|---|
| US-030 | **Serial:** hệ thống tự sinh theo mẫu ở US-003; nếu hàng có sẵn mã của NCC thì cho **quét/nhập mã NCC làm serial** (vẫn kiểm tra trùng toàn hệ thống). Bỏ cách nhập tay tự do như hệ thống cũ. | Q-06 |
| US-030 | **Nhập vượt PO:** cho phép trong **dung sai % của item** (trường mới ở US-012, mặc định 0%). SL nhận lũy kế > SL PO × (1 + dung sai) thì chặn, thông báo nêu rõ SL tối đa được nhận. | Q-05 |
| US-032, US-035 | **Máy in:** in trực tiếp ra **máy in nhiệt** (khổ tem cấu hình, mặc định 50×30 mm) và luôn có **bản PDF A4 nhiều tem** để in dự phòng bằng máy in văn phòng. | Q-04 |
| US-033 | D-01 (trạng thái 2 trục) **đã duyệt** — story hết vướng. | Q-02 |
| US-036 | File tồn đầu kỳ có cột **Trạng thái QC** tùy chọn (`PASSED` / `PENDING` / `FAILED` / `EXEMPTED`); **để trống = `PASSED`**. Hệ thống cung cấp file mẫu Excel. | Q-07 |

## Cập nhật v0.2 — ảnh hưởng từ quyết định của khách hàng

> Áp dụng **thay cho** nội dung tương ứng bên dưới khi mâu thuẫn. Căn cứ: DC-01…DC-08 (Product Brief §0), D-06…D-10, CA-11…CA-13 (README).

| Story | Thay đổi | Căn cứ |
|---|---|---|
| US-030 | Dòng phiếu nhập dùng **ĐVT của dòng PO**; kiện luôn lưu SL theo **ĐVT cơ sở** (R-08). Thêm nút *Chia kiện theo ĐVT nhập* (US-016 AC 8). Kiểm tra vượt SL PO so sánh theo SL quy về ĐVT cơ sở. | DC-03, R-08 |
| US-031 | Loại *Khác* bắt buộc **đơn giá** (mặc định giá BQ hiện tại, US-150 AC 2). Hàng bán bị trả lại **không** lập qua story này mà qua US-124. | DC-04 |
| US-032 | Tem kiện in SL theo ĐVT cơ sở kèm quy đổi nếu chẵn, ví dụ "48 Hộp (= 1 Thùng)". | DC-03 |
| US-033 | Quét nhận ghi **đơn giá vốn tạm tính** và cập nhật **giá BQ** (US-150 AC 1, US-151). Tồn khả dụng mới kích hoạt **giữ thêm hàng** cho đơn bán đang chờ (US-122 AC 3). Vị trí quét nhận phải là loại *Lưu trữ* hoặc *Nhận hàng*. | DC-04, DC-06 |
| US-036 | File tồn đầu kỳ thêm cột **Đơn giá vốn** (bắt buộc) và cho phép **ĐVT quy đổi** (hệ thống quy về ĐVT cơ sở). Ngày giao dịch tồn đầu kỳ = ngày liền trước *Ngày bắt đầu sử dụng* (US-008). | DC-03, DC-04 |


## Vòng đời phiếu nhập & kiện

```mermaid
stateDiagram-v2
    [*] --> INPUTTING: Tạo / sửa
    INPUTTING --> LABELLING: Chuyển In tem
    INPUTTING --> VOID: Hủy phiếu
    LABELLING --> FINISHED: Không còn kiện LABELLING
```

| Phiếu nhập | Vòng đời kiện | QC kiện |
|---|---|---|
| `INPUTTING` | `DRAFT` | — |
| `LABELLING` | `LABELLING` (chưa quét) / `ACTIVE` (đã quét) / `CANCELLED` | `PENDING` hoặc `EXEMPTED` sau khi quét |
| `FINISHED` | `ACTIVE` / `CANCELLED` | như trên |
| `VOID` | `VOID` | — |

## Luồng tổng quát

```mermaid
sequenceDiagram
    actor WHK as Thủ kho
    participant GR as Phiếu nhập
    participant PO as PO
    participant LOT as Kiện
    participant INV as Tồn & Sổ giao dịch
    WHK->>GR: US-030 Tạo phiếu, khai lô gốc + kiện
    GR->>PO: Trừ "còn phải nhận"
    WHK->>GR: US-032 Chuyển In tem, in tem QR
    GR->>PO: APPROVED → IN_PROGRESS
    WHK->>LOT: US-033 Quét vị trí + serial
    LOT->>INV: Tạo tồn, ghi NK
    GR->>GR: Hết kiện LABELLING → FINISHED
    opt Sai sót
      WHK->>LOT: US-034 Hủy kiện → hoàn PO, ghi XK hủy
    end
```

---

## US-030 — Lập phiếu nhập theo PO

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 Nhập kho |
| Vai trò | WHK |
| Ưu tiên / Cỡ | Must / **L** |
| Phụ thuộc | US-010, US-012, US-020/022 · **Q-05, Q-06** |
| Truy vết | C3.1 · F-05 · BR-05 · Mã lỗi hệ thống cũ: `SERIAL_NUMBER_DUPLICATED`, `ORIGINAL_SERIAL_NUMBER_DUPLICATED`, `WAREHOUSE_INVALID_QUANTITY`, `WAREHOUSE_NOT_ENOUGH_QUANTITY`, `GOODS_RECEIPT_WAREHOUSE_IS_REQUIRED` |
| Trạng thái | Draft |

**Phát biểu:** Là **Thủ kho**, tôi muốn lập phiếu nhập theo PO, khai báo lô gốc của NSX/NCC và chia lô gốc thành các kiện, để mỗi kiện hàng về có danh tính riêng và đối chiếu được với đơn đặt hàng.

**Giả định:**
- Serial kiện mặc định do hệ thống sinh theo mẫu `<số lô gốc>-<số thứ tự 3 chữ số>`; cho quét/nhập mã NCC làm serial thay thế (Q-06, v0.4).
- Không cho nhập vượt "còn phải nhận" — *v0.4:* cho vượt trong dung sai % của item (Q-05).

**Điều kiện tiên quyết:** PO ở `APPROVED` hoặc `IN_PROGRESS`, còn ít nhất một dòng có "còn phải nhận" > 0. WHK có quyền với kho nhận.

**Luồng:**
1. Chọn nguồn **PO**, chọn PO. Hệ thống hiển thị các dòng còn phải nhận.
2. Chọn kho nhận.
3. Với mỗi item: thêm một hoặc nhiều **lô gốc**.
4. Với mỗi lô gốc: tạo **kiện**, bằng một trong hai cách:
   - (a) Nhập "số kiện × SL mỗi kiện" để sinh hàng loạt; kiện cuối nhận phần lẻ.
   - (b) Thêm từng kiện.
5. Bấm *Lưu* (`INPUTTING`) hoặc *Lưu & In tem* (chuyển sang US-032).

**Định nghĩa màn hình — Đầu phiếu**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra | Sửa được khi `INPUTTING` |
|---|---|---|---|---|---|
| Mã phiếu | Chỉ đọc | — | Tự sinh | — | Không |
| Nguồn nhập | PO / Khác (US-031) | ✔ | PO | — | Không sau khi lưu |
| PO | Chọn | ✔ (nguồn PO) | — | PO `APPROVED/IN_PROGRESS` | Không sau khi lưu |
| NCC | Chỉ đọc | — | Từ PO | — | — |
| Kho nhận | Chọn | ✔ | Kho mặc định của WHK | Kho thuộc quyền WHK, đang hoạt động | ✔ |
| Ngày nhập | Ngày giờ | ✔ | Hiện tại | Không ở tương lai | ✔ |
| Diễn giải | Text ≤ 500 | | — | — | ✔ |

**Định nghĩa màn hình — Lô gốc** (lưới lồng theo item)

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Item | Chọn từ dòng PO | ✔ | Thuộc PO |
| Số lô gốc | Text ≤ 50 | ✔ | **Duy nhất** trong phiếu và CSDL đối với item khác: một số lô gốc chỉ thuộc một item |
| Số lô của NCC (external) | Text | | — |
| Ngày sản xuất | Ngày | | ≤ hôm nay |
| Ngày đóng gói | Ngày | | ≥ Ngày SX |
| Hạn sử dụng | Ngày | ✔ nếu item quản lý HSD | > Ngày SX. Nếu đã hết hạn: cảnh báo, cần xác nhận |
| Ngày tái kiểm | Ngày | | ≤ HSD |
| Nhà sản xuất / Nước SX | Text | | — |
| Số đăng ký | Text | | — |
| Quy cách đóng gói | Text | | — |

**Định nghĩa màn hình — Kiện**

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| Serial | Text ≤ 60 | ✔ | Tự sinh; **duy nhất** trong phiếu và toàn CSDL; không rỗng |
| Số lượng | Số > 0 | ✔ | 3 chữ số thập phân |
| Khối lượng tịnh / tổng | Số ≥ 0 | | Tổng ≥ tịnh |

**Acceptance criteria**

1. **Lưu hợp lệ** — *Given* PO dòng X còn 100, WHK khai lô gốc L1 gồm 4 kiện × 25, *When* lưu, *Then* phiếu ở `INPUTTING`, 4 kiện `DRAFT`, "còn phải nhận" của X = 0 (US-023).
2. **Sinh kiện hàng loạt** — *Given* nhập 3 kiện × 40 cho tổng 110, *Then* sinh 3 kiện 40/40/30 và hiển thị tổng 110.
3. **Vượt PO** — *Given* dòng X còn 100, *When* tổng kiện của X trên phiếu = 100,001, *Then* báo "Item X vượt số lượng còn phải nhận (100)" và không lưu.
4. **Số lượng ≤ 0** — Kiện có SL 0 hoặc âm thì báo lỗi tại kiện.
5. **Trùng serial trong phiếu** — Hai kiện cùng serial thì báo "Serial … bị trùng" ở cả hai dòng.
6. **Trùng serial với CSDL** — Serial đã tồn tại (kể cả kiện đã hủy) thì báo "Serial … đã tồn tại".
7. **Số lô gốc của item khác** — *Given* số lô "L-2026" đã thuộc item Y, *When* khai cho item X, *Then* báo lỗi.
8. **Số lô gốc đã có cho cùng item** — *Given* "L-2026" đã thuộc item X (đợt giao trước), *Then* cho phép, gắn vào lô gốc có sẵn, và tự điền thông tin lô gốc (HSD…) ở dạng chỉ đọc. *Inferred — cần xác nhận.*
9. **Thiếu HSD** — Item quản lý HSD mà không nhập HSD thì báo lỗi bắt buộc.
10. **Hàng đã hết hạn** — HSD < hôm nay thì hiển thị cảnh báo; WHK phải tick "Xác nhận nhận hàng hết hạn" mới lưu được.
11. **Thiếu kho** — Không chọn kho nhận thì báo lỗi bắt buộc.
12. **Sửa phiếu** — Phiếu `INPUTTING` sửa được mọi trường (trừ nguồn/PO); số "còn phải nhận" được tính lại theo chênh lệch.
13. **Hủy phiếu** — Phiếu `INPUTTING` hủy được (kèm lý do): phiếu và kiện → `VOID`, hoàn "còn phải nhận". Không có tồn hay giao dịch kho nào được tạo.
14. **Lưu & In tem** — thực hiện lưu rồi chạy US-032 trong cùng thao tác; lỗi ở bước nào thì không thay đổi gì.
15. **Phân quyền** — WHK không có quyền với kho thì không thấy kho đó trong danh sách chọn.

**Ngoài phạm vi:** nhập theo Lệnh sản xuất (R3), nhập một phần dòng PO trên nhiều kho trong cùng phiếu, đính kèm chứng từ NCC (COA, hóa đơn) — *Open*.

**NFR:** Phiếu 500 kiện lưu trong < 3 giây.

---

## US-031 — Lập phiếu nhập không theo PO

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHK · Should / S |
| Phụ thuộc | US-030 |
| Truy vết | C3.6 · `OrderSourceEnum` (Miscellaneous…) |

**Phát biểu:** Là **Thủ kho**, tôi muốn lập phiếu nhập không gắn PO (hàng trả về, hàng tặng, nhập khác), để mọi hàng vào kho đều có danh tính và có ghi sổ.

**Acceptance criteria**

1. Nguồn nhập = **Khác**, bắt buộc chọn *Loại nhập khác*: Hàng trả về / Hàng mẫu, tặng / Khác. Loại "Khác" bắt buộc diễn giải.
2. Chọn item tự do (item đang hoạt động); NCC không bắt buộc.
3. Áp dụng mọi quy tắc lô gốc, kiện, serial, HSD của US-030 (AC 4–11), trừ các quy tắc liên quan PO.
4. Sổ giao dịch ghi hành động tương ứng loại nhập (ví dụ `GOODS_RECEIPT / RETURN`), không ghi `PURCHASE_ORDER`.
5. Cần quyền riêng "Nhập không theo PO" (mặc định gán cho WHM, không gán cho WHK). *Assumption* — kiểm soát rủi ro nhập khống.

---

## US-032 — Chuyển In tem và in tem QR kiện

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHK · Must / M |
| Phụ thuộc | US-030 · **Q-04** |
| Truy vết | C3.2 · F-06 · BR-04 · `STOCKTAKING_ORDER_IN_PROGRESS_FOR_WAREHOUSE`, `INVALID_GOOD_RECEIPT_STATUS` |

**Phát biểu:** Là **Thủ kho**, tôi muốn chốt phiếu nhập và in tem QR cho từng kiện, để dán lên hàng và quét được ở mọi bước sau.

**Acceptance criteria**

1. **Chuyển In tem** — *Given* phiếu `INPUTTING` hợp lệ, *When* bấm *In tem*, *Then* phiếu → `LABELLING`, mọi kiện → `LABELLING`, phiếu không sửa được nữa.
2. **PO bắt đầu nhận** — *Given* PO nguồn đang `APPROVED`, *Then* PO → `IN_PROGRESS`.
3. **Kho đang kiểm kê** — *Given* kho nhận đang có lệnh kiểm kê `IN_PROGRESS`, *When* chuyển In tem, *Then* từ chối với thông báo "Kho K đang kiểm kê (Lệnh KK-…)" và phiếu giữ nguyên `INPUTTING`.
4. **Sai trạng thái** — Phiếu không ở `INPUTTING` thì báo lỗi trạng thái (CA-06).
5. **Nội dung tem** (Q-04 đã trả lời: in máy in nhiệt + PDF A4): QR chứa serial; chữ hiển thị gồm serial, mã + tên item, số lô gốc, SL + ĐVT, HSD, ngày nhập, mã phiếu.
6. **In** — In tất cả hoặc chọn một số kiện. Hệ thống tạo file PDF theo khổ tem cấu hình.
7. Phiếu ở `LABELLING` vẫn in lại được tem (xem US-035).

---

## US-033 — Quét nhận kiện vào vị trí

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHK (PDA) · Must / **L** |
| Phụ thuộc | US-032, US-010 · **Q-02 (D-01)** |
| Truy vết | C3.3 · F-07 · BR-01, BR-06 · `/lot/confirm-receive` · Giao dịch `GOODS_RECEIPT / PURCHASE_ORDER` |
| Ghi chú | **Nút cổ chai của MVP** — mọi epic sau cần tồn kho từ story này |

**Phát biểu:** Là **Thủ kho**, tôi muốn quét vị trí rồi quét các kiện đã dán tem, để xác nhận hàng đã lên kệ, và từ thời điểm đó hàng được tính vào tồn kho.

**Luồng (PDA):**
1. Mở *Nhận hàng nhập kho* và quét QR vị trí (US-011), hoặc chọn từ danh sách.
2. Quét lần lượt serial các kiện. Mỗi lần quét, hệ thống kiểm tra ngay và hiển thị kết quả.
3. Danh sách kiện đã quét hiển thị dưới màn hình; có thể bỏ một kiện khỏi danh sách trước khi xác nhận.
4. Bấm *Xác nhận*. Hệ thống ghi nhận toàn bộ danh sách trong một giao dịch.
5. Đổi vị trí rồi lặp lại cho các kiện khác.

**Định nghĩa màn hình PDA**

| Thành phần | Mô tả |
|---|---|
| Vị trí hiện tại | Mã + tên, nút đổi vị trí |
| Ô quét | Luôn focus (CA-09) |
| Thông tin phiếu | Hiện khi quét kiện đầu tiên: mã phiếu, đã nhận x / tổng y kiện |
| Danh sách đã quét | Serial, item, SL; vuốt để bỏ |
| Nút | *Xác nhận (n)*, *Hủy bỏ danh sách* |

**Acceptance criteria**

1. **Nhận thành công** — *Given* kiện ở `LABELLING` thuộc phiếu `LABELLING`, *When* quét tại vị trí V và xác nhận, *Then* với mỗi kiện:
   - Vòng đời → `ACTIVE`.
   - Vị trí = V; vị trí ban đầu = V.
   - Ghi người quét và thời điểm quét.
   - `remainQuantity` = SL kiện.
   - Có một dòng tồn kho.
   - Có một dòng sổ giao dịch `GOODS_RECEIPT / PURCHASE_ORDER`, nhập = SL, kèm kho/vị trí/item/kiện.
2. **Trạng thái QC** — Item "Yêu cầu QC = Có" thì QC → `PENDING`; ngược lại `EXEMPTED`.
3. **Hoàn tất phiếu** — *Given* sau xác nhận không còn kiện `LABELLING` nào trong phiếu (kiện đã hủy không tính), *Then* phiếu → `FINISHED`, gửi thông báo "Hoàn tất nhập kho" cho WHM, và cho QA nếu có kiện `PENDING`.
4. **PO hoàn tất** — Nếu mọi dòng PO có "còn phải nhận" = 0, *Then* PO → `COMPLETED` (US-023).
5. **Serial không tồn tại** — báo lỗi "Không tìm thấy serial", tín hiệu lỗi, không thêm vào danh sách.
6. **Kiện đã nhận** — Kiện đã `ACTIVE` thì báo "Kiện đã được nhận tại vị trí … lúc …".
7. **Kiện đã hủy / phiếu chưa In tem** — báo lỗi theo trạng thái thực tế (`CANCELLED` / `DRAFT` / `VOID`).
8. **Quét trùng trong danh sách** — Quét lại kiện đã có trong danh sách thì báo "Đã quét", không thêm lần nữa.
9. **Khác kho** — Vị trí V không thuộc kho nhận của phiếu thì báo "Vị trí không thuộc kho nhận K".
10. **Kho đang kiểm kê** — Kho nhận đang kiểm kê thì từ chối xác nhận. *Mới — hệ thống cũ chỉ chặn ở bước In tem.*
11. **Nhiều phiếu trong một lần quét** — Cho phép quét kiện của nhiều phiếu nhập khác nhau trong cùng danh sách, miễn cùng kho. *Inferred — hệ thống cũ cho phép, cần xác nhận.*
12. **Nguyên tử** — Một kiện trong danh sách lỗi lúc xác nhận (ví dụ bị người khác hủy giữa chừng) thì không kiện nào được ghi nhận; hệ thống chỉ rõ kiện lỗi.
13. **Hai người quét cùng kiện** — Người xác nhận sau nhận lỗi "Kiện đã được nhận" (D-04).

**NFR:** Phản hồi mỗi lần quét < 1 giây; xác nhận 100 kiện < 3 giây.

**Ngoài phạm vi:** gợi ý vị trí cất hàng (put-away strategy), quét RFID (hệ thống cũ có trường `rfidCode` nhưng không có luồng).

---

## US-034 — Hủy kiện / phiếu nhập

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHK, WHM · Must / M |
| Phụ thuộc | US-032, US-014 |
| Truy vết | C3.4 · F-08 · `/lot/cancel-lot` · Giao dịch `GOODS_ISSUE / CANCEL_LOT` |

**Phát biểu:** Là **Thủ kho**, tôi muốn hủy kiện đã khai sai hoặc hàng không nhận, để tồn kho và số còn phải nhận của PO phản ánh đúng thực tế.

**Acceptance criteria**

1. **Hủy kiện chưa quét** — *Given* kiện `LABELLING` thuộc phiếu `LABELLING`, *When* hủy kèm lý do (nhóm "Hủy kiện"), *Then* kiện → `CANCELLED`, "còn phải nhận" của PO + SL kiện, không có giao dịch kho.
2. **Hủy kiện đã quét** — *Given* kiện `ACTIVE` vừa nhận, chưa có giao dịch nào khác, *When* hủy, *Then* kiện → `CANCELLED`, xóa dòng tồn, ghi giao dịch xuất `CANCEL_LOT` với SL = remain, và hoàn "còn phải nhận" của PO. PO `COMPLETED` quay về `IN_PROGRESS`.
3. **Kiện đã phát sinh giao dịch sau nhập** — Kiện đã soạn, xuất, tách, chuyển hoặc đang được giữ chỗ thì từ chối với thông báo "Kiện đã được sử dụng ở chứng từ …".
4. **Phiếu đã FINISHED** — Hủy kiện trong phiếu `FINISHED` chỉ WHM làm được. *Assumption* — hệ thống cũ chỉ cho hủy khi phiếu `LABELLING`.
5. **Hoàn tất phiếu sau khi hủy** — *Given* kiện cuối cùng còn `LABELLING` bị hủy và các kiện khác đã nhận, *Then* phiếu → `FINISHED`.
6. **Hủy toàn bộ** — *Given* mọi kiện của phiếu `LABELLING` đều bị hủy, *Then* phiếu → `VOID`. *Inferred.*
7. **Hủy phiếu `INPUTTING`** — xem US-030 AC 13.
8. Bắt buộc lý do; "Khác" thì bắt buộc ghi chú (US-014).

---

## US-035 — In lại tem kiện

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHK · Should / S |
| Phụ thuộc | US-032 |
| Truy vết | C3.5 · R-05 (mới) |

**Phát biểu:** Là **Thủ kho**, tôi muốn in lại tem của một kiện khi tem bị rách, mờ hoặc mất, để kiện vẫn quét được.

**Acceptance criteria**

1. Tìm kiện theo serial, phiếu nhập hoặc vị trí; chọn một hoặc nhiều kiện để in lại.
2. Nội dung tem hiển thị **số lượng còn lại hiện tại**, không phải số lượng ban đầu. *Assumption — cần xác nhận.*
3. Mỗi lần in lại ghi audit: người, thời điểm, lý do (bắt buộc), số lần đã in.
4. Không in lại được tem của kiện `CANCELLED`, `VOID`, `DISPOSED`.
5. Tem in lại có dấu hiệu "IN LẠI lần n". *Assumption* — chống dùng tem trùng.

---

## US-036 — Import tồn đầu kỳ

| Thuộc tính | Giá trị |
|---|---|
| Epic | E04 · Vai trò: WHM · Must / M |
| Phụ thuộc | US-010, US-012, US-033 (dùng chung logic tạo tồn) · **Q-07** |
| Truy vết | C3.6 · Mới — cần để go-live |

**Phát biểu:** Là **Quản lý kho**, tôi muốn import tồn kho hiện có từ file khi bắt đầu dùng hệ thống, để tồn trên hệ thống khớp với thực tế ngay từ ngày đầu.

**Định dạng file** (Q-07 đã trả lời — thêm cột Trạng thái QC tùy chọn, trống = Đạt; và cột Đơn giá vốn — xem Cập nhật v0.2/v0.4): Mã kho, Mã vị trí, Mã item, Số lô gốc, HSD, Ngày SX, Serial (để trống thì tự sinh), Số lượng, Trạng thái QC (`PASSED/PENDING/EXEMPTED`, để trống = `EXEMPTED`), Ngày nhập gốc (dùng cho FIFO).

**Acceptance criteria**

1. *Given* file hợp lệ, *When* import, *Then* hệ thống tạo một phiếu nhập loại "Tồn đầu kỳ" ở `FINISHED`, các lô gốc và kiện `ACTIVE` tại vị trí ghi trong file, kèm tồn và giao dịch `GOODS_RECEIPT / OPENING_BALANCE`.
2. Kiểm tra toàn bộ file trước khi ghi; có dòng lỗi thì không ghi dòng nào (R-04) và trả về file lỗi.
3. Áp dụng các quy tắc duy nhất của serial và số lô gốc (US-030 AC 5–7).
4. "Ngày nhập gốc" được dùng làm ngày nhập khi gợi ý FIFO (nếu trống thì dùng ngày import).
5. Mỗi kho chỉ import tồn đầu kỳ được khi **chưa có giao dịch nào khác**. Sau đó chức năng bị khóa cho kho đó, chỉ ADM mở lại được.
6. Có màn xem trước tổng hợp (số kiện, tổng SL theo item × kho) trước khi xác nhận ghi.
7. File 50.000 dòng xử lý được, chạy nền, báo khi xong. *Assumption.*

---

## Kiểm tra chất lượng đợt 1 (INVEST + checklist)

| Story | I | N | V | E | S | T | Ghi chú |
|---|---|---|---|---|---|---|---|
| US-001 | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | Ước lượng phụ thuộc Q-08 (SSO) |
| US-030 | ✔ | ✔ | ✔ | ✔ | ⚠ | ✔ | Cỡ L. Nếu sprint không đủ, tách thành 030a "Lập phiếu + lưu" và 030b "Sinh kiện hàng loạt + kiểm HSD" |
| US-033 | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | Phụ thuộc D-01. Cỡ L; có thể tách 033a "Quét & xác nhận" / 033b "Hoàn tất phiếu & PO & thông báo" |
| US-036 | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | Ước lượng phụ thuộc Q-07 |
| Các story còn lại | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | — |

**Khác biệt so với hệ thống cũ cần PO xác nhận** (tất cả đã ghi chú trong từng story):
- PO: thêm `REJECTED → NEW`, hủy PO `APPROVED`, đóng PO thủ công, chặn trùng item.
- Nhập kho: chặn kiểm kê ở cả bước quét nhận, cho WHM hủy kiện khi phiếu đã `FINISHED`, in lại tem có audit.
- Mới hoàn toàn: phiếu nhập "Khác" cần quyền riêng, import tồn đầu kỳ.
- Mô hình 2 trục trạng thái kiện (D-01).

## Truy vết

| Story | Function | Feature (Brief) | Quy tắc | Bằng chứng code cũ |
|---|---|---|---|---|
| US-020 | C2.3 | F-04 | — | `PurchaseOrderServiceImpl` |
| US-021 | C2.4 | F-04 | R-04 | `PurchaseOrderDetailCSV` |
| US-022 | C2.5 | F-04 | A-07 | `/purchase-order/change-status` |
| US-023 | C2.6 | F-04 | — | `remainingQuantity` |
| US-030 | C3.1 | F-05 | BR-05 | `GoodsReceiptServiceImpl` |
| US-031 | C3.6 | F-05 | — | `OrderSourceEnum` |
| US-032 | C3.2 | F-06 | BR-04 | `/goods-receipt/change-status` |
| US-033 | C3.3 | F-07 | BR-01, BR-06, BR-07 | `/lot/confirm-receive` |
| US-034 | C3.4 | F-08 | BR-06 | `/lot/cancel-lot` |
| US-035 | C3.5 | — | R-05 | — (mới) |
| US-036 | C3.6 | — | R-04 | — (mới) |
