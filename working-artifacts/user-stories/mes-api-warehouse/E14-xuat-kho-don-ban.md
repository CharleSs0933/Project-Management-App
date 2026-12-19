# E14 — Xuất kho theo đơn bán (Outbound) *(v0.2)*

> Quy ước chung, CA-xx, D-xx: xem [README](README.md).
> Hệ thống cũ không có wave/pack/ship (chỉ có `DeliveryOrder` mỏng). Story dùng lại cơ chế đã có của E06: gợi ý kiện FIFO/FEFO (US-051), quét kiện, tách kiện khi soạn một phần (D-05), khóa kiểm kê (K5). Độ tin cậy *Inferred*.

**Luồng tổng quát**

```mermaid
flowchart LR
    A[Đơn APPROVED<br/>đã giữ hàng] --> B[US-130 Đợt soạn]
    B --> C[US-131 Soạn PDA<br/>kiện → vị trí đóng gói]
    C --> D[US-132 Đóng gói<br/>kiện → thùng]
    D --> E[US-133 Xác nhận xuất kho<br/>TRỪ TỒN + giá vốn]
    E --> F{Giao}
    F -->|Thành công| G[US-123 Hóa đơn]
    F -->|Thất bại| H[Nhận lại vào kho]
```

**Thời điểm trừ tồn:** khi **xác nhận xuất kho** ở US-133. Trước đó kiện vẫn nằm trong tồn của kho (ở vị trí đóng gói) nhưng đã gắn với đợt soạn nên không khả dụng cho chứng từ khác.

---

## US-130 — Lập đợt soạn (wave)

| Thuộc tính | Giá trị |
|---|---|
| Epic | E14 Outbound |
| Vai trò | WHM |
| Ưu tiên / Cỡ | Must / M |
| Phụ thuộc | US-122, US-051 |
| Truy vết | C14.1 · F-47 · DC-06 · Q-31 |
| Trạng thái | Draft |

**Phát biểu:** Là **Quản lý kho**, tôi muốn gom nhiều đơn bán thành một đợt soạn, để thủ kho đi một vòng lấy hàng cho nhiều đơn thay vì đi lại cho từng đơn.

**Vòng đời đợt soạn:** `DRAFT` → `RELEASED` → `PICKING` → `PICKED` → `CLOSED` (mọi đơn trong đợt đã đóng gói xong); `DRAFT`/`RELEASED` → `CANCELLED`.

**Định nghĩa màn hình — "Đơn chờ soạn"**

Danh sách đơn `APPROVED` có giữ chỗ > 0 tại kho, bộ lọc (Q-31, v0.4): Kho (bắt buộc), **Ngày giao dự kiến**, **Đơn vị vận chuyển**, **Khách hàng**, Phương thức giao. Có nút *Gom theo* để nhóm danh sách theo một trong ba tiêu chí trên. Cột: Mã đơn, KH, Địa chỉ, Ngày giao, Số dòng, SL đã giữ / SL đặt, Ghi chú giao hàng.

**Đợt soạn**

| Trường | Kiểu | Bắt buộc | Mặc định | Kiểm tra |
|---|---|---|---|---|
| Mã đợt | Chỉ đọc | — | US-003 | — |
| Kho | Chỉ đọc | — | Từ bộ lọc | Mọi đơn cùng kho xuất |
| Vị trí đóng gói | Chọn vị trí loại *Đóng gói – xuất hàng* của kho | ✔ | Vị trí mặc định của kho | — |
| Người soạn | Chọn nhiều WHK có quyền kho | | — | — |
| Ngày soạn | Ngày | ✔ | Hôm nay | — |
| Danh sách đơn | — | ≥ 1 | — | Tối đa N đơn/đợt (tham số kho, mặc định 50) |

**Acceptance criteria**

1. **Tạo đợt** — Chọn nhiều đơn ở màn "Đơn chờ soạn" → *Tạo đợt soạn*. Đợt chỉ gồm **phần đã giữ chỗ** của từng dòng; phần "Chờ hàng" không vào đợt.
2. **Danh sách soạn tổng hợp** — Hệ thống gộp nhu cầu theo item, gợi ý kiện theo chiến lược xuất của item (dùng lại thuật toán US-051, chỉ lấy kiện ở vị trí *Lưu trữ*), và sắp các dòng soạn theo **mã vị trí tăng dần** (tuyến đi trong kho).
3. **Soạn nhanh một đơn** — Từ màn đơn bán, WHM bấm *Soạn ngay* → tạo và phát hành đợt chỉ gồm đơn đó.
4. **Phát hành** — Đợt → `RELEASED`; các đơn → `IN_FULFILLMENT`; người soạn nhận thông báo (EV-20). Đơn đã vào đợt không vào được đợt khác cho đến khi đợt đóng hoặc bị hủy.
5. **Sửa đợt** — Ở `DRAFT` thêm/bớt đơn được. Ở `RELEASED` (chưa soạn kiện nào) bớt đơn được; đơn bị bớt trở về `APPROVED`.
6. **Hủy đợt** — Chỉ hủy được khi chưa soạn kiện nào; các đơn trở về `APPROVED`, giữ chỗ giữ nguyên. Đã soạn thì phải trả kiện về vị trí trước (US-131 AC 8).
7. **Vị trí đang kiểm kê** *(v0.4, D-11)* — Gợi ý kiện không lấy kiện ở vị trí đang kiểm kê (K5). Item chỉ còn hàng ở vị trí đang kiểm kê thì dòng soạn báo "Tạm thời không soạn được — vị trí đang kiểm kê".
8. **In phiếu soạn** — In danh sách soạn giấy (dự phòng khi PDA hỏng): vị trí, item, kiện gợi ý, SL theo ĐVT bán và ĐVT cơ sở.

**Ngoài phạm vi:** tự động gom đợt theo lịch, tối ưu tuyến đi theo sơ đồ kho, soạn theo vùng (zone picking) nhiều người song song trên một đơn.

---

## US-131 — Soạn hàng theo đợt trên PDA

| Thuộc tính | Giá trị |
|---|---|
| Epic | E14 · Vai trò: WHK · Must / **L** |
| Phụ thuộc | US-130 · D-05 (Q-09) |
| Truy vết | C14.2 · F-47 · CA-09 |

**Phát biểu:** Là **Thủ kho**, tôi muốn được PDA dẫn lần lượt tới từng vị trí, quét kiện và xác nhận số lượng, để soạn đủ, đúng lô cho cả đợt mà không phải nhìn giấy.

**Màn PDA**

| Vùng | Nội dung |
|---|---|
| Đầu màn | Mã đợt · Tiến độ "Dòng 5/18" · Nút *Danh sách* |
| Dòng hiện tại | **Vị trí** · Item (mã, tên) · Cần: "3 Thùng (= 144 Hộp)" · Kiện gợi ý (serial, lô, HSD, SL còn) |
| Ô quét | Quét vị trí → quét kiện → nhập SL (mặc định = min(SL kiện còn khả dụng, SL còn cần)) |
| Nút | *Xác nhận* · *Thiếu hàng* · *Bỏ qua (làm sau)* |

**Acceptance criteria**

1. **Đúng vị trí** — Quét vị trí khác vị trí của dòng → báo "Sai vị trí, cần V-xx" (âm báo lỗi CA-09).
2. **Kiện gợi ý** — Quét đúng kiện gợi ý, xác nhận SL → kiện được chuyển sang **vị trí đóng gói** của đợt (giao dịch `LOCATION_CHANGE`, không tính vào NXT), gắn với đợt soạn; giữ chỗ item của đơn giảm tương ứng (US-122 AC 5).
3. **Thay kiện** — Quét kiện khác cùng item, cùng kho, đạt K1–K5: được chấp nhận. Nếu kiện đó vi phạm thứ tự chiến lược xuất (ví dụ FEFO mà HSD xa hơn kiện gợi ý) thì hỏi xác nhận "Kiện này hết hạn sau kiện gợi ý, vẫn dùng?" và ghi nhận lý do.
4. **Kiện không hợp lệ** — Kiện không đạt K1–K5, khác item, khác kho, hoặc đã gắn chứng từ khác → từ chối, nêu lý do cụ thể.
5. **Soạn một phần kiện** — SL nhập < SL còn của kiện → hệ thống tách kiện con mang SL đã soạn, in tem kiện con ngay trên máy in di động hoặc máy in gần nhất (D-05). Kiện mẹ ở lại vị trí cũ.
6. **Thiếu hàng** — Bấm *Thiếu hàng* (kiện gợi ý không có hoặc không đủ) → hệ thống gợi ý kiện kế tiếp. Hết kiện khả dụng thì dòng được ghi "Soạn thiếu X"; kiện bị báo thiếu được đánh dấu *Cần kiểm tra* và WHM nhận cảnh báo (EV-19). Phần thiếu của đơn trở về "Chờ hàng" (US-122).
7. **Hoàn tất** — Mọi dòng đã soạn đủ hoặc xác nhận thiếu → đợt `PICKED`; người đóng gói nhận thông báo.
8. **Trả về vị trí** — Trước khi đóng gói, WHK trả được kiện đã soạn về một vị trí *Lưu trữ* (quét kiện, quét vị trí); giữ chỗ item của đơn được khôi phục.
9. **Đồng thời** — Hai người soạn cùng đợt không lấy trùng một lượng hàng; kiện đang được người khác xác nhận thì báo "Kiện đang được thao tác" (D-04).
10. **Kiểm kê** *(v0.4)* — Chỉ các vị trí thuộc lệnh kiểm kê bị chặn quét (US-081 AC 4); đợt soạn còn dòng ở các vị trí đó là chứng từ dở dang, chặn việc bắt đầu lệnh. Các vị trí khác của kho soạn bình thường.

---

## US-132 — Đóng gói & in nhãn thùng

| Thuộc tính | Giá trị |
|---|---|
| Epic | E14 · Vai trò: PCK · Must / M |
| Phụ thuộc | US-131 · Q-04 (máy in nhãn) |
| Truy vết | C14.3 · F-48 |

**Phát biểu:** Là **Nhân viên đóng gói**, tôi muốn quét từng kiện vào thùng của đúng đơn và in nhãn thùng, để mỗi khách nhận đủ hàng của mình và thùng được nhận diện khi bốc xếp.

**Tham số kho:** *Cần đóng gói* — Có (mặc định) / Không. Chọn *Không* thì khi đợt `PICKED`, mỗi đơn được tạo sẵn một thùng ảo chứa toàn bộ kiện đã soạn cho đơn.

**Màn đóng gói (Web hoặc PDA)**

| Vùng | Nội dung |
|---|---|
| Chọn đơn | Quét mã đơn hoặc chọn từ đợt `PICKED` |
| Dòng đơn | Item · ĐVT · Cần giao · Đã soạn cho đơn · Đã đóng |
| Thùng | Danh sách thùng của đơn: số thùng (`<mã đơn>-01`…), kiện bên trong, cân nặng (kg), kích thước D×R×C (cm) — tùy chọn |
| Nút | *Thùng mới* · *Đóng thùng & in nhãn* · *Hoàn tất đơn* · *In phiếu đóng gói* |

**Acceptance criteria**

1. **Phân kiện vào đơn** — Quét kiện ở vị trí đóng gói thuộc đợt; kiện được gán vào đơn đang mở và thùng đang mở. Kiện không thuộc đợt hoặc item không có trong đơn → từ chối.
2. **Tách theo đơn** — Với đợt nhiều đơn, kiện lớn hơn SL đơn còn cần → hỏi SL, tách kiện con cho đơn này (D-05); phần còn lại ở vị trí đóng gói cho đơn khác.
3. **Không vượt đơn** — SL đóng của một dòng không vượt SL đã soạn cho đơn.
4. **Đóng thùng** — Thùng phải có ≥ 1 kiện. Đóng thùng thì in nhãn: mã thùng dạng QR, mã đơn, KH, địa chỉ giao, người nhận, điện thoại, "Thùng x/y", ghi chú giao hàng.
5. **Hoàn tất đơn** — Nếu SL đóng < SL đặt của đơn (do soạn thiếu) → cảnh báo "Giao thiếu: …" và yêu cầu xác nhận. Hoàn tất thì đơn sẵn sàng giao; in phiếu đóng gói (danh sách thùng và hàng trong từng thùng).
6. **Mở lại thùng** — Trước khi xác nhận xuất kho (US-133), mở được thùng để thêm/bớt kiện; in lại nhãn.
7. **Đóng đợt** — Mọi đơn trong đợt đã hoàn tất đóng gói → đợt `CLOSED`. Kiện còn sót ở vị trí đóng gói không thuộc đơn nào thì phải trả về vị trí lưu trữ (US-131 AC 8) trước khi đóng đợt.

**Ngoài phạm vi:** gợi ý kích cỡ thùng, tính phí vận chuyển theo cân nặng, cân điện tử kết nối trực tiếp.

---

## US-133 — Phiếu giao hàng & xác nhận giao

| Thuộc tính | Giá trị |
|---|---|
| Epic | E14 · Vai trò: PCK, WHM (xuất kho); SAL, PCK (xác nhận giao) · Must / **L** |
| Phụ thuộc | US-132, US-151 |
| Truy vết | C14.4 · F-49 · thay `DeliveryOrder` của hệ thống cũ |

**Phát biểu:** Là **Nhân viên giao hàng**, tôi muốn quét đủ thùng khi xuất kho và ghi nhận kết quả giao, để tồn kho được trừ đúng lúc hàng rời kho và bán hàng biết đơn đã tới tay khách hay chưa.

**Vòng đời phiếu giao:** `READY` → `SHIPPED` (đã xuất kho) → `DELIVERED` / `FAILED` → `RETURNED` (đã nhận lại vào kho). Khách tự lấy: `READY` → `DELIVERED` trong một bước.

**Định nghĩa màn hình — Phiếu giao**

| Trường | Kiểu | Bắt buộc | Mặc định | Ghi chú |
|---|---|---|---|---|
| Mã phiếu | Chỉ đọc | — | US-003 | — |
| Đơn bán, KH, Địa chỉ, Người nhận, Điện thoại | Chỉ đọc | — | Từ đơn | — |
| Phương thức giao | Chỉ đọc / sửa được | ✔ | Từ đơn | — |
| Đơn vị vận chuyển, Mã vận đơn | Text | ✔ nếu *Đơn vị vận chuyển* | — | Nhập tay trong R1; kết nối API ở R2 (Q-28) |
| Tài xế, Biển số xe | Text | | — | — |
| Phí vận chuyển | Tiền | | — | Chỉ để tham khảo, không vào công nợ trong R1 |
| Danh sách thùng | Từ US-132 | ≥ 1 | Các thùng chưa giao của đơn | — |

**Acceptance criteria**

1. **Tạo phiếu** — Đơn đã hoàn tất đóng gói tự sinh phiếu giao `READY` gồm các thùng chưa giao. Một đơn giao nhiều lần thì có nhiều phiếu giao.
2. **Xác nhận xuất kho** — PCK quét từng thùng khi bốc hàng; quét đủ thùng mới xác nhận được (quét thiếu → "Còn N thùng chưa quét"). Khi xác nhận:
   - Mọi kiện trong thùng bị trừ tồn; kiện về hết số lượng chuyển vòng đời `STOCK_OUT`.
   - Ghi sổ giao dịch `GOODS_ISSUE / SALES_ISSUE` kèm **giá vốn** theo US-151.
   - Đơn cập nhật SL đã giao → `PARTIALLY_SHIPPED` hoặc `SHIPPED`.
   - Phiếu → `SHIPPED`; SAL nhận thông báo (EV-21).
3. **In phiếu giao** — In phiếu giao hàng/biên bản giao nhận (2 liên): hàng, SL theo ĐVT bán, số thùng, chỗ ký người giao và người nhận. Có hiển thị giá hay không: tham số.
4. **Giao thành công** — Xác nhận `DELIVERED`: thời điểm, tên người nhận thực tế, ghi chú. Đính kèm **ảnh biên bản đã ký** chụp trên PDA: **tùy chọn**, không bắt buộc (Q-27, v0.4).
5. **Giao thất bại** — Chọn lý do (nhóm mới "Giao hàng thất bại" ở US-014) → `FAILED`; SAL và WHM nhận thông báo (EV-22). Khi hàng về, WHK quét thùng/kiện nhận lại vào vị trí *Nhận hàng* hoặc *Lưu trữ* → ghi giao dịch đảo `GOODS_RECEIPT / SALES_ISSUE_REVERT` với **đúng giá vốn lúc xuất**; phiếu → `RETURNED`; SL đã giao của đơn giảm và phần đó trở lại trạng thái chờ giao (giữ chỗ được khôi phục).
6. **Giao một phần** — Khách chỉ nhận một số thùng: ghi `DELIVERED` cho thùng nhận, thùng còn lại xử lý như giao thất bại.
7. **Hóa đơn** — Phiếu giao đủ điều kiện xuất HĐ theo tham số US-123 (khi xuất kho hoặc khi giao thành công).
8. **Kỳ đã khóa** — Không xác nhận xuất kho với ngày thuộc kỳ đã khóa (R-11).
9. **Không hủy sau xuất kho** — Phiếu `SHIPPED` không hủy được; chỉ xử lý qua giao thất bại hoặc hàng bán trả lại (US-124).
10. **Phiếu giao đơn giản** *(v0.4)* — Khi phân hệ E14 tắt (US-007): từ đơn `APPROVED` lập phiếu giao, WHK quét kiện trực tiếp vào phiếu (gợi ý FIFO/FEFO, soạn một phần thì tách kiện — D-05), rồi *Xác nhận xuất kho* như AC 2. Không có đợt soạn, đóng gói, thùng; các AC 3–9 áp dụng như bình thường.

**Ngoài phạm vi (R2):** kết nối API đơn vị vận chuyển (tạo vận đơn, tra trạng thái), thu hộ COD, lập tuyến giao hàng, ứng dụng riêng cho tài xế.
