# Đính kèm ảnh vào ticket và comment — thiết kế

Ngày: 2026-12-19 · Quy mô: thay đổi nhỏ (một tính năng, chạm schema + server + 2 chỗ trên client)

## Mục đích

Nhóm cần đính kèm ảnh (chủ yếu ảnh chụp màn hình lỗi, ảnh chứng từ/thiết bị kho trong dự án ERP)
vào ticket và comment, để không phải gửi ảnh qua kênh khác.

## Mục tiêu / Không làm

- Có: đính kèm nhiều ảnh vào một ticket hoặc một comment; xem ảnh nhỏ, bấm xem cỡ lớn; xóa ảnh.
- Không: file không phải ảnh (PDF, Excel…), chèn ảnh vào giữa đoạn văn, chỉnh sửa ảnh, avatar.
- Thất bại nếu: người chưa đăng nhập xem được ảnh, hoặc upload làm chậm các trang hiện có.

## Các hướng đã cân nhắc

- **A. File trên ổ đĩa server + metadata trong Postgres** — **đã chọn**. Nhẹ DB, nhanh, không thêm dịch vụ;
  phải sao lưu thêm thư mục `uploads`.
- B. Lưu bytes trong Postgres — một chỗ sao lưu, nhưng DB phình và tải ảnh chậm hơn.
- C. MinIO/S3 — hợp production lớn, thừa với nhóm ~10 người.

## Thiết kế

**Dữ liệu** — model mới `Attachment`: `id`, `ticketId` (bắt buộc), `commentId?`, `uploaderId`,
`fileName` (tên gốc), `storedName` (tên ngẫu nhiên trên ổ), `mimeType`, `size`, `createdAt`.
`commentId` rỗng = ảnh của ticket.

**Lưu file** — thư mục `server/uploads/` (cấu hình bằng `UPLOAD_DIR`), tên file ngẫu nhiên (UUID + đuôi),
thêm vào `.gitignore`. Dùng `multer`.

**API** (đều yêu cầu đăng nhập)
- `POST /tickets/:key/attachments` — multipart, field `files` (nhiều ảnh).
- `POST /comments/:id/attachments` — như trên, gắn vào comment.
- `GET /attachments/:id/file` — trả file kèm đúng Content-Type; cache phía trình duyệt.
- `DELETE /attachments/:id` — xóa bản ghi và file.
- Ticket detail và danh sách comment trả thêm mảng `attachments`.

**Ràng buộc** — chỉ nhận `image/png|jpeg|gif|webp` (kiểm tra cả MIME lẫn đuôi), tối đa 10MB/ảnh,
tối đa 10 ảnh/lần. Sai → 400 với thông báo tiếng Việt.

**Quyền** — giống quy tắc hiện tại: mọi người dùng thêm/xóa được ảnh của ticket; ảnh của comment chỉ
tác giả comment thêm/xóa được.

**Vòng đời** — xóa comment thì xóa ảnh của nó (cả file). Ticket xóa mềm thì giữ ảnh.
`seed` / `seed:erp` dọn sạch thư mục uploads cùng lúc với xóa DB.
Thêm/xóa ảnh ticket ghi một dòng vào lịch sử thay đổi (Activity).

**Giao diện**
- Trang chi tiết ticket: khu "Ảnh đính kèm" dưới mô tả — hàng ảnh nhỏ, nút "Thêm ảnh",
  kéo thả và Ctrl+V khi đang ở trang; bấm ảnh mở cỡ lớn (modal), có nút xóa.
- Ô viết comment: chọn/kéo thả/dán ảnh, hiện ảnh chờ gửi; bấm Gửi thì tạo comment rồi upload ảnh vào comment đó.
  Ảnh hiện dưới nội dung mỗi comment.

**Test** — Vitest + Supertest: upload hợp lệ, sai loại, quá cỡ, chưa đăng nhập, quyền comment,
xóa comment kéo theo ảnh, tải file về đúng nội dung.

## Để người làm tự quyết

Cách đặt tên component, kích thước ảnh nhỏ, chi tiết hiển thị lỗi upload.
