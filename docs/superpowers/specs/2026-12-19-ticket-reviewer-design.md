# Người review cho ticket

Ngày: 2026-12-19

## Mục tiêu

Chỉ định được ai sẽ review một ticket, và người đó biết khi nào cần vào việc.
Trước đây trạng thái "In Review" có sẵn nhưng không gắn với ai.

## Thiết kế

- **Dữ liệu:** `Ticket.reviewerId` (một người, không bắt buộc), quan hệ `User.reviewTickets`.
  Thêm loại thông báo `REVIEW_REQUESTED`, `READY_FOR_REVIEW`. Migration `ticket_reviewer`, ticket cũ có `reviewerId = null`.
- **API:** `reviewerId` nhận ở `POST /tickets` và `PATCH /tickets/:key` (phải là người dùng còn hoạt động,
  sai → 400 "Người review không hợp lệ"). DTO ticket có `reviewer`. `GET /tickets?reviewerId=<id>|none` để lọc.
- **Lịch sử:** đổi người review ghi `FIELD_CHANGED` với field `reviewer`.
- **Thông báo** (không gửi cho chính người thao tác):
  - được chọn làm người review (lúc tạo hoặc khi đổi) → `REVIEW_REQUESTED`;
  - ticket chuyển sang In Review và người review không đổi trong cùng lần sửa → `READY_FOR_REVIEW`.
    Nếu cùng lúc vừa chọn người review vừa chuyển In Review thì chỉ gửi `REVIEW_REQUESTED`, tránh báo hai lần.
- **Không chặn quy trình:** chuyển In Review khi chưa có người review vẫn được.
- **Giao diện:** chọn người review ở form tạo ticket và trang chi tiết; cột + bộ lọc "Người review" ở danh sách ticket;
  thẻ Board hiện nhãn "Review" kèm avatar người review khi ticket ở In Review.

## Cách khác đã cân nhắc

- **Nhiều người review / cần đủ số người duyệt:** linh hoạt hơn nhưng phải thêm bảng liên kết, trạng thái duyệt từng người
  và quy tắc "bao nhiêu người duyệt là xong". Chọn một người để rõ trách nhiệm và giữ giao diện đơn giản.
- **Bắt buộc có người review mới được sang In Review:** chặt hơn nhưng gây vướng khi làm nhanh; để sau nếu cần.
