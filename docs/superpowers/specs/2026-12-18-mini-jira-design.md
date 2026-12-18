# Thiết kế: Mini-Jira cho team nhỏ

Ngày: 2026-12-18 · Trạng thái: chờ duyệt

Các chỗ đánh dấu *(quyết định của người viết)* là do Claude tự quyết sau vòng review, người dùng chưa xác nhận.

## 1. Mục đích và lý do

Mở rộng app quản lý project hiện có (bản dựng từ tutorial) thành công cụ quản lý công việc kiểu Jira nhưng **đơn giản**, cho một team ~10 người (PO, BA, Dev) dùng hằng ngày, ít cấu hình, team tự bảo trì được.

Thành công = team bỏ được Jira/Excel cho các việc: ghi ticket, lập sprint, theo dõi board, trao đổi trên ticket, xem tiến độ sprint/epic, giữ tài liệu WBS gắn với ticket.

## 2. Mục tiêu / Ngoài phạm vi / Điều không được xảy ra

**Mục tiêu (MVP)**: đăng nhập; ticket Epic/Story/Task/Bug/Sub-task; workflow 4 trạng thái; backlog; sprint + board; comment + @mention + chuông thông báo; lịch sử thay đổi; WBS; tìm kiếm/lọc; xem tiến độ.

**Ngoài phạm vi**: workflow tùy biến, automation, burndown và báo cáo nâng cao, tích hợp ngoài (Slack, Git, email), nhiều dự án / multi-tenant, app mobile, file đính kèm, nhập WBS từ file, phân quyền theo vai trò (xem §4), websocket/realtime.

**Không được xảy ra (anti-goals)**:
- Thay đổi ticket mà không có dòng lịch sử tương ứng.
- Hai ticket trùng mã, hoặc mã cũ bị dùng lại.
- Hai sprint cùng Active.
- Thêm cấu hình/màn hình quản trị mà team 10 người không cần.

## 3. Ràng buộc

- Giữ stack hiện có: server Express 4 + TypeScript + Prisma 5 + PostgreSQL; client Next.js 14 (App Router) + Redux Toolkit/RTK Query + Tailwind + MUI DataGrid + react-dnd. Không đổi framework. Thêm thư viện nhỏ được phép (bcrypt, jsonwebtoken, cookie-parser, vitest, supertest, react-markdown).
- Mọi thay đổi schema qua Prisma migration (`prisma migrate dev`), không sửa tay.
- DB hiện chỉ có dữ liệu mẫu → được phép đổi schema mạnh tay, viết lại seed.
- Có test cho logic nghiệp vụ chính: chuyển trạng thái, sprint, đăng nhập/quyền comment, sắp thứ tự backlog, mã ticket.
- Ưu tiên đơn giản, dễ bảo trì hơn hiệu năng (10 user).

## 4. Các quyết định đã chốt với người dùng

1. **Đăng nhập** tự làm: username + mật khẩu (băm bcrypt), JWT trong cookie httpOnly. Không có trang tự đăng ký; tài khoản do người đã đăng nhập tạo ở trang Users.
2. **Một dự án** duy nhất trong MVP.
3. **Không phân quyền theo vai trò**: mọi người đã đăng nhập làm được mọi việc (kể cả quản lý user, sprint, xóa ticket). Vai trò PO/BA/Dev chỉ là nhãn hiển thị/lọc. Ngoại lệ duy nhất: **comment chỉ người viết sửa/xóa được**. Mọi kiểm tra quyền đi qua một hàm duy nhất (`can(user, action, resource)`) – hiện luôn cho phép trừ quy tắc comment – để sau này siết lại chỉ sửa một chỗ.
4. **Dữ liệu hiện có là dữ liệu mẫu**: migration đổi schema trực tiếp, seed viết lại.
5. **Chuyển trạng thái tự do** giữa To Do / In Progress / In Review / Done (kể cả lùi).
6. **Backlog nhóm theo priority** (Urgent > High > Medium > Low); kéo thả chỉ đổi thứ tự trong nhóm; thả sang nhóm khác thì priority của ticket đổi theo nhóm đó (có ghi lịch sử). Ticket mới vào cuối nhóm priority của nó.
7. **Có chuông thông báo trong app** khi bị @mention hoặc được giao ticket.
8. **WBS là kho tài liệu dạng cây** liên kết tới ticket, không phải công cụ lập kế hoạch. Xuất CSV có; nhập không.
9. **Dọn trang cũ theo đề xuất** (§6.9) và **có phần xem tiến độ** (số ticket/%, story point/%).
10. **Cách xây dựng**: phương án A (§5).

## 5. Các cách đã cân nhắc

| | Mô tả | Được | Mất |
|---|---|---|---|
| **A (chọn)** | Thêm tầng service cho logic nghiệp vụ; test Vitest + Supertest trên Postgres thật dựng bằng docker compose | Test bắt lỗi thật (giao dịch, ràng buộc, đánh số); migration được kiểm tra mỗi lần chạy test | Cần Docker khi chạy test; test chậm hơn vài giây |
| B | Giữ logic trong controller, test Jest với Prisma giả | Không cần Docker, test nhanh | Phần dễ sai nhất (rank, complete sprint, mã ticket) không được kiểm tra thật |
| C | Gộp server vào Next.js API routes | Một app | Trái ràng buộc "không đổi framework" – loại |

Chọn A vì phần rủi ro của hệ thống nằm ở logic gắn với database.

## 6. Thiết kế

### 6.1 Hạ tầng và cấu trúc server

- `docker-compose.yml` ở gốc repo: Postgres 16 cho dev (`pm_dev`) và test (`pm_test`, có thể cùng container, khác database).
- `server/.env.example` (commit) với `DATABASE_URL`, `JWT_SECRET`, `PORT=8000`, `CLIENT_ORIGIN=http://localhost:3000`. Client đã trỏ `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`.
- `server/src/lib/prisma.ts`: một `PrismaClient` dùng chung (thay cho mỗi controller tự `new`).
- Tách `app.ts` (tạo express app, export) khỏi `index.ts` (listen) để Supertest dùng được.
- `server/src/services/`: logic nghiệp vụ (ticket, backlog rank, sprint, activity, notification, wbs). Controller chỉ parse request → gọi service → trả response.
- `server/src/middleware/auth.ts`: đọc JWT từ cookie, gắn `req.user`; mọi route trừ `POST /auth/login` đều yêu cầu đăng nhập (401 nếu không).
- Lỗi nghiệp vụ ném `AppError(status, message)`; một error-handler chung trả JSON `{ message }`.
- **Cùng origin qua proxy** *(quyết định của người viết)*: client gọi API qua đường dẫn `/api/*`, Next.js `rewrites` chuyển tiếp sang server (`API_URL`, mặc định `http://localhost:8000`). Nhờ vậy cookie JWT luôn là cookie cùng site (`SameSite=Lax`, `Secure` khi production), `middleware.ts` của Next.js thấy cookie để chuyển hướng về `/login`, và không phụ thuộc cách deploy sau này. `NEXT_PUBLIC_API_BASE_URL` đổi thành `/api`. CORS ở server chỉ còn cần cho dev trực tiếp, không bắt buộc.
- Deploy production (pm2/EC2 như cấu hình cũ) **ngoài phạm vi MVP**; Docker chỉ dùng cho dev/test, Postgres production cấu hình riêng qua `DATABASE_URL`.
- Migration cũ `20241106154103_init` bị **xóa và thay bằng một migration init mới** (chỉ có dữ liệu mẫu, không có DB deploy nào cần giữ). Các phase sau thêm migration nối tiếp như bình thường.
- Test: Vitest + Supertest; script `npm test` chạy `prisma migrate reset --force --skip-seed` trên `pm_test` rồi chạy test; mỗi file test tự dọn dữ liệu (truncate) trước mỗi test.

### 6.2 Mô hình dữ liệu (Prisma)

Thay toàn bộ schema cũ. Bỏ: `Team`, `ProjectTeam`, `TaskAssignment`, `Attachment`, cột `cognitoId`. Đổi `Task` → `Ticket`.

```
enum Role         { PO BA DEV }
enum TicketType   { EPIC STORY TASK BUG SUBTASK }
enum TicketStatus { TODO IN_PROGRESS IN_REVIEW DONE }
enum Priority     { URGENT HIGH MEDIUM LOW }
enum Severity     { CRITICAL MAJOR MINOR TRIVIAL }
enum SprintState  { PLANNED ACTIVE COMPLETED }

User        id, username (unique), displayName, passwordHash, role, profilePictureUrl?, isActive (default true), createdAt
Project     id, key (unique, vd "PRJ"), name, description?, nextTicketNumber (default 1)
Ticket      id, projectId, number (unique cùng projectId), type, title, description?,
            status (default TODO), priority (default MEDIUM), storyPoints?,
            epicId? → Ticket (chỉ khi type ∈ STORY/TASK/BUG),
            parentId? → Ticket (bắt buộc khi type = SUBTASK; cha ∈ STORY/TASK/BUG),
            sprintId?, backlogRank (string, xem §6.4),
            severity?, stepsToReproduce?, environment? (chỉ dùng cho BUG),
            startDate?, dueDate?, tags?,
            reporterId → User, assigneeId? → User, createdAt, updatedAt, deletedAt?
Sprint      id, projectId, name, goal?, startDate, endDate, state, startedAt?, completedAt?
Comment     id, ticketId, authorId, body, createdAt, updatedAt, editedAt?
Activity    id, ticketId, actorId, kind (CREATED|FIELD_CHANGED|COMMENT_ADDED|COMMENT_EDITED|COMMENT_DELETED|DELETED),
            field?, oldValue?, newValue?, createdAt
Notification id, userId, kind (MENTION|ASSIGNED), ticketId, actorId, commentId?, readAt?, createdAt
WbsNode     id, projectId, parentId? → WbsNode, position (int, thứ tự giữa anh em), name, description? (Markdown),
            ownerId? → User, estimate? (số giờ, decimal), createdAt, updatedAt
WbsLink     wbsNodeId, ticketId (khóa chính kép)
```

Ghi chú:
- **Mã ticket** = `Project.key + "-" + Ticket.number`. Cấp số bằng cách tăng `nextTicketNumber` trong cùng giao dịch tạo ticket (`UPDATE … RETURNING`), nên không trùng khi tạo đồng thời. Không bao giờ dùng lại số.
- **Xóa ticket** = xóa mềm (`deletedAt`), ẩn khỏi mọi danh sách; giữ lại để lịch sử/thông báo/link WBS cũ không gãy. Xóa Epic thì các ticket con bỏ liên kết epic (`epicId = null`); xóa ticket cha thì xóa mềm luôn sub-task.
- **Đổi mã dự án** (Settings) chỉ đổi phần hiển thị; số ticket giữ nguyên.
- Mã WBS (1, 1.1, 1.1.1) **không lưu**, tính từ `parentId` + `position` khi trả cây.

### 6.3 Ticket

- Phân cấp: Epic ⟵ Story/Task/Bug (epic không bắt buộc) ⟵ Sub-task (cha bắt buộc). Epic không vào sprint, không lên board. Sub-task không chọn sprint riêng: luôn cùng sprint với cha (khi cha đổi sprint, sub-task đổi theo; khi tạo sub-task, lấy sprint của cha).
- Không cho đổi loại ticket sang/từ EPIC hoặc SUBTASK nếu làm vỡ phân cấp (vd epic đang có con) → lỗi 400. Đổi giữa STORY/TASK/BUG tự do (đổi khỏi BUG thì giữ nguyên dữ liệu trường Bug nhưng ẩn).
- Trạng thái: 4 giá trị, chuyển tự do. Epic cũng có trạng thái (người dùng tự đổi); tiến độ epic tính từ con.
- Trang chi tiết ticket (`/tickets/PRJ-123`): trái – tiêu đề, mô tả (Markdown), trường Bug, danh sách sub-task, "Tài liệu WBS liên quan"; phải – loại, trạng thái, priority, người được giao, người tạo, story point, epic, sprint, ngày tạo/cập nhật; dưới – tab Comments / Lịch sử.
- Tạo ticket: một modal dùng chung (thay `ModalNewTask`), các trường hiện/ẩn theo loại.

### 6.4 Backlog

- Backlog = ticket chưa xóa, `sprintId = null`, loại ≠ EPIC, ≠ SUBTASK (sub-task hiển thị lồng dưới cha, không là dòng riêng), trạng thái ≠ DONE.
- Hiển thị 4 nhóm Urgent / High / Medium / Low; trong nhóm sắp theo `backlogRank`.
- `backlogRank` dùng chuỗi sắp xếp kiểu "fractional index" (thư viện `fractional-indexing`), để kéo thả chỉ sửa đúng 1 dòng. Thứ tự trong sprint cũng dùng cột này.
- API `POST /tickets/:id/move` nhận `{ beforeId?, afterId?, priority?, sprintId? | null }`: server tính rank mới giữa hai hàng xóm, đổi priority nếu thả sang nhóm khác, đổi sprint nếu thả vào/ra sprint – tất cả trong một giao dịch, ghi Activity cho mỗi trường đổi.
- Trang Backlog hiển thị cùng lúc: các sprint Planned/Active (mỗi sprint một khối) phía trên, Backlog phía dưới; kéo ticket qua lại giữa các khối. Trong khối sprint, thứ tự theo rank (không nhóm priority).

### 6.5 Sprint và Board

- Trạng thái Planned → Active → Completed. Tối đa **một** Active (kiểm tra trong service + chỉ mục unique có điều kiện trên `state = ACTIVE`; Prisma không khai báo được loại chỉ mục này nên tạo migration bằng `prisma migrate dev --create-only` rồi thêm câu SQL vào file migration đó – vẫn là migration, không sửa DB bằng tay).
- Tạo / sửa sprint: tên, mục tiêu, ngày bắt đầu, ngày kết thúc (kết thúc ≥ bắt đầu).
- **Start**: chỉ khi sprint đang Planned và chưa có sprint Active.
- **Complete**: chỉ sprint Active. Nhận `{ moveTo: "backlog" | sprintId | "new" }`. Xét theo **ticket cha** *(quyết định của người viết)*: ticket chưa DONE chuyển tới đích **cùng toàn bộ sub-task của nó** (kể cả sub-task đã DONE); ticket DONE ở lại cùng toàn bộ sub-task (kể cả sub-task chưa DONE – hộp thoại Complete cảnh báo danh sách các trường hợp này). Nhờ vậy quy tắc "sub-task cùng sprint với cha" không bao giờ bị vỡ; nếu `"new"` thì tạo sprint Planned mới tên mặc định "<tên cũ> (tiếp)". Ticket DONE ở lại. Ghi Activity "Sprint: A → B" cho từng ticket chuyển. Toàn bộ trong một giao dịch.
- Ticket chuyển về backlog được đặt cuối nhóm priority của nó.
- Không xóa sprint Active/Completed; sprint Planned xóa được, ticket trong đó về backlog.
- **Board** (`/board`): sprint Active, 4 cột trạng thái, thẻ hiện mã, tiêu đề, loại, priority, avatar người được giao, story point; sub-task là thẻ riêng có dòng "↳ PRJ-12". Lọc nhanh theo người được giao. Không có sprint Active → nhắc start sprint (link sang Backlog). Làm lại từ `BoardView` hiện có.

### 6.6 Comment, @mention, thông báo

- Comment xếp cũ → mới; hiện "(đã sửa)" nếu `editedAt`. Chỉ tác giả sửa/xóa (403 nếu khác). Xóa cứng, ghi Activity COMMENT_DELETED.
- @mention: gõ `@` hiện gợi ý user; lưu trong body dạng `@[displayName](userId)`; hiển thị thành tên tô đậm. Khi tạo/sửa comment, server tách userId được mention **mới** (sửa comment không thông báo lại người đã được báo) → tạo Notification MENTION.
- Giao ticket cho ai (tạo hoặc đổi assignee) → Notification ASSIGNED cho người đó.
- Không tạo thông báo cho chính người thao tác.
- Navbar: chuông + số chưa đọc; dropdown 20 thông báo mới nhất; bấm → mở ticket + đánh dấu đã đọc; nút "Đánh dấu đã đọc tất cả". Client poll `GET /notifications/unread-count` mỗi 30 giây (RTK Query `pollingInterval`).

### 6.7 Lịch sử thay đổi

- Ghi trong service, cùng giao dịch với thay đổi. Trường theo dõi: status, assignee, priority, sprint, epic, parent, type, title (cũ/mới), description ("đã sửa mô tả", không lưu nội dung), storyPoints, severity, stepsToReproduce/environment ("đã sửa"), dueDate. Cộng: tạo, xóa, thêm/sửa/xóa comment.
- `oldValue`/`newValue` lưu dạng chuỗi hiển thị được (vd tên người, tên sprint, mã epic) tại thời điểm thay đổi.
- Tab Lịch sử hiện mới nhất trước: "Minh đổi Trạng thái: In Progress → In Review · 10:32 18/12".

### 6.8 WBS

- Một cây cho dự án (`/wbs`). Trái: cây có thể thu gọn, kéo thả để đổi thứ tự/đổi cha (chặn thả vào chính con cháu của nó). Phải: chi tiết node – tên, mô tả Markdown (sửa/xem), người phụ trách, ước lượng (giờ), danh sách ticket liên kết (thêm bằng ô tìm theo mã/tiêu đề, kể cả epic; gỡ được).
- Mỗi node hiện nhãn "x/y Done" từ ticket liên kết trực tiếp (không cộng dồn lên cha).
- Xóa node: xóa luôn cả cây con (hỏi xác nhận, nêu số node con); liên kết ticket bị gỡ, ticket không ảnh hưởng.
- Xuất CSV (`GET /wbs/export.csv`, UTF-8 có BOM để Excel đọc tiếng Việt): cột Mã, Tên, Người phụ trách, Ước lượng, Ticket liên kết (mã, ngăn bởi dấu phẩy), Tiến độ.
- Thay đổi WBS **không** ghi Activity của ticket (trừ khi gắn/gỡ link – cũng không ghi, cho gọn).

### 6.9 Trang và điều hướng

Sidebar: **Việc của tôi · Backlog · Board · Tickets · Epics · WBS · Users · Settings**. Đăng xuất ở Navbar.

| Trang | Nội dung |
|---|---|
| `/login` | Đăng nhập; chưa đăng nhập vào trang khác → chuyển về đây |
| `/` Việc của tôi | Ticket được giao cho tôi chưa Done (theo trạng thái); khối **Tiến độ sprint đang chạy**: ticket Done/tổng + %, story point Done/tổng + %, thanh màu theo 4 trạng thái, số ngày còn lại, bảng theo người (Done/được giao) |
| `/backlog` | §6.4 |
| `/board` | §6.5 |
| `/tickets` | Bảng (MUI DataGrid) mọi ticket; lọc: loại, trạng thái, người được giao, sprint (gồm "Backlog"), epic, priority; ô tìm theo mã hoặc tiêu đề (không phân biệt hoa thường); bộ lọc lưu trên URL query để chia sẻ link |
| `/tickets/[key]` | Chi tiết ticket §6.3 |
| `/epics` | Danh sách epic + thanh tiến độ (số ticket Done/tổng + %, story point Done/tổng + %); bấm → trang chi tiết epic |
| `/wbs` | §6.8 |
| `/users` | Danh sách; tạo tài khoản (username, tên hiển thị, vai trò, mật khẩu ban đầu); đổi vai trò; đặt lại mật khẩu; vô hiệu hóa (không xóa, để giữ lịch sử) |
| `/settings` | Đổi mật khẩu của mình; sửa tên + mã dự án |

Bỏ: List/Table/Timeline view của project, trang Timeline, 5 trang Priority, Teams, nút tạo project, trang Search cũ (thay bằng `/tickets`). Sửa `ProjectCard`/`TaskCard`/... cho khớp hoặc xóa nếu không dùng.

Cách tính tiến độ *(quyết định của người viết)*: chỉ đếm **Story/Task/Bug** – không đếm Epic, không đếm Sub-task (tránh đếm trùng story point giữa cha và con). Tiến độ epic = các Story/Task/Bug có `epicId` là epic đó. Tiến độ sprint và bảng theo người = các Story/Task/Bug trong sprint (theo người được giao của ticket đó). Story point trống tính 0. Sub-task vẫn hiện trên board, chỉ không vào số liệu.

### 6.10 Seed

Viết lại seed: 1 project `PRJ`; ~10 user (2 PO, 3 BA, 5 Dev) với mật khẩu mặc định ghi trong README; 3 epic; ~30 ticket đủ loại (có sub-task, bug có trường riêng); 1 sprint Completed, 1 Active, 1 Planned; vài comment có mention; một cây WBS nhỏ có liên kết.

### 6.11 Test bắt buộc (server)

- Auth: login đúng/sai; route bảo vệ trả 401 khi chưa đăng nhập; user bị vô hiệu không đăng nhập được.
- Mã ticket: tăng dần, không trùng khi tạo đồng thời, không dùng lại sau xóa.
- Phân cấp: sub-task bắt buộc có cha hợp lệ; epic không vào sprint; sub-task theo sprint cha.
- Trạng thái: chuyển tự do giữa 4 giá trị; giá trị lạ bị từ chối; mỗi lần đổi có Activity.
- Backlog: move trong nhóm giữ thứ tự đúng; thả sang nhóm khác đổi priority; ticket mới vào cuối nhóm.
- Sprint: không start khi đã có Active; complete chuyển ticket chưa Done đúng đích (backlog / sprint có sẵn / sprint mới), ticket Done ở lại; sub-task luôn đi theo cha trong cả hai trường hợp.
- Comment: không sửa/xóa comment người khác (403).
- Thông báo: mention và giao việc tạo thông báo đúng người, không tự báo cho mình, sửa comment không báo lại.

Client không bắt buộc test tự động trong MVP; mỗi phase kiểm tra tay theo checklist trong plan.

## 7. Các phase

Mỗi phase kết thúc ở trạng thái chạy được, có test, có migration riêng. Thứ tự khác gợi ý ban đầu ở hai chỗ: lịch sử thay đổi đi cùng ticket (để không phải gắn lại vào mọi chỗ sửa ticket sau này), và tìm kiếm/lọc đi cùng trang Tickets (vì trang danh sách cần lọc ngay từ đầu).

1. **Nền tảng & đăng nhập** – docker compose, `.env.example`, Vitest + Supertest, Prisma dùng chung, tách app/index, error handler; schema mới (User, Project) + migration; auth (login/logout/me), middleware; trang Login, Users, Settings; sidebar mới, dọn trang cũ; seed user + project.
2. **Ticket, Epic, lịch sử, tìm kiếm** – Ticket (mọi loại, phân cấp, mã ticket, trường Bug, xóa mềm) + Activity; trang Tickets (lọc + tìm), chi tiết ticket (tab Lịch sử), Epics + tiến độ epic; seed ticket.
3. **Backlog, Sprint, Board, tiến độ sprint** – rank, move, sprint vòng đời, trang Backlog, Board, trang Việc của tôi + khối tiến độ; seed sprint.
4. **Comment, @mention, thông báo** – Comment, Notification (mention + giao việc), chuông, poll.
5. **WBS** – cây, chi tiết node Markdown, liên kết ticket, nhãn tiến độ, xuất CSV.

Mỗi phase có plan riêng (`docs/superpowers/plans/`), chỉ code khi plan đã duyệt.

## 8. Để người xây dựng tự quyết

Tên file/thư mục cụ thể ngoài những gì nêu trên; cách validate request (thủ công hay zod); thư viện cây kéo thả cho WBS (ưu tiên dùng react-dnd có sẵn); chi tiết giao diện, màu, icon trong khuôn Tailwind/MUI hiện có; thời hạn JWT (gợi ý 7 ngày); độ dài tối thiểu mật khẩu (gợi ý 8).
