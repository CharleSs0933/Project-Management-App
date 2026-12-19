# Đính kèm file (mở rộng từ đính kèm ảnh)

Ngày: 2026-12-19 · Mở rộng [2026-12-19-image-attachments-design.md](2026-12-19-image-attachments-design.md)

## Mục tiêu

Ticket và comment đính kèm được tài liệu thường (PDF, Office, văn bản, file nén), không chỉ ảnh.
Không đổi schema: bảng `Attachment` đã có `fileName`, `mimeType`, `size`.

## Quy tắc

| | Ảnh (PNG, JPG, GIF, WEBP) | Tài liệu (PDF, DOC/X, XLS/X, PPT/X, TXT, CSV, ZIP, RAR, 7Z) |
|---|---|---|
| Kiểm tra khi tải lên | đuôi file **và** MIME trình duyệt gửi phải khớp | chỉ xét đuôi file; MIME lưu là MIME chuẩn của đuôi |
| Khi mở | `inline` (xem trong trang) | PDF `inline` (tab mới); còn lại `attachment` (tải xuống) |

- Mỗi file tối đa **20MB**, mỗi lần tối đa **10 file**. Mọi loại khác (HTML, SVG, EXE…) bị từ chối.
- Mọi response file có `X-Content-Type-Options: nosniff`.
- Lý do chỉ xét đuôi với tài liệu: MIME do trình duyệt gửi thay đổi theo hệ điều hành
  (vd. `.csv` trên Windows là `application/vnd.ms-excel`, `.zip` là `application/x-zip-compressed`).
  An toàn vì server không bao giờ trả lại MIME gốc của client, và loại không hiển thị được thì bị ép tải xuống.

## Giao diện

- Nút "Đính kèm file" + kéo thả + Ctrl+V (thay cho "Thêm ảnh"). Client lọc trước theo đuôi và dung lượng.
- Ảnh: hàng thumbnail như cũ, xem lớn trong modal, có nút "Tải về".
- File khác: danh sách mỗi dòng gồm biểu tượng theo loại, tên (PDF mở tab mới, còn lại tải về), dung lượng,
  người tải lên, nút tải và nút xóa.
- File chờ gửi trong comment: ảnh có thumbnail, file khác hiện biểu tượng + tên + dung lượng.
- Lịch sử: "đã đính kèm file: …" / "đã xóa file: …".

## Cách khác đã cân nhắc

- **Nhận mọi loại file, luôn ép tải xuống:** đơn giản hơn nhưng cho phép lưu file thực thi; danh sách trắng an toàn hơn.
- **Kiểm tra nội dung file (magic bytes):** chặt hơn nhưng cần thêm thư viện; với nosniff + tải xuống thì chưa cần.
