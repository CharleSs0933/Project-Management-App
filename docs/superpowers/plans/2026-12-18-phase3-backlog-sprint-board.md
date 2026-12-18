# Phase 3 – Backlog, Sprint, Board, tiến độ sprint · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sprint với vòng đời Planned → Active → Completed (tối đa 1 Active), backlog nhóm theo priority có kéo thả, board của sprint đang chạy, trang "Việc của tôi" với khối tiến độ sprint.

**Architecture:** `sprintService` (vòng đời) và `moveTicket` trong `ticketService` (rank + priority + sprint trong một transaction, ghi Activity qua `diffTicket`). Ràng buộc 1 sprint Active được giữ bởi cả service lẫn chỉ mục unique có điều kiện trong migration.

**Tech Stack:** như Phase 2; client dùng `react-dnd` có sẵn.

**Spec:** `docs/superpowers/specs/2026-12-18-mini-jira-design.md` (§4.6, §6.4, §6.5, §6.9 `/`, `/backlog`, `/board`, cách tính tiến độ, §6.11 Backlog/Sprint)

## Global Constraints

- Như Phase 1–2.
- Mỗi lúc tối đa một sprint `ACTIVE`.
- Epic không vào sprint; sub-task luôn cùng sprint với cha (server tự đồng bộ, client không gửi sprint cho sub-task).
- Backlog = ticket chưa xóa, `sprintId = null`, type ∉ {EPIC, SUBTASK}, status ≠ DONE; nhóm theo `PRIORITY_ORDER`, trong nhóm theo `compareRank`. Trong sprint: theo `compareRank`, không nhóm.
- Complete sprint xét theo ticket cha: cha chưa DONE → chuyển cùng mọi sub-task; cha DONE → ở lại cùng mọi sub-task.
- Ticket chuyển về backlog (complete hoặc xóa sprint) nhận `nextRank()` – cuối nhóm.

## Review Focus

1. Start sprint thứ hai khi đã có Active, kể cả hai request đồng thời → đúng một thành công. Test Task 3.
2. Complete sprint với `moveTo` là chính sprint đó, sprint đã Completed, hoặc sprint Active → 400. Test Task 3.
3. Kéo thả với `beforeId`/`afterId` không cùng làn (khác sprint, khác nhóm priority) hoặc là chính ticket → 400, không đổi gì. Test Task 2.
4. Ngày kết thúc trước ngày bắt đầu khi tạo/sửa sprint → 400. Test Task 3.
5. Khối tiến độ khi không có sprint Active → API trả `null`, trang hiển thị lời nhắc chứ không lỗi; sprint đã quá hạn → `daysLeft = 0`. Test Task 4.

---

### Task 1: Schema Sprint

**Files:** Modify `server/prisma/schema.prisma`; migration `sprints` (tạo bằng `--create-only`, thêm SQL tay); Modify `server/src/dto/ticket.ts` (bỏ `sprintId: null` cố định, map thật + thêm `sprintName`).

**Interfaces:**
```prisma
enum SprintState { PLANNED ACTIVE COMPLETED }
model Sprint {
  id Int @id @default(autoincrement())
  projectId Int; project Project @relation(fields:[projectId], references:[id])
  name String; goal String?; startDate DateTime; endDate DateTime
  state SprintState @default(PLANNED); startedAt DateTime?; completedAt DateTime?
  tickets Ticket[]
}
// Ticket: sprintId Int?; sprint Sprint? @relation(fields:[sprintId], references:[id])
```
SQL thêm vào cuối file migration: `CREATE UNIQUE INDEX "Sprint_one_active" ON "Sprint" ("projectId") WHERE "state" = 'ACTIVE';`
`TicketDTO` thêm `sprintName: string | null`; `diffTicket` ghi field `sprint` (tên hoặc "Backlog").

- [ ] **Step 1:** `npx prisma migrate dev --create-only --name sprints`, thêm SQL, `npx prisma migrate dev`. **Step 2:** `npm test` → PASS. **Step 3: Commit.**

---

### Task 2: Di chuyển ticket (backlog ⇄ sprint, đổi thứ tự, đổi priority)

**Files:**
- Modify: `server/src/services/ticketService.ts`, `server/src/routes/ticketRoutes.ts`
- Create: `server/src/routes/backlogRoutes.ts`
- Test: `server/test/backlog.test.ts`

**Interfaces:**
- Consumes: `rankBetween`, `compareRank`, `diffTicket`, `recordActivity`, `findTicketByKey`.
- Produces:
  - `moveTicket(key: string, input: { sprintId: number | null; priority?: Priority; beforeId?: number | null; afterId?: number | null }, actor): Promise<TicketDTO>` – `beforeId` = ticket sẽ nằm ngay trên, `afterId` = ngay dưới.
    - Ticket phải không là EPIC/SUBTASK (400); sprint đích (nếu có) tồn tại và ≠ COMPLETED (400).
    - Làn đích = `sprintId` + (nếu backlog) `priority ?? ticket.priority`. Hàng xóm phải chưa xóa, cùng làn, khác chính ticket, và `before` đứng trước `after` → nếu không, 400 `"Vị trí không hợp lệ"`.
    - `backlogRank = rankBetween(before?.rank ?? null, after?.rank ?? null)`; nếu không có hàng xóm → `nextRank()`.
    - Sprint đổi → mọi sub-task đổi `sprintId` theo (không ghi Activity cho sub-task để tránh nhiễu? → **có ghi**, field `sprint`, để lịch sử sub-task đầy đủ).
    - Activity cho mỗi field đổi (`priority`, `sprint`); đổi chỉ thứ tự → không có Activity.
  - `updateTicket` (Phase 2) nhận thêm `sprintId?: number | null`: EPIC/SUBTASK → 400; đổi sprint của cha đồng bộ sub-task; ticket nhận `nextRank()`.
  - `createTicket` SUBTASK: `sprintId` = sprint của cha.
  - `getBacklog(): Promise<{ sprints: (SprintDTO & { tickets: TicketDTO[] })[]; backlog: TicketDTO[] }>` – sprints = PLANNED + ACTIVE (ACTIVE trước, rồi `startDate` tăng dần); `SprintDTO = { id; name; goal; startDate; endDate; state; startedAt; completedAt }`.
  - Routes: `POST /tickets/:key/move`, `GET /backlog`. `GET /tickets` hỗ trợ `sprint=<id>|backlog`.

- [ ] **Step 1: Viết test (fail)**
```ts
it("backlog nhóm theo priority, trong nhóm theo rank; không có epic/subtask/done/đã xóa", ...);
it("move trong nhóm: thả giữa A và B → thứ tự A, X, B", async () => {
  // A,B,C cùng HIGH theo thứ tự tạo; move C với beforeId=A.id, afterId=B.id
  const ids = (await agent.get("/backlog")).body.backlog.filter((t: any) => t.priority === "HIGH").map((t: any) => t.key);
  expect(ids).toEqual(["PRJ-1", "PRJ-3", "PRJ-2"]);
});
it("thả sang nhóm URGENT → priority đổi, có Activity priority High → Urgent", ...);
it("thả vào sprint → sprintId đổi, sub-task đổi theo, Activity sprint 'Backlog' → 'Sprint 1'", ...);
it("move epic hoặc sub-task → 400", ...);
it("beforeId ở làn khác / là chính nó / before đứng sau after → 400 và không đổi gì", ...);   // Review Focus 3
it("move vào sprint COMPLETED → 400", ...);
it("tạo sub-task dưới story trong sprint → sub-task có cùng sprintId", ...);
```
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(backlog): ranked move between backlog and sprints`

---

### Task 3: Vòng đời sprint

**Files:**
- Create: `server/src/services/sprintService.ts`, `server/src/routes/sprintRoutes.ts`
- Modify: `server/src/app.ts`
- Test: `server/test/sprints.test.ts`

**Interfaces:**
- Produces:
  - `POST /sprints {name, goal?, startDate, endDate}` → `201 SprintDTO` (PLANNED). name trim không rỗng; `endDate < startDate` → 400 `"Ngày kết thúc phải sau ngày bắt đầu"`.
  - `PATCH /sprints/:id {name?, goal?, startDate?, endDate?}` → 200; sprint COMPLETED → 400.
  - `DELETE /sprints/:id` → 204; chỉ PLANNED (khác → 400); ticket trong đó → backlog (`sprintId=null`, `nextRank()`, Activity sprint).
  - `POST /sprints/:id/start` → 200; không PLANNED → 400; đã có ACTIVE → 409 `"Đã có sprint đang chạy"` (bắt cả lỗi unique `P2002` của chỉ mục để chuyển thành 409).
  - `POST /sprints/:id/complete {moveTo: "backlog" | "new" | number}` → `200 { sprint: SprintDTO; movedCount: number; target: SprintDTO | null }`. Chỉ ACTIVE (khác → 400). `number` phải là sprint PLANNED khác chính nó (400). `"new"` → tạo sprint PLANNED tên `"<tên cũ> (tiếp)"`, startDate = hôm nay, endDate = hôm nay + (độ dài sprint cũ). Ticket cha (không EPIC/SUBTASK) chưa DONE → chuyển cùng mọi sub-task; Activity `sprint` cho từng ticket chuyển; ticket về backlog nhận `nextRank()`. `completedAt = now`.
  - `GET /sprints?state=PLANNED,ACTIVE,COMPLETED` → `SprintDTO[]`.
  - `GET /sprints/active` → `(SprintDTO & { tickets: TicketDTO[] }) | null` – tickets = mọi ticket chưa xóa trong sprint (cả sub-task), sắp theo rank.

- [ ] **Step 1: Viết test (fail)**
```ts
it("start khi đã có ACTIVE → 409", ...);
it("2 request start song song cho 2 sprint → đúng 1 thành công (200) và 1 thất bại (409)", ...);   // Review Focus 1
it("complete → backlog: ticket chưa Done về backlog ở cuối nhóm; ticket Done ở lại; sprint COMPLETED", ...);
it("complete → sprint có sẵn: ticket chưa Done sang sprint đó", ...);
it("complete → new: tạo sprint '<tên> (tiếp)' PLANNED và ticket chuyển sang", ...);
it("cha chưa Done có sub-task Done → cả hai chuyển; cha Done có sub-task chưa Done → cả hai ở lại", ...);
it("moveTo là chính sprint / sprint COMPLETED / complete sprint PLANNED → 400", ...);           // Review Focus 2
it("endDate < startDate khi tạo và khi sửa → 400", ...);                                        // Review Focus 4
it("xóa sprint PLANNED → ticket về backlog; xóa sprint ACTIVE → 400", ...);
it("Activity sprint ghi đúng tên cũ → mới cho ticket được chuyển khi complete", ...);
```
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(sprints): sprint lifecycle with complete/move rules`

---

### Task 4: Tiến độ sprint và việc của tôi

**Files:**
- Create: `server/src/routes/meRoutes.ts`
- Modify: `server/src/services/sprintService.ts`, `server/src/routes/sprintRoutes.ts`, `server/src/app.ts`
- Test: `server/test/progress.test.ts`

**Interfaces:**
- Consumes: `computeProgress`.
- Produces:
  - `GET /sprints/active/progress` → `null` hoặc `{ sprint: SprintDTO; daysLeft: number; progress: Progress; byStatus: Record<TicketStatus, number>; byAssignee: { user: UserRef | null; done: number; total: number }[] }`. Chỉ đếm STORY/TASK/BUG chưa xóa. `daysLeft = max(0, ceil((endDate - now) / 86_400_000))`. `byAssignee` sắp theo `total` giảm dần, `user: null` = chưa giao.
  - `GET /me/tickets` → `TicketDTO[]` được giao cho tôi, status ≠ DONE, type ≠ EPIC, sắp theo `STATUS_ORDER` rồi `PRIORITY_ORDER`.

- [ ] **Step 1: Viết test (fail)** – không có ACTIVE → body `null` (Review Focus 5); sprint mẫu 3 story (DONE 3pt, IN_PROGRESS 5pt, TODO null) + 1 sub-task DONE → `progress` `{tickets:{done:1,total:3,percent:33}, points:{done:3,total:8,percent:38}}`, `byStatus` `{TODO:1, IN_PROGRESS:1, IN_REVIEW:0, DONE:1}`; endDate hôm qua → `daysLeft 0`; `/me/tickets` không chứa ticket Done, epic, ticket của người khác.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(progress): active sprint progress and my tickets`

---

### Task 5: Seed sprint

**Files:** Modify `server/prisma/seed.ts` – `seedSprints()`: "Sprint 1" (COMPLETED, 2 tuần trước), "Sprint 2" (ACTIVE, bắt đầu 5 ngày trước, dài 14 ngày), "Sprint 3" (PLANNED). Dùng `moveTicket`/`startSprint`/`completeSprint` của service để dữ liệu nhất quán: ~6 ticket Done trong Sprint 1, ~10 ticket đủ trạng thái trong Sprint 2, ~4 trong Sprint 3, còn lại ở backlog.

- [ ] **Step 1:** Implement; `npm run seed`. **Step 2: Commit.**

---

### Task 6: Client – trang Backlog

**Files:**
- Modify: `client/src/state/api.ts`
- Create: `client/src/app/backlog/page.tsx` (thay ComingSoon), `client/src/app/backlog/SprintBlock.tsx`, `client/src/app/backlog/BacklogRow.tsx`, `client/src/app/backlog/SprintFormModal.tsx`, `client/src/app/backlog/CompleteSprintModal.tsx`, `client/src/lib/dnd.ts`

**Interfaces:**
- `api.ts`: types `Sprint`, `SprintState`, `Backlog`, `SprintProgress`; tag `"Backlog"`, `"Sprints"`; hooks `useGetBacklogQuery`, `useMoveTicketMutation({key, sprintId, priority?, beforeId?, afterId?})`, `useGetSprintsQuery(states)`, `useGetActiveSprintQuery`, `useCreateSprintMutation`, `useUpdateSprintMutation`, `useDeleteSprintMutation`, `useStartSprintMutation`, `useCompleteSprintMutation`, `useGetSprintProgressQuery`, `useGetMyTicketsQuery`. Mọi mutation ticket/sprint invalidate `Backlog`, `Sprints`, `Tickets`. `useMoveTicketMutation` cập nhật lạc quan cache `getBacklog` (đặt ticket vào làn/vị trí mới ngay).
- `client/src/lib/dnd.ts`: `computeNeighbors(laneIds: number[], draggedId: number, dropIndex: number): { beforeId: number | null; afterId: number | null }` – bỏ `draggedId` khỏi làn rồi lấy phần tử tại `dropIndex - 1` và `dropIndex`.
- Trang: khối mỗi sprint (ACTIVE/PLANNED) – tên, ngày, mục tiêu, số ticket + tổng point, nút "Start" (PLANNED, tắt khi đã có ACTIVE kèm tooltip), "Complete" (ACTIVE), "Sửa", "Xóa" (PLANNED); dưới cùng khối Backlog chia 4 nhóm priority, mỗi nhóm có tiêu đề + số lượng, nhóm rỗng vẫn là vùng thả. Mỗi dòng: mã, loại, tiêu đề, epic, assignee, point, số sub-task. Thả lên một dòng = chèn trước dòng đó; thả vào vùng trống cuối làn = cuối làn. Nút "Tạo sprint", "Tạo ticket".
- `CompleteSprintModal`: liệt kê ticket chưa Done sẽ chuyển (từ `useGetActiveSprintQuery`, áp dụng quy tắc theo cha); cảnh báo vàng nếu có ticket Done còn sub-task chưa Done; chọn đích: Backlog / sprint PLANNED có sẵn / "Tạo sprint mới"; "Hoàn thành sprint".

- [ ] **Step 1:** Implement. **Step 2:** lint + build OK.
- [ ] **Step 3: Kiểm tra tay:** kéo ticket High lên trên một ticket High khác → thứ tự giữ sau khi tải lại; kéo vào nhóm Urgent → badge đổi Urgent, Lịch sử ticket có dòng; kéo vào Sprint 3 → biến khỏi backlog; Complete Sprint 2 → chọn "Tạo sprint mới" → sprint mới chứa ticket chưa xong; Start sprint mới.
- [ ] **Step 4: Commit** – `feat(client): backlog with drag-and-drop and sprint management`

---

### Task 7: Client – Board và Việc của tôi

**Files:**
- Create: `client/src/app/board/page.tsx` (thay ComingSoon, viết lại từ `BoardView` đã xóa – lấy logic `useDrag/useDrop` cũ trong git history `client/src/app/projects/BoardView/index.tsx`), `client/src/app/board/BoardCard.tsx`, `client/src/app/page.tsx` (thay ComingSoon), `client/src/app/home/SprintProgressCard.tsx`
- Modify: `client/src/app/tickets/page.tsx` (thêm lọc + cột Sprint), `client/src/app/tickets/[key]/TicketFields.tsx` (select Sprint – ẩn với EPIC/SUBTASK)

**Interfaces:**
- Board: tiêu đề sprint + mục tiêu + ngày còn lại; bộ lọc người được giao (avatar bấm chọn, "Tất cả"); 4 cột To Do / In Progress / In Review / Done với số lượng; thẻ: mã, tiêu đề, `TypeBadge`, `PriorityBadge`, avatar, point, dòng "↳ PRJ-12" nếu sub-task; kéo sang cột khác → `updateTicket({status})` (cập nhật lạc quan); bấm thẻ → `/tickets/<key>`. Không có ACTIVE → "Chưa có sprint đang chạy" + link `/backlog`.
- Trang `/` "Việc của tôi": trên – `SprintProgressCard` (tên sprint, "x/y ticket · z%", "a/b point · c%", thanh màu chia 4 trạng thái theo `byStatus`, "Còn N ngày", bảng theo người: avatar, tên, "done/total"); không có ACTIVE → lời nhắc + link Backlog. Dưới – danh sách `/me/tickets` nhóm theo trạng thái.

- [ ] **Step 1:** Implement. **Step 2:** lint + build OK.
- [ ] **Step 3: Kiểm tra tay:** kéo thẻ To Do → Done → số liệu ở `/` thay đổi tương ứng; lọc board theo một người; ticket không có sprint không xuất hiện trên board; chọn sprint trong chi tiết ticket → ticket xuất hiện trên board.
- [ ] **Step 4: Commit** – `feat(client): sprint board and my-work dashboard`
