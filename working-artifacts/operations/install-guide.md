# Hướng dẫn cài đặt WMS (on-premise và cloud)

> Phiên bản: 0.1 (2026-11-13) · Phạm vi: M9 "Tài liệu" của [lộ trình R1](../backlog-planning/mes-api-warehouse/build-roadmap.md).
> Mọi lệnh dưới đây đã có trong repo (`wms-backend/docker-compose.yml`, `scripts/ops/`). Mục nào **chưa thử thật** được ghi rõ ở cuối từng phần.

## 1. Thành phần và yêu cầu

| Thành phần | Vai trò | Ghi chú |
|---|---|---|
| PostgreSQL 17 | Cơ sở dữ liệu, mỗi phân hệ một schema (`orchestration`, `warehouse`, `sales`, `finance`) | Migration Flyway chạy tự động khi ứng dụng khởi động |
| `wms-app` (Java 21, Spring Boot) | API, cổng 8080 | Image dựng từ `wms-backend/Dockerfile`, chạy không phải root |
| `wms-web` (Nginx + React PWA) | Giao diện web và PDA, cổng 8081 | Chuyển tiếp `/api` về `wms-app` để trình duyệt thấy một origin (cookie đăng nhập và PWA cần điều này) |

Yêu cầu máy chủ: Docker Engine có `docker compose`, 2 vCPU, 4 GB RAM trở lên, đĩa đủ cho cơ sở dữ liệu và bản sao lưu. Mỗi doanh nghiệp một bản cài riêng (không dùng chung).

## 2. Cài đặt on-premise (docker compose)

1. Lấy mã nguồn về máy chủ, vào thư mục `wms-backend`.
2. Tạo tệp cấu hình: `cp .env.example .env`, rồi điền:

   | Biến | Bắt buộc | Ý nghĩa |
   |---|---|---|
   | `WMS_DB_USERNAME`, `WMS_DB_PASSWORD` | Có | Tài khoản cơ sở dữ liệu (tên CSDL mặc định `wms`) |
   | `WMS_JWT_SECRET` | Có | Ít nhất 32 byte ngẫu nhiên, ví dụ `openssl rand -base64 48`. Đổi giá trị này sẽ đăng xuất mọi người |
   | `WMS_REFRESH_COOKIE_SECURE` | Có | `true` khi chạy sau HTTPS (mặc định trong compose), `false` chỉ khi thử bằng HTTP |
   | `WMS_BOOTSTRAP_ADMIN_USERNAME/PASSWORD/EMAIL` | Không | Tạo quản trị đầu tiên khi CSDL chưa có người dùng. Mật khẩu ít nhất 12 ký tự. Người này **phải đổi mật khẩu** ở lần đăng nhập đầu, trước đó không có quyền nào |
   | `WMS_API_DOCS_ENABLED` | Không | `false` ở môi trường thật |
   | `WMS_WEB_PORT` | Không | Cổng web, mặc định 8081 |

   Không đưa tệp `.env` vào kho mã nguồn.
3. Khởi động: `docker compose --profile app up -d --build`. Lần đầu sẽ dựng hai image và tạo schema.
4. Mở `http://<máy chủ>:8081`. Nếu chưa có người dùng nào, hệ thống đưa tới trình **thiết lập lần đầu**: nhập thông tin doanh nghiệp, tiền tệ, múi giờ, ngày bắt đầu và tài khoản quản trị. Quản trị tạo bằng cách này không phải đổi mật khẩu thêm.
5. Kiểm tra: đăng nhập, mở `Phân hệ` để bật các phân hệ cần dùng (xem mục 5).

Cổng `8080` của ứng dụng chỉ nghe trên `127.0.0.1`; người dùng đi qua cổng web. Đặt HTTPS (nginx hoặc bộ cân bằng tải của doanh nghiệp) trước cổng web.

**Chưa thử thật:** HTTPS và chứng chỉ, chạy PWA offline trên trình duyệt thật, nâng cấp phiên bản trên CSDL đã có dữ liệu.

## 3. Cài đặt cloud

Cùng hai image như on-premise; khác ở chỗ CSDL nên dùng dịch vụ PostgreSQL được quản lý.

1. Dựng hai image (`wms-backend/Dockerfile`, `wms-web/Dockerfile`) và đẩy lên registry của doanh nghiệp.
2. Chạy `wms-app` với các biến: `WMS_DB_URL` (dạng `jdbc:postgresql://<máy>:5432/<tên CSDL>`), `WMS_DB_USERNAME`, `WMS_DB_PASSWORD`, `WMS_JWT_SECRET`, `WMS_REFRESH_COOKIE_SECURE=true`. Lấy bí mật từ kho khóa của nền tảng, không viết vào manifest.
3. Chạy `wms-web` với `WMS_API_UPSTREAM` trỏ tới `wms-app`.
4. Đặt HTTPS và tên miền ở tầng vào; chỉ mở cổng web ra ngoài.
5. Thiết lập lần đầu như bước 4 của mục 2.

**Chưa thử thật:** toàn bộ cài đặt cloud (chưa có môi trường cloud nào được dựng thử).

## 4. Sao lưu và khôi phục

| Việc | Lệnh | Ghi chú |
|---|---|---|
| Sao lưu | `scripts/ops/backup.sh [thư mục]` | Tạo tệp `wms-YYYYMMDD-HHMMSS.dump` (pg_dump dạng custom) và đọc lại để chắc tệp dùng được. Giữ bản sao **ngoài máy chủ** |
| Khôi phục | `scripts/ops/restore.sh <tệp.dump>` | **Thay toàn bộ dữ liệu hiện có.** Hỏi xác nhận (gõ `restore`) trừ khi thêm `--yes`; dừng ứng dụng khi khôi phục rồi bật lại |

Biến `COMPOSE_PROJECT` và `COMPOSE_ENV_FILE` chọn dự án compose và tệp môi trường nếu khác mặc định. Đã thử: sửa dữ liệu sau khi sao lưu, khôi phục, dữ liệu về lại và đăng nhập được.
Mục tiêu RPO/RTO chưa chốt (mặc định đề xuất 24 giờ / 4 giờ, chờ khách hàng đầu tiên). **Lịch sao lưu tự động chưa có**: dùng cron của máy chủ chạy `backup.sh` hằng ngày.

## 5. Phân hệ

Phân hệ bắt buộc: Admin, Kho (nhập, xuất, chuyển kho, kiểm kê, tồn), Giá vốn. Phân hệ tùy chọn, bật tại `Phân hệ`:

| Phân hệ | Bật khi | Điều kiện |
|---|---|---|
| Bán hàng (SALES) | Có đơn bán, khách hàng, bảng giá, hóa đơn bán, phiếu giao hàng | — |
| Xuất kho theo đợt (OUTBOUND, E14) | Cần soạn hàng theo đợt, đóng gói thùng | Cần SALES. **Tắt** thì giao hàng đơn giản: từ đơn đã duyệt bấm "Giao hàng", quét kiện, xác nhận xuất kho |
| Tài chính (FINANCE) | Công nợ phải thu/phải trả, phiếu thu, phiếu chi, khóa sổ | Phải thu cần thêm SALES |

## 6. Tham số vận hành

| Tham số | Mặc định | Ý nghĩa |
|---|---|---|
| `wms.sales.delivery-note-show-price` | `false` | In đơn giá và thành tiền trên phiếu giao hàng |
| `wms.sales.time-zone` | `Asia/Ho_Chi_Minh` | Múi giờ in trên phiếu giao |
| `wms.finance.reminder-cron` | 07:00 hằng ngày | Giờ gửi nhắc nợ |
| `wms.finance.reminder-days-before` / `reminder-repeat-days` | 3 / 7 | Nhắc trước hạn mấy ngày, lặp lại sau mấy ngày khi quá hạn |
| `wms.period.close-cron` | 00:05 ngày 1 hằng tháng | Chốt tồn tháng trước |
| `wms.idempotency.cleanup-cron` | 03:30 hằng ngày | Xóa khóa chống ghi trùng quá 7 ngày |
| `wms.dev.time-travel` (`WMS_DEV_TIME_TRAVEL`) | `false` | **Chỉ cho máy phát triển/trình diễn**: mở API dời đồng hồ ứng dụng để `scripts/dev/seed-history.mjs` ghi dữ liệu demo vào các ngày quá khứ. **Không bao giờ bật trên bản cài của khách hàng** |

## 7. Khắc phục sự cố thường gặp

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Ứng dụng không khởi động, báo thiếu biến | Thiếu `WMS_DB_USERNAME`, `WMS_DB_PASSWORD` hoặc `WMS_JWT_SECRET` dưới 32 byte | Điền đủ vào `.env` |
| Đăng nhập xong bị đăng xuất ngay trên HTTP | `WMS_REFRESH_COOKIE_SECURE=true` nhưng truy cập bằng HTTP | Dùng HTTPS, hoặc đặt `false` khi thử nội bộ |
| Quản trị mới tạo không thấy menu nào | Đang dùng mật khẩu tạm | Đổi mật khẩu rồi đăng nhập lại |
| Không khôi phục được | Tệp không đọc được | `pg_restore --list` trong container postgres để kiểm tra; dùng bản sao khác |
| Không ghi sổ được, báo kỳ đã khóa | Ngày chứng từ thuộc kỳ đã khóa | Mở khóa kỳ gần nhất tại `Khóa sổ kỳ` (cần quyền và lý do) |
