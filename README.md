# Mini Jira

Công cụ quản lý công việc kiểu Jira, gọn nhẹ, cho một nhóm khoảng 10 người (PO / BA / Dev) làm chung một dự án.

**Tính năng:** đăng nhập, ticket (Epic / Story / Task / Bug / Sub-task) với 4 trạng thái, backlog nhóm theo độ ưu tiên,
sprint và board kéo thả, comment có @mention, chuông thông báo, lịch sử thay đổi, tìm kiếm / lọc,
trang "Việc của tôi" với tiến độ sprint, và WBS (cây tài liệu liên kết tới ticket, xuất CSV).

Thiết kế chi tiết: [docs/superpowers/specs/2026-12-18-mini-jira-design.md](docs/superpowers/specs/2026-12-18-mini-jira-design.md).

## Công nghệ

- `server/`: Express + TypeScript, Prisma, PostgreSQL 16; test bằng Vitest + Supertest trên database thật.
- `client/`: Next.js 14 (App Router), Redux Toolkit Query, Tailwind CSS, shadcn/ui, dnd-kit.

## Chạy trên máy

Cần Node.js 18+ và Docker.

```bash
# 1. Database (Postgres ở cổng 5433, có sẵn database pm_dev và pm_test)
docker compose up -d

# 2. Server – http://localhost:8000
cd server
cp .env.example .env
npm install
npx prisma migrate dev
npm run seed
npm run dev

# 3. Client – http://localhost:3000 (terminal khác)
cd client
npm install
npm run dev
```

Client chuyển mọi request `/api/*` tới server (biến `API_URL`, mặc định `http://localhost:8000`).

## Tài khoản mẫu

Mật khẩu của mọi tài khoản: `password123`.

| Tài khoản | Tên | Vai trò |
|---|---|---|
| po1, po2 | Nguyễn An, Trần Bình | PO |
| ba1, ba2, ba3 | Lê Chi, Phạm Dung, Hoàng Giang | BA |
| dev1 … dev5 | Vũ Hà, Đỗ Khánh, Bùi Lan, Đặng Minh, Ngô Nam | Dev |

Mọi người dùng đều có toàn quyền; vai trò chỉ là nhãn. Riêng comment thì chỉ người viết được sửa / xóa.
Không có đăng ký tự do: tạo tài khoản ở trang **Người dùng**.

`npm run seed` xóa sạch dữ liệu rồi tạo lại dữ liệu mẫu.

`npm run seed:erp` xóa sạch dữ liệu rồi nạp kế hoạch triển khai ERP 6 tháng (dự án `ERP`, 13 sprint, WBS; tài khoản PO `loantruong`, `nhatminh` và Dev `ducminh`, `anhquan`; không có avatar).
Kế hoạch gốc: [working-artifacts/backlog-planning/trien-khai-2027/ke-hoach-trien-khai-6-thang.md](working-artifacts/backlog-planning/trien-khai-2027/ke-hoach-trien-khai-6-thang.md).

## Test

```bash
cd server
npm test          # tự reset database pm_test rồi chạy toàn bộ test
```

```bash
cd client
npm run lint
npm run build
```

## Thay đổi database

Sửa `server/prisma/schema.prisma` rồi tạo migration, không sửa database bằng tay:

```bash
cd server
npx prisma migrate dev --name <ten-thay-doi>
```
