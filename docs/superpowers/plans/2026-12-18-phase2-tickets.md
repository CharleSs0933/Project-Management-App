# Phase 2 – Ticket, Epic, lịch sử, tìm kiếm · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ticket đủ loại (Epic/Story/Task/Bug/Sub-task) với mã `PRJ-n`, phân cấp, trường Bug, xóa mềm, lịch sử thay đổi ghi trong cùng giao dịch; trang Tickets (lọc + tìm), chi tiết ticket, Epics + tiến độ.

**Architecture:** `ticketService` là nơi duy nhất sửa ticket; mọi thao tác chạy trong `prisma.$transaction` và gọi `recordChanges` để ghi Activity. Hàm thuần (`rank`, `ticketKey`, `progress`, `labels`, `diffTicket`) nằm ở `server/src/domain/` và có unit test.

**Tech Stack:** như Phase 1; client thêm `react-markdown`.

**Spec:** `docs/superpowers/specs/2026-12-18-mini-jira-design.md` (§6.2 Ticket/Activity, §6.3, §6.7, §6.9 `/tickets`, `/tickets/[key]`, `/epics`, cách tính tiến độ, §6.11)

## Global Constraints

- Như Phase 1 (xem plan Phase 1).
- Trạng thái chuyển tự do giữa `TODO | IN_PROGRESS | IN_REVIEW | DONE`; nhãn hiển thị "To Do", "In Progress", "In Review", "Done".
- Priority `URGENT | HIGH | MEDIUM | LOW` (mặc định MEDIUM), nhãn "Urgent", "High", "Medium", "Low". Severity `CRITICAL | MAJOR | MINOR | TRIVIAL`.
- Mã ticket = `Project.key + "-" + number`; số không bao giờ dùng lại; URL dùng mã, server chỉ đọc phần số.
- Tiến độ chỉ đếm STORY/TASK/BUG; story point trống = 0; `percent = total ? Math.round(done*100/total) : 0`.
- Ticket đã xóa mềm (`deletedAt != null`) không xuất hiện ở bất kỳ API danh sách nào và GET theo mã trả 404.

## Review Focus

1. Tạo song song nhiều ticket → số không trùng, liền mạch. Test Task 3.
2. Gán epic là ticket không phải EPIC / đã xóa, hoặc cha sub-task là EPIC/SUBTASK → 400. Test Task 3.
3. Mã ticket viết thường hoặc prefix cũ (`prj-5`, `OLD-5`) vẫn mở được ticket số 5. Test Task 4.
4. PATCH không đổi giá trị nào (gửi lại giá trị cũ) → không sinh Activity. Test Task 4.
5. Tìm kiếm `q` có ký tự đặc biệt (`%`, `_`) hoặc là mã ticket (`PRJ-12`) → không lỗi, mã thì khớp đúng ticket. Test Task 5.

---

### Task 1: Hàm thuần domain (rank, key, nhãn, tiến độ)

**Files:**
- Create: `server/src/domain/rank.ts`, `server/src/domain/ticketKey.ts`, `server/src/domain/labels.ts`, `server/src/domain/progress.ts`
- Test: `server/test/domain.test.ts`

**Interfaces:**
- Produces:
  - `rankBetween(a: string | null, b: string | null): string` – chuỗi trên bảng `0-9a-z`, kết quả `a < r < b` (so sánh chuỗi JS); `null` = không giới hạn; không bao giờ kết thúc bằng `"0"`.
  - `compareRank(a: string, b: string): number` – so sánh chuỗi thuần (không dùng `localeCompare`). **Luôn sắp thứ tự rank trong JS**, không dựa vào ORDER BY của DB (collation Postgres không phải byte-order).
  - `formatTicketKey(projectKey: string, n: number): string`; `parseTicketKey(key: string): number | null` – khớp `/^[A-Za-z][A-Za-z0-9]*-(\d+)$/`.
  - `STATUS_LABEL`, `PRIORITY_LABEL`, `TYPE_LABEL` (`EPIC:"Epic", STORY:"Story", TASK:"Task", BUG:"Bug", SUBTASK:"Sub-task"`), `SEVERITY_LABEL`, `PRIORITY_ORDER = ["URGENT","HIGH","MEDIUM","LOW"]`, `STATUS_ORDER`.
  - `type Progress = { tickets: { done: number; total: number; percent: number }; points: { done: number; total: number; percent: number } }`; `computeProgress(items: { type: TicketType; status: TicketStatus; storyPoints: number | null }[]): Progress` – bỏ qua EPIC và SUBTASK.

Thuật toán `rankBetween` (test không tự xác định được):
```ts
const D = "0123456789abcdefghijklmnopqrstuvwxyz";
export function rankBetween(a: string | null, b: string | null): string {
  let out = "", i = 0;
  for (;;) {
    const da = a !== null && i < a.length ? D.indexOf(a[i]) : 0;
    const db = b !== null && i < b.length ? D.indexOf(b[i]) : 36;
    if (da === db) { out += D[da]; i++; continue; }
    const mid = b === null ? da + 1 : Math.floor((da + db) / 2);   // nối đuôi tăng 1 bậc để chuỗi dài chậm
    if (mid > da && mid < db) return out + D[mid];
    out += D[da]; b = null; i++;
  }
}
```

- [ ] **Step 1: Viết test (fail)**
```ts
it("rankBetween(null,null) = '1'", () => expect(rankBetween(null, null)).toBe("1"));
it("nối đuôi tăng dần và đúng thứ tự 1000 lần", () => {
  let r: string | null = null; const all: string[] = [];
  for (let k = 0; k < 1000; k++) { r = rankBetween(r, null); all.push(r); }
  expect([...all].sort(compareRank)).toEqual(all);
  expect(all[999].length).toBeLessThan(45);
});
it("chèn giữa ngẫu nhiên 500 lần luôn a<r<b và không kết thúc bằng '0'", ...);
it("chèn đầu: rankBetween(null, '1') < '1'", ...);
it("parseTicketKey", () => {
  expect(parseTicketKey("PRJ-12")).toBe(12); expect(parseTicketKey("prj-5")).toBe(5);
  expect(parseTicketKey("OLD2-7")).toBe(7); expect(parseTicketKey("12")).toBeNull(); expect(parseTicketKey("PRJ-x")).toBeNull();
});
it("computeProgress bỏ epic/subtask, point null = 0, percent làm tròn", () => {
  expect(computeProgress([
    { type: "STORY", status: "DONE", storyPoints: 3 }, { type: "BUG", status: "TODO", storyPoints: null },
    { type: "TASK", status: "IN_REVIEW", storyPoints: 5 }, { type: "SUBTASK", status: "DONE", storyPoints: 8 },
    { type: "EPIC", status: "DONE", storyPoints: 13 },
  ])).toEqual({ tickets: { done: 1, total: 3, percent: 33 }, points: { done: 3, total: 8, percent: 38 } });
  expect(computeProgress([]).tickets.percent).toBe(0);
});
```
- [ ] **Step 2:** `npm test -- domain` → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** – `git commit -m "feat(domain): rank, ticket key, labels, progress helpers"`

---

### Task 2: Schema Ticket + Activity

**Files:** Modify `server/prisma/schema.prisma`; migration `tickets`.

**Interfaces:**
- Produces (Prisma):
```prisma
enum TicketType   { EPIC STORY TASK BUG SUBTASK }
enum TicketStatus { TODO IN_PROGRESS IN_REVIEW DONE }
enum Priority     { URGENT HIGH MEDIUM LOW }
enum Severity     { CRITICAL MAJOR MINOR TRIVIAL }
enum ActivityKind { CREATED FIELD_CHANGED COMMENT_ADDED COMMENT_EDITED COMMENT_DELETED DELETED }
model Ticket {
  id Int @id @default(autoincrement())
  projectId Int; project Project @relation(fields:[projectId], references:[id])
  number Int
  type TicketType; title String; description String?
  status TicketStatus @default(TODO); priority Priority @default(MEDIUM); storyPoints Int?
  epicId Int?;   epic   Ticket? @relation("EpicChildren", fields:[epicId], references:[id]);   epicChildren Ticket[] @relation("EpicChildren")
  parentId Int?; parent Ticket? @relation("Subtasks", fields:[parentId], references:[id]);      subtasks     Ticket[] @relation("Subtasks")
  backlogRank String
  severity Severity?; stepsToReproduce String?; environment String?
  startDate DateTime?; dueDate DateTime?; tags String?
  reporterId Int; reporter User @relation("Reporter", fields:[reporterId], references:[id])
  assigneeId Int?; assignee User? @relation("Assignee", fields:[assigneeId], references:[id])
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; deletedAt DateTime?
  activities Activity[]
  @@unique([projectId, number])
}
model Activity {
  id Int @id @default(autoincrement())
  ticketId Int; ticket Ticket @relation(fields:[ticketId], references:[id])
  actorId Int;  actor  User   @relation(fields:[actorId], references:[id])
  kind ActivityKind; field String?; oldValue String?; newValue String?
  createdAt DateTime @default(now())
  @@index([ticketId, createdAt])
}
```
(Thêm các back-relation tương ứng vào `User`, `Project`.)

- [ ] **Step 1:** Sửa schema; `npx prisma migrate dev --name tickets`. **Step 2:** `npm test` → PASS (không hỏng gì). **Step 3: Commit.**

---

### Task 3: Tạo ticket (mã, phân cấp, rank, Activity CREATED)

**Files:**
- Create: `server/src/services/ticketService.ts`, `server/src/services/activityService.ts`, `server/src/dto/ticket.ts`, `server/src/routes/ticketRoutes.ts`
- Modify: `server/src/app.ts`, `server/test/helpers.ts`
- Test: `server/test/tickets.create.test.ts`

**Interfaces:**
- Consumes: `getProject`, `rankBetween`, `compareRank`, `formatTicketKey`, `PublicUser`, `toUserRef`.
- Produces:
  - `type Tx = Prisma.TransactionClient`.
  - `type TicketDTO = { id; key; number; type; title; description; status; priority; storyPoints; epicId; epicKey: string | null; parentId; parentKey: string | null; sprintId: number | null; backlogRank; severity; stepsToReproduce; environment; startDate; dueDate; tags; reporter: UserRef; assignee: UserRef | null; subtaskCount: number; createdAt; updatedAt }` (`sprintId` luôn `null` cho tới Phase 3). `ticketInclude` (Prisma include dùng chung) và `toTicketDTO(t, projectKey): TicketDTO` ở `dto/ticket.ts`.
  - `nextRank(tx: Tx): Promise<string>` – `rankBetween(maxRank(mọi ticket kể cả đã xóa), null)`. Ticket mới luôn ở cuối mọi nhóm.
  - `createTicket(input: CreateTicketInput, actor: PublicUser): Promise<TicketDTO>` với `CreateTicketInput = { type; title; description?; priority?; storyPoints?; epicId?; parentId?; assigneeId?; severity?; stepsToReproduce?; environment?; dueDate?; tags? }`. Trong một transaction: `project.update({ nextTicketNumber: { increment: 1 } })` → `number = updated.nextTicketNumber - 1`; tạo ticket; `Activity{kind:CREATED}`.
  - Quy tắc (vi phạm → `AppError(400, …)`): title trim không rỗng, ≤ 200 ký tự; EPIC: không epicId/parentId; SUBTASK: parentId bắt buộc, cha là STORY/TASK/BUG chưa xóa, không epicId; STORY/TASK/BUG: không parentId, epicId (nếu có) là EPIC chưa xóa; assigneeId (nếu có) là user active; storyPoints số nguyên ≥ 0; trường Bug bị bỏ (null) nếu type ≠ BUG.
  - `recordActivity(tx, { ticketId, actorId, kind, field?, oldValue?, newValue? })` (`activityService.ts`).
  - Route `POST /tickets` → `201 TicketDTO`.
  - Test helper `createTicket(agent, body)` – gọi API, trả `res.body`.

- [ ] **Step 1: Viết test (fail)**
```ts
it("tạo story → 201, key PRJ-1, status TODO, priority MEDIUM, reporter là người đăng nhập", ...);
it("10 request song song → number 1..10 không trùng", async () => {
  const res = await Promise.all(Array.from({ length: 10 }, (_, i) => agent.post("/tickets").send({ type: "TASK", title: `t${i}` })));
  expect(res.map(r => r.body.number).sort((a, b) => a - b)).toEqual([1,2,3,4,5,6,7,8,9,10]);
});
it("sub-task không có parentId → 400; cha là EPIC → 400; cha là SUBTASK → 400", ...);   // Review Focus 2
it("epicId trỏ tới TASK → 400; tới epic đã xóa → 400", ...);
it("EPIC kèm epicId → 400", ...);
it("title rỗng/khoảng trắng → 400", ...);
it("trường Bug lưu với BUG, bị bỏ với TASK", ...);
it("ticket mới có backlogRank lớn hơn mọi ticket trước", ...);
it("tạo ticket ghi 1 Activity CREATED với actorId người tạo", ...);
it("assignee là user bị vô hiệu → 400", ...);
```
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(tickets): create ticket with numbering, hierarchy rules, activity`

---

### Task 4: Đọc, sửa, xóa ticket và lịch sử

**Files:**
- Create: `server/src/domain/diffTicket.ts`
- Modify: `server/src/services/ticketService.ts`, `server/src/routes/ticketRoutes.ts`
- Test: `server/test/tickets.update.test.ts`

**Interfaces:**
- Produces:
  - `findTicketByKey(tx: Tx | PrismaClient, key: string): Promise<Ticket>` – `parseTicketKey` → tìm theo `(projectId, number)`, `deletedAt = null`; không thấy hoặc key sai → `AppError(404, "Không tìm thấy ticket")`.
  - `type FieldChange = { field: string; oldValue: string | null; newValue: string | null }`.
  - `diffTicket(before: TicketWithRefs, after: TicketWithRefs): FieldChange[]` – trường theo dõi và cách ghi giá trị:
    - `status`, `priority`, `type`, `severity` → nhãn (`STATUS_LABEL`…);
    - `assignee` → displayName hoặc null; `epic`, `parent` → mã ticket hoặc null; `sprint` → tên sprint hoặc "Backlog" (dùng từ Phase 3);
    - `title`, `storyPoints`, `dueDate` (yyyy-MM-dd) → giá trị cũ/mới;
    - `description`, `stepsToReproduce`, `environment` → field ghi lại, `oldValue = newValue = null` (UI hiện "đã sửa …").
  - `updateTicket(key: string, patch: UpdateTicketInput, actor): Promise<TicketDTO>` – `UpdateTicketInput` = mọi trường của Create trừ `parentId`, cộng `status?`. Cùng quy tắc kiểm tra như create. Đổi type: sang/khỏi SUBTASK → 400 `"Không thể đổi loại sub-task"`; sang EPIC khi có sub-task, có epicId hoặc có cha → 400; khỏi EPIC khi còn ticket con → 400 `"Epic còn ticket con"`. Đổi khỏi BUG giữ dữ liệu Bug. Status không thuộc 4 giá trị → 400. Ghi một Activity FIELD_CHANGED cho mỗi `FieldChange`; không đổi gì → không ghi.
  - `deleteTicket(key, actor): Promise<void>` – xóa mềm + Activity DELETED; nếu EPIC: các con `epicId = null` + Activity `epic: PRJ-1 → null` trên từng con; nếu có sub-task: xóa mềm sub-task.
  - `getTicketDetail(key): Promise<TicketDetailDTO>` – `TicketDTO & { subtasks: TicketDTO[] }`.
  - `listActivities(key): Promise<ActivityDTO[]>` – mới nhất trước; `ActivityDTO = { id; kind; field; oldValue; newValue; actor: UserRef; createdAt }`.
  - Routes: `GET /tickets/:key`, `PATCH /tickets/:key`, `DELETE /tickets/:key` (204), `GET /tickets/:key/activities`.

- [ ] **Step 1: Viết test (fail)**
```ts
it("đổi status tự do TODO→DONE→IN_PROGRESS, mỗi lần 1 Activity status với nhãn cũ/mới", async () => {
  await agent.patch("/tickets/PRJ-1").send({ status: "DONE" });
  await agent.patch("/tickets/PRJ-1").send({ status: "IN_PROGRESS" });
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts.filter((a: any) => a.field === "status").map((a: any) => [a.oldValue, a.newValue]))
    .toEqual([["Done", "In Progress"], ["To Do", "Done"]]);
});
it("status 'BLOCKED' → 400", ...);
it("PATCH gửi lại giá trị cũ → không có Activity mới", ...);                     // Review Focus 4
it("đổi assignee ghi tên hiển thị; sửa description ghi field description, value null", ...);
it("GET prj-1 và OLD-1 đều trả ticket số 1; PRJ-999 → 404", ...);              // Review Focus 3
it("đổi STORY→EPIC khi có sub-task → 400; EPIC→TASK khi còn con → 400; TASK→SUBTASK → 400", ...);
it("xóa epic: con mất epicId và có Activity epic; GET epic → 404", ...);
it("xóa story có sub-task: sub-task cũng 404; tạo ticket mới không dùng lại số cũ", ...);
```
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(tickets): update/delete with activity log`

---

### Task 5: Danh sách, lọc, tìm kiếm, Epics

**Files:**
- Create: `server/src/routes/epicRoutes.ts`
- Modify: `server/src/services/ticketService.ts`, `server/src/routes/ticketRoutes.ts`, `server/src/app.ts`
- Test: `server/test/tickets.list.test.ts`

**Interfaces:**
- Produces:
  - `listTickets(f: TicketFilter): Promise<TicketDTO[]>` với `TicketFilter = { type?: TicketType[]; status?: TicketStatus[]; priority?: Priority[]; assigneeId?: number | "none"; epicId?: number; sprint?: number | "backlog"; q?: string }`. Mảng nhận từ query dạng `type=BUG,TASK`. `q`: nếu `parseTicketKey(q)` khớp → lọc theo number; ngược lại `title contains q, mode insensitive` (Prisma tự escape). Sắp `updatedAt desc`. `sprint` chỉ có tác dụng từ Phase 3 (đến lúc đó `"backlog"` = tất cả).
  - `GET /tickets?…` → `TicketDTO[]`.
  - `listEpics(): Promise<EpicDTO[]>` – `EpicDTO = TicketDTO & { progress: Progress }`, progress từ con STORY/TASK/BUG chưa xóa. `GET /epics`.

- [ ] **Step 1: Viết test (fail)** – lọc từng tiêu chí; kết hợp `type=BUG&status=TODO`; `assigneeId=none`; `q=giỏ` không phân biệt hoa thường; `q=%` và `q=_` → 200; `q=PRJ-2` → đúng ticket 2 (Review Focus 5); ticket đã xóa không xuất hiện; `/epics` trả progress đúng với dữ liệu mẫu (1 STORY DONE 3pt, 1 BUG TODO, 1 SUBTASK DONE → tickets 1/2 50%, points 3/3 100%).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(tickets): filtering, search, epics progress`

---

### Task 6: Seed ticket

**Files:** Modify `server/prisma/seed.ts`.

**Interfaces:** `seedTickets(users, project)` dùng `createTicket` của service (để có mã, rank, Activity thật) với `actor` lần lượt từ user seed. Dữ liệu: 3 epic ("Đăng ký & đăng nhập", "Giỏ hàng", "Thanh toán"); ~24 Story/Task/Bug rải đều 3 epic (vài cái không epic), đủ 4 priority, đủ 4 status, có assignee/story point; 4 Bug có severity/steps/environment; 6 sub-task dưới 3 story.

- [ ] **Step 1:** Implement; `npm run seed` → in số ticket. **Step 2: Commit.**

---

### Task 7: Client – API, modal tạo ticket, trang Tickets

**Files:**
- Modify: `client/src/state/api.ts`
- Create: `client/src/lib/labels.ts`, `client/src/components/TicketBadges/index.tsx`, `client/src/components/TicketFormModal/index.tsx`, `client/src/components/UserAvatar/index.tsx`, `client/src/app/tickets/page.tsx` (thay ComingSoon), `client/src/app/tickets/TicketFilters.tsx`

**Interfaces:**
- Produces (`api.ts`): types `TicketType`, `TicketStatus`, `Priority`, `Severity`, `Ticket` (= TicketDTO), `TicketDetail`, `Activity`, `Progress`, `Epic`, `TicketFilter`; tag `"Tickets"`, `"Ticket"` (id = key), `"Epics"`; hooks `useGetTicketsQuery(filter)`, `useGetTicketQuery(key)`, `useCreateTicketMutation`, `useUpdateTicketMutation({key, patch})`, `useDeleteTicketMutation(key)`, `useGetActivitiesQuery(key)`, `useGetEpicsQuery`. Mọi mutation ticket invalidate `Tickets`, `Epics`, `{type:"Ticket", id:key}`.
- `client/src/lib/labels.ts`: nhãn như server + màu: type (Epic tím, Story xanh lá, Task xanh dương, Bug đỏ, Sub-task xám), priority, status.
- `TicketBadges`: `TypeBadge`, `PriorityBadge`, `StatusBadge`. `UserAvatar({ user, size })` dùng ảnh `/<profilePictureUrl>` hoặc chữ cái đầu.
- `TicketFormModal({ isOpen, onClose, defaults?: Partial<CreateTicketInput> })`: chọn loại; trường theo loại (Epic: không epic; Sub-task: chọn cha – mặc định từ `defaults.parentId`; Bug: severity, các bước tái hiện, môi trường); assignee chọn từ users active; epic chọn từ `useGetEpicsQuery`. Lỗi API hiện trong modal; thành công → đóng.
- Trang `/tickets`: thanh lọc (loại, trạng thái, priority – multi-select; người được giao; epic; ô tìm) đồng bộ với URL query (`useSearchParams` + `router.replace`); DataGrid cột Mã (link `/tickets/<key>`), Loại, Tiêu đề, Trạng thái, Priority, Người được giao, Epic, Point, Cập nhật; nút "Tạo ticket". Cột/bộ lọc Sprint thêm ở Phase 3.

- [ ] **Step 1:** Implement. **Step 2:** `npm run lint && npm run build` → OK.
- [ ] **Step 3: Kiểm tra tay:** tạo Bug có severity → thấy trong danh sách; lọc Bug + To Do; tìm `PRJ-3`; copy URL có bộ lọc sang tab mới → bộ lọc giữ nguyên.
- [ ] **Step 4: Commit** – `feat(client): tickets list with filters and create modal`

---

### Task 8: Client – chi tiết ticket và Epics

**Files:**
- Create: `client/src/app/tickets/[key]/page.tsx`, `client/src/app/tickets/[key]/TicketFields.tsx`, `client/src/app/tickets/[key]/ActivityList.tsx`, `client/src/components/Markdown/index.tsx`, `client/src/app/epics/page.tsx` (thay ComingSoon), `client/src/components/ProgressBar/index.tsx`
- Modify: `client/package.json` (`react-markdown`)

**Interfaces:**
- Chi tiết ticket (theo spec §6.3): trái – tiêu đề sửa tại chỗ, mô tả (xem bằng `Markdown`, bấm "Sửa" → textarea), khối Bug (khi type BUG), danh sách sub-task (mã, tiêu đề, trạng thái, nút "Thêm sub-task" mở `TicketFormModal` với `defaults={type:"SUBTASK", parentId}`); phải – `TicketFields`: select loại, trạng thái, priority, người được giao, epic, story point, hạn; người tạo, ngày tạo/cập nhật (chỉ đọc); mỗi thay đổi gọi `updateTicket` ngay, lỗi hiện dưới trường. Dưới: tab "Comments" (Phase 4 – tạm "Sắp có") và "Lịch sử" (`ActivityList`). Nút "Xóa" có hộp xác nhận → về `/tickets`. Khung trái để sẵn chỗ "Tài liệu WBS liên quan" (Phase 5).
- `ActivityList`: mỗi dòng "**{actor}** {mô tả} · HH:mm dd/MM"; mô tả: CREATED "đã tạo ticket", DELETED "đã xóa ticket", FIELD_CHANGED với old/new: "đổi {Tên trường}: {old ?? '—'} → {new ?? '—'}", không có old/new: "đã sửa {tên trường}". Tên trường: `status:"Trạng thái", priority:"Độ ưu tiên", assignee:"Người được giao", epic:"Epic", parent:"Ticket cha", sprint:"Sprint", type:"Loại", title:"Tiêu đề", storyPoints:"Story point", severity:"Mức độ nghiêm trọng", dueDate:"Hạn", description:"mô tả", stepsToReproduce:"các bước tái hiện", environment:"môi trường"`. COMMENT_* thêm ở Phase 4.
- `ProgressBar({ percent, label })`.
- Trang `/epics`: thẻ mỗi epic: mã, tiêu đề, trạng thái, 2 thanh tiến độ ("Ticket 3/5 · 60%", "Point 8/13 · 62%"); bấm → `/tickets/<key>`; nút "Tạo epic". Chi tiết epic (trang ticket khi type EPIC) thêm khối "Ticket trong epic" (dùng `useGetTicketsQuery({ epicId })`).

- [ ] **Step 1:** Implement. **Step 2:** lint + build OK.
- [ ] **Step 3: Kiểm tra tay:** đổi trạng thái/assignee → tab Lịch sử có dòng mới đúng tên; sửa mô tả markdown có danh sách → hiển thị đúng; thêm sub-task; xóa ticket → về danh sách, không còn ticket đó; `/epics` thanh tiến độ khớp số ticket Done.
- [ ] **Step 4: Commit** – `feat(client): ticket detail with history, epics page`
