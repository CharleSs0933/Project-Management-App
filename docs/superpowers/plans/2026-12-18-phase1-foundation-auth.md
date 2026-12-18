# Phase 1 – Nền tảng & đăng nhập · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng nền (Postgres qua Docker, test Vitest trên DB thật, cấu trúc service), schema mới tối thiểu (User, Project), đăng nhập JWT-cookie, trang Login/Users/Settings, sidebar mới và dọn các trang tutorial cũ.

**Architecture:** Server Express tách `app.ts` (tạo app) / `index.ts` (listen); logic ở `services/`, controller mỏng, lỗi qua `AppError` + error handler chung; `requireAuth` chặn mọi route trừ `/auth/login`. Client gọi `/api/*`, Next.js rewrite sang server để cookie là cùng site; `middleware.ts` chuyển hướng về `/login` khi thiếu cookie.

**Tech Stack:** Express 4, Prisma 5, PostgreSQL 16 (docker compose), bcryptjs, jsonwebtoken, cookie-parser, Vitest, Supertest; Next.js 14, RTK Query, Tailwind, MUI DataGrid.

**Spec:** `docs/superpowers/specs/2026-12-18-mini-jira-design.md` (§3, §4.1–4.3, §6.1, §6.2 User/Project, §6.9, §6.10, §6.11 Auth)

## Global Constraints

- Không đổi framework; chỉ thêm thư viện nhỏ đã liệt kê.
- Mọi thay đổi schema qua `prisma migrate dev`; migration cũ `20241106154103_init` bị xóa, thay bằng migration `init` mới.
- Không phân quyền theo vai trò: mọi user đã đăng nhập làm được mọi việc; mọi kiểm tra quyền qua `can()` trong `server/src/lib/permissions.ts`.
- Cookie JWT tên `pm_token`, httpOnly, `SameSite=Lax`, `Secure` khi `COOKIE_SECURE=true`, hạn 7 ngày.
- Server chạy cổng 8000; client gọi `/api/*` (rewrite tới `API_URL`, mặc định `http://localhost:8000`).
- Postgres docker: cổng host 5433, user/pass `pm`/`pm`, DB dev `pm_dev`, DB test `pm_test`.
- Mật khẩu tối thiểu 8 ký tự. Mật khẩu seed mặc định `password123`.
- Giao diện tiếng Việt. Thông báo lỗi API tiếng Việt, dạng `{ message }`.
- Test server: `cd server && npm test` (cần `docker compose up -d`).

## Review Focus

1. User bị vô hiệu hóa khi đang có cookie hợp lệ → request tiếp theo phải 401 (middleware đọc user từ DB mỗi request). Test trong Task 3.
2. Tạo user trùng username (khác hoa/thường, vd `Minh` vs `minh`) → 409; username lưu chữ thường. Test trong Task 4.
3. Tự vô hiệu hóa chính mình → 400, để không ai tự khóa mình ra ngoài. Test trong Task 4.
4. Đổi mã dự án sang giá trị sai định dạng (`prj`, `P`, `PRJ-1`) → 400. Test trong Task 4.
5. JWT ký bằng secret khác / hết hạn / rác → 401, không 500. Test trong Task 3.

---

### Task 1: Hạ tầng dev/test và khung server

**Files:**
- Create: `docker-compose.yml`, `docker/init-test-db.sql`
- Create: `server/.env.example`, `server/.env.test`, `server/vitest.config.ts`, `server/test/global-setup.ts`, `server/test/setup-env.ts`, `server/test/helpers.ts`, `server/test/health.test.ts`
- Create: `server/src/app.ts`, `server/src/lib/prisma.ts`, `server/src/lib/errors.ts`
- Modify: `server/src/index.ts`, `server/package.json`, `.gitignore`

**Interfaces:**
- Produces:
  - `createApp(): express.Express` (`server/src/app.ts`) – middleware chung, `GET /health → 200 {ok:true}`, mount routes, `errorHandler` cuối cùng.
  - `prisma: PrismaClient` (`server/src/lib/prisma.ts`) – instance dùng chung.
  - `class AppError extends Error { constructor(public status: number, message: string) }`, `errorHandler: ErrorRequestHandler` (`server/src/lib/errors.ts`) – AppError → `res.status(status).json({message})`; lỗi khác → 500 `{message:"Lỗi máy chủ"}` + `console.error`.
  - `asyncHandler(fn)` (`server/src/lib/errors.ts`) – bọc handler async để lỗi đi vào `next`.
  - Test helpers (`server/test/helpers.ts`): `resetDb(): Promise<void>` (TRUNCATE mọi bảng trừ `_prisma_migrations`, `RESTART IDENTITY CASCADE`), các helper khác thêm ở Task 3.

- [ ] **Step 1: docker compose + DB test**

`docker-compose.yml`: service `db`, image `postgres:16`, env `POSTGRES_USER=pm`, `POSTGRES_PASSWORD=pm`, `POSTGRES_DB=pm_dev`, port `5433:5432`, volume `pgdata`, mount `./docker/init-test-db.sql:/docker-entrypoint-initdb.d/init-test-db.sql` (nội dung: `CREATE DATABASE pm_test;`).

`server/.env.example`:
```
DATABASE_URL=postgresql://pm:pm@localhost:5433/pm_dev
JWT_SECRET=change-me
PORT=8000
COOKIE_SECURE=false
```
`server/.env.test` (commit): `DATABASE_URL=postgresql://pm:pm@localhost:5433/pm_test`, `JWT_SECRET=test-secret`, `COOKIE_SECURE=false`.

Run: `docker compose up -d` → container `db` healthy; `docker compose exec db psql -U pm -l` liệt kê `pm_dev`, `pm_test`.

- [ ] **Step 2: Cài dependency và cấu hình Vitest**

`cd server && npm i bcryptjs jsonwebtoken cookie-parser && npm i -D vitest supertest @types/supertest @types/bcryptjs @types/jsonwebtoken @types/cookie-parser`

`vitest.config.ts`: `environment: "node"`, `globalSetup: ["test/global-setup.ts"]`, `setupFiles: ["test/setup-env.ts"]`, `fileParallelism: false`, `include: ["test/**/*.test.ts"]`.
`setup-env.ts`: `dotenv.config({ path: ".env.test", override: true })`.
`global-setup.ts`: nạp `.env.test` rồi `execSync("npx prisma migrate reset --force --skip-seed --skip-generate", { stdio: "inherit", env: process.env })`.
`package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`, `"db:up": "docker compose -f ../docker-compose.yml up -d"`, `"seed": "ts-node prisma/seed.ts"`; thêm `"prisma": { "seed": "ts-node prisma/seed.ts" }`.
`.gitignore`: giữ `server/.env`, không ignore `server/.env.test`.

- [ ] **Step 3: Viết test health (fail)**

```ts
// server/test/health.test.ts
import request from "supertest";
import { createApp } from "../src/app";
it("GET /health trả 200", async () => {
  const res = await request(createApp()).get("/health");
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ok: true });
});
it("lỗi không xác định trả 500 với message tiếng Việt", async () => {
  // route test-only được mount khi NODE_ENV==="test": GET /__boom ném Error thường
  const res = await request(createApp()).get("/__boom");
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ message: "Lỗi máy chủ" });
});
```
Run: `npm test` → FAIL (`../src/app` không tồn tại).

- [ ] **Step 4: Implement `createApp`, `prisma`, `errors`; `index.ts` chỉ còn `createApp().listen(PORT)`**

Giữ helmet, morgan (tắt khi `NODE_ENV==="test"`), `express.json()`, thêm `cookieParser()`. Bỏ `cors()` mặc định (client đi qua proxy). Tạm thời KHÔNG mount routes cũ (sẽ xóa ở Task 2). Route `/__boom` chỉ khi `NODE_ENV==="test"` (Vitest đặt sẵn).

- [ ] **Step 5: Run `npm test` → PASS (2 test)**

- [ ] **Step 6: Commit** – `git add docker-compose.yml docker server .gitignore && git commit -m "chore: docker postgres, vitest, app/error skeleton"`

---

### Task 2: Schema mới (User, Project) và xóa code cũ phía server

**Files:**
- Modify: `server/prisma/schema.prisma`
- Delete: `server/prisma/migrations/20241106154103_init/`, `server/prisma/seedData/`, `server/src/controllers/*`, `server/src/routes/*`
- Create: `server/prisma/migrations/<timestamp>_init/` (sinh tự động)

**Interfaces:**
- Produces (Prisma):
```prisma
enum Role { PO BA DEV }
model User {
  id                Int      @id @default(autoincrement())
  username          String   @unique   // luôn lưu chữ thường
  displayName       String
  passwordHash      String
  role              Role
  profilePictureUrl String?
  isActive          Boolean  @default(true)
  createdAt         DateTime @default(now())
}
model Project {
  id               Int     @id @default(autoincrement())
  key              String  @unique
  name             String
  description      String?
  nextTicketNumber Int     @default(1)
}
```
Giữ `generator` (kể cả `binaryTargets`) và `datasource` như cũ.

- [ ] **Step 1:** Thay schema như trên; xóa thư mục migration cũ, seedData, controllers, routes cũ.
- [ ] **Step 2:** `cp .env.example .env` (nếu chưa có) rồi `npx prisma migrate dev --name init` → tạo migration mới, áp lên `pm_dev`.
- [ ] **Step 3:** Tạm thay `prisma/seed.ts` bằng `main(){}` rỗng (viết thật ở Task 5). `npx tsc --noEmit` → không lỗi. `npm test` → PASS.
- [ ] **Step 4: Commit** – `git commit -m "feat(db): reset schema to User/Project with fresh init migration"`

---

### Task 3: Đăng nhập (auth service, routes, middleware, `can`)

**Files:**
- Create: `server/src/services/authService.ts`, `server/src/middleware/auth.ts`, `server/src/lib/permissions.ts`, `server/src/routes/authRoutes.ts`, `server/src/types/express.d.ts`, `server/src/dto/user.ts`
- Modify: `server/src/app.ts`, `server/test/helpers.ts`
- Test: `server/test/auth.test.ts`, `server/test/permissions.test.ts`

**Interfaces:**
- Consumes: `prisma`, `AppError`, `asyncHandler`, `createApp`.
- Produces:
  - `type PublicUser = { id: number; username: string; displayName: string; role: Role; profilePictureUrl: string | null; isActive: boolean }`; `toPublicUser(u: User): PublicUser`; `type UserRef = Pick<PublicUser, "id" | "username" | "displayName" | "profilePictureUrl">`; `toUserRef(u)` (`server/src/dto/user.ts`).
  - `hashPassword(plain: string): Promise<string>`, `verifyPassword(plain: string, hash: string): Promise<boolean>` (bcryptjs, cost 10).
  - `signToken(userId: number): string`, `verifyToken(token: string): { userId: number } | null` (jsonwebtoken, `JWT_SECRET`, `expiresIn: "7d"`).
  - `login(username: string, password: string): Promise<{ user: PublicUser; token: string }>` – username so sánh chữ thường; sai hoặc `isActive=false` → `AppError(401, "Sai tên đăng nhập hoặc mật khẩu")`.
  - `AUTH_COOKIE = "pm_token"`; `setAuthCookie(res, token)`, `clearAuthCookie(res)`.
  - `requireAuth: RequestHandler` – đọc cookie, verify, nạp user từ DB; thiếu/sai/không active → `401 {message:"Chưa đăng nhập"}`; gắn `req.user: PublicUser`.
  - `can(user: PublicUser, action: string, resource?: { authorId?: number }): boolean` – `"comment.edit"`/`"comment.delete"` → `resource.authorId === user.id`; mọi action khác → `true`.
  - Routes: `POST /auth/login {username,password}` → `200 {user}` + set cookie; `POST /auth/logout` → `204` + xóa cookie; `GET /auth/me` (requireAuth) → `200 {user}`; `POST /auth/change-password {currentPassword,newPassword}` (requireAuth) → `204`; sai mật khẩu hiện tại → `400 "Mật khẩu hiện tại không đúng"`; mới < 8 ký tự → `400 "Mật khẩu tối thiểu 8 ký tự"`.
  - Trong `createApp`: `app.use("/auth", authRoutes)` rồi `app.use(requireAuth)` trước mọi router khác.
  - Test helpers: `createUser(p?: Partial<{ username; displayName; role; password; isActive }>): Promise<User>` (mặc định username `user<n>`, role `DEV`, password `password123`); `createProject(p?: Partial<{key; name}>)` (mặc định `PRJ`/`Dự án`); `loginAs(user: { username: string }, password = "password123"): Promise<request.Agent>` (agent đã đăng nhập).

- [ ] **Step 1: Viết test (fail)**

```ts
// server/test/auth.test.ts – beforeEach(resetDb)
it("login đúng → 200, trả user không có passwordHash, set cookie httpOnly", async () => {
  await createUser({ username: "minh" });
  const res = await request(createApp()).post("/auth/login").send({ username: "Minh", password: "password123" });
  expect(res.status).toBe(200);
  expect(res.body.user).toMatchObject({ username: "minh", role: "DEV" });
  expect(res.body.user.passwordHash).toBeUndefined();
  expect(res.headers["set-cookie"][0]).toMatch(/pm_token=.*HttpOnly.*SameSite=Lax/i);
});
it("sai mật khẩu → 401", ...);                       // message "Sai tên đăng nhập hoặc mật khẩu"
it("user isActive=false không đăng nhập được → 401", ...);
it("GET /auth/me không cookie → 401 Chưa đăng nhập", ...);
it("GET /auth/me với token rác / ký bằng secret khác → 401", ...);   // Review Focus 5
it("cookie hợp lệ nhưng user bị vô hiệu sau đó → 401", ...);         // Review Focus 1
it("route lạ khi chưa đăng nhập → 401 (requireAuth chặn trước 404)", ...);
it("logout xóa cookie; /auth/me sau đó → 401", ...);
it("change-password: sai mật khẩu hiện tại → 400; mới 7 ký tự → 400; hợp lệ → 204 và login được bằng mật khẩu mới", ...);
// server/test/permissions.test.ts
it("can cho phép mọi action thường", () => expect(can(u, "sprint.start")).toBe(true));
it("chỉ tác giả sửa/xóa comment", () => {
  expect(can(u, "comment.edit", { authorId: u.id })).toBe(true);
  expect(can(u, "comment.delete", { authorId: u.id + 1 })).toBe(false);
});
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement theo Interfaces. Khai báo `req.user` trong `src/types/express.d.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** – `git commit -m "feat(auth): cookie JWT login, requireAuth, can()"`

---

### Task 4: Quản lý user và dự án

**Files:**
- Create: `server/src/services/userService.ts`, `server/src/services/projectService.ts`, `server/src/routes/userRoutes.ts`, `server/src/routes/projectRoutes.ts`
- Modify: `server/src/app.ts`
- Test: `server/test/users.test.ts`, `server/test/project.test.ts`

**Interfaces:**
- Consumes: `requireAuth`, `PublicUser`, `hashPassword`.
- Produces:
  - `GET /users` → `PublicUser[]` sắp theo `displayName`.
  - `POST /users {username, displayName, role, password}` → `201 PublicUser`; thiếu trường / role sai / password < 8 → 400; username (so chữ thường) đã có → `409 "Tên đăng nhập đã tồn tại"`. Username: `^[a-z0-9._-]{3,30}$` sau khi lower-case, sai → 400.
  - `PATCH /users/:id {displayName?, role?, isActive?}` → `200 PublicUser`; `isActive:false` với chính mình → `400 "Không thể vô hiệu hóa chính mình"`; id không tồn tại → 404.
  - `POST /users/:id/reset-password {password}` → 204 (password < 8 → 400).
  - `getProject(): Promise<Project>` (`projectService.ts`) – project có id nhỏ nhất; không có → `AppError(500, "Chưa có dự án")`. Các phase sau dùng hàm này.
  - `GET /project` → `{id, key, name, description}`; `PATCH /project {key?, name?, description?}` → 200; key phải khớp `^[A-Z][A-Z0-9]{1,9}$` → sai 400.

- [ ] **Step 1: Viết test (fail)** – mỗi gạch đầu dòng ở Interfaces là một `it`, gồm Review Focus 2 (`"Minh"` sau khi có `minh` → 409), 3 (tự vô hiệu → 400), 4 (`"prj"`, `"P"`, `"PRJ-1"` → 400; `"ABC2"` → 200).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** – `git commit -m "feat(users): user management and project settings API"`

---

### Task 5: Seed

**Files:**
- Modify: `server/prisma/seed.ts`

**Interfaces:**
- Produces: `seed.ts` export các hàm `seedUsers()`, `seedProject()` và `main()` gọi lần lượt sau khi TRUNCATE toàn bộ bảng (dùng cùng câu lệnh với `resetDb`). Các phase sau thêm `seedTickets()`, `seedSprints()`, `seedComments()`, `seedWbs()` vào `main()`.

Dữ liệu: project `PRJ` "Mini Jira"; 10 user, mật khẩu `password123`: `po1` Nguyễn An (PO), `po2` Trần Bình (PO), `ba1` Lê Chi (BA), `ba2` Phạm Dung (BA), `ba3` Hoàng Giang (BA), `dev1` Vũ Hà (DEV), `dev2` Đỗ Khánh (DEV), `dev3` Bùi Lan (DEV), `dev4` Đặng Minh (DEV), `dev5` Ngô Nam (DEV); `profilePictureUrl` lần lượt `p1.jpeg`…`p10.jpeg` (đã có trong `client/public`).

- [ ] **Step 1:** Viết seed. Run `npm run seed` → in số user/project; chạy lần 2 không lỗi.
- [ ] **Step 2:** `npm run dev` rồi `curl -i -X POST localhost:8000/auth/login -H "content-type: application/json" -d '{"username":"po1","password":"password123"}'` → 200 + `Set-Cookie: pm_token=…`.
- [ ] **Step 3: Commit** – `git commit -m "feat(seed): users and project"`

---

### Task 6: Client – proxy, API layer, login, khung trang, dọn trang cũ

**Files:**
- Modify: `client/next.config.mjs`, `client/.env.local`, `client/src/state/api.ts` (viết lại), `client/src/app/dashboardWrapper.tsx`, `client/src/components/Sidebar/index.tsx`, `client/src/components/Navbar/index.tsx`, `client/src/app/layout.tsx` (title "Mini Jira", `lang="vi"`), `client/src/app/page.tsx`, `client/package.json`
- Create: `client/src/middleware.ts`, `client/src/app/login/page.tsx`, `client/src/components/ComingSoon/index.tsx`, `client/src/app/{backlog,board,tickets,epics,wbs}/page.tsx`
- Delete: `client/src/app/{home,priority,projects,search,teams,timeline}/`, `client/src/components/{ModalNewTask,ProjectCard,TaskCard,UserCard}/`; gỡ `gantt-task-react`

**Interfaces:**
- Consumes: API Task 3–4.
- Produces (`client/src/state/api.ts`):
  - Types: `Role = "PO" | "BA" | "DEV"`, `User` (= PublicUser), `UserRef`, `Project`.
  - `baseQuery = fetchBaseQuery({ baseUrl: "/api", credentials: "include" })`, bọc lại: nếu 401 và URL không phải `auth/login`/`auth/me` → `window.location.href = "/login"`.
  - `tagTypes: ["Me", "Users", "Project"]` (phase sau thêm).
  - Hooks: `useMeQuery`, `useLoginMutation`, `useLogoutMutation`, `useChangePasswordMutation`, `useGetUsersQuery`, `useCreateUserMutation`, `useUpdateUserMutation`, `useResetPasswordMutation`, `useGetProjectQuery`, `useUpdateProjectMutation`.
  - `ROLE_LABEL: Record<Role, string> = { PO: "PO", BA: "BA", DEV: "Dev" }`.
- `next.config.mjs`: `rewrites: [{ source: "/api/:path*", destination: \`${process.env.API_URL || "http://localhost:8000"}/:path*\` }]`.
- `middleware.ts`: nếu không có cookie `pm_token` và path ≠ `/login` → redirect `/login`; có cookie và path = `/login` → redirect `/`. `matcher: ["/((?!api|_next|favicon.ico|.*\\.(?:png|jpg|jpeg|svg)).*)"]`.
- `dashboardWrapper`: path `/login` → chỉ render `children` (không Sidebar/Navbar).
- Sidebar: tên dự án (`useGetProjectQuery`) ở khối đầu; links: Việc của tôi `/`, Backlog `/backlog`, Board `/board`, Tickets `/tickets`, Epics `/epics`, WBS `/wbs`, Users `/users`, Settings `/settings`. Bỏ khối Projects/Priority.
- Navbar: bỏ ô search; bên phải: nút dark mode (giữ), tên hiển thị + nhãn vai trò (`useMeQuery`), nút "Đăng xuất" (gọi logout → `window.location.href="/login"`). Khối chuông thêm ở Phase 4.
- Login page: form username/password, nút "Đăng nhập", hiện message lỗi API; thành công → `router.replace("/")`.
- `ComingSoon({ title })`: tiêu đề + "Đang xây dựng". Các trang `/`, `/backlog`, `/board`, `/tickets`, `/epics`, `/wbs` dùng tạm.

- [ ] **Step 1:** Implement theo Interfaces; xóa thư mục cũ; `npm uninstall gantt-task-react`.
- [ ] **Step 2:** `cd client && npm run lint && npm run build` → không lỗi.
- [ ] **Step 3: Kiểm tra tay** (server `npm run dev`, client `npm run dev`): vào `localhost:3000` → chuyển `/login`; sai mật khẩu → hiện lỗi; `po1/password123` → vào `/`, sidebar đủ 8 mục, navbar hiện "Nguyễn An · PO"; Đăng xuất → về `/login`.
- [ ] **Step 4: Commit** – `git commit -m "feat(client): api proxy, login, new navigation, remove tutorial pages"`

---

### Task 7: Client – trang Users và Settings

**Files:**
- Modify: `client/src/app/users/page.tsx` (viết lại), `client/src/app/settings/page.tsx` (viết lại)
- Create: `client/src/app/users/UserFormModal.tsx`

**Interfaces:**
- Consumes: hooks Task 6; `components/Modal` hiện có.
- Users: DataGrid cột Ảnh, Tên hiển thị, Username, Vai trò, Trạng thái (Hoạt động/Đã vô hiệu), Thao tác (Sửa, Đặt lại mật khẩu, Vô hiệu/Kích hoạt). Nút "Thêm người dùng" mở `UserFormModal` (username, tên hiển thị, vai trò, mật khẩu ban đầu). Lỗi API hiện trong modal.
- Settings: khối "Đổi mật khẩu" (hiện tại, mới, nhập lại – client kiểm tra khớp); khối "Dự án" (tên, mã, mô tả) → `useUpdateProjectMutation`; thông báo thành công/lỗi inline.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** `npm run lint && npm run build` → không lỗi.
- [ ] **Step 3: Kiểm tra tay:** tạo user `test1` → đăng xuất, đăng nhập `test1` được; vô hiệu `test1` → đăng nhập bị từ chối; đổi mã dự án `ABC` → sidebar không lỗi; đổi mật khẩu của mình rồi đăng nhập lại.
- [ ] **Step 4: Commit** – `git commit -m "feat(client): users management and settings pages"`
