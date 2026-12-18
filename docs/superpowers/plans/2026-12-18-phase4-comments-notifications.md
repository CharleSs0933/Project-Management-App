# Phase 4 – Comment, @mention, thông báo · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Comment trên ticket (chỉ tác giả sửa/xóa), @mention có gợi ý, chuông thông báo trong app cho mention và giao việc.

**Architecture:** `commentService` ghi Comment + Activity + Notification trong một transaction. `notificationService.notify(tx, …)` là điểm duy nhất tạo thông báo (bỏ qua chính người thao tác, user không active). `ticketService.createTicket/updateTicket` gọi `notifyAssigned` khi assignee đổi. Client poll số chưa đọc 30 giây/lần.

**Tech Stack:** như Phase 3.

**Spec:** `docs/superpowers/specs/2026-12-18-mini-jira-design.md` (§4.7, §6.6, §6.7 comment, §6.11 Comment/Thông báo)

## Global Constraints

- Như Phase 1–3.
- Định dạng mention lưu trong body: `@[Tên hiển thị](userId)`.
- Quyền sửa/xóa comment đi qua `can(user, "comment.edit" | "comment.delete", { authorId })` → 403 `"Bạn chỉ có thể sửa/xóa comment của mình"`.
- Không tạo thông báo cho chính người thao tác; sửa comment chỉ báo cho người được mention **mới**.
- Comment body trim không rỗng, ≤ 5000 ký tự.

## Review Focus

1. Mention trỏ tới userId không tồn tại / bị vô hiệu → không lỗi, không tạo thông báo. Test Task 2.
2. Mention cùng một người nhiều lần trong một comment → đúng 1 thông báo. Test Task 1–2.
3. Đánh dấu đã đọc thông báo của người khác → 404. Test Task 3.
4. Thông báo của ticket đã bị xóa → không xuất hiện trong danh sách và không tính vào số chưa đọc. Test Task 3.
5. Giao ticket cho chính mình → không có thông báo; đổi assignee A→B → chỉ B nhận. Test Task 3.

---

### Task 1: Schema + parser mention

**Files:**
- Modify: `server/prisma/schema.prisma` (migration `comments_notifications`)
- Create: `server/src/domain/mentions.ts`
- Test: `server/test/mentions.test.ts`

**Interfaces:**
```prisma
enum NotificationKind { MENTION ASSIGNED }
model Comment {
  id Int @id @default(autoincrement())
  ticketId Int; ticket Ticket @relation(fields:[ticketId], references:[id])
  authorId Int; author User @relation(fields:[authorId], references:[id])
  body String; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; editedAt DateTime?
  @@index([ticketId, createdAt])
}
model Notification {
  id Int @id @default(autoincrement())
  userId Int;  user  User @relation("NotifUser",  fields:[userId],  references:[id])
  actorId Int; actor User @relation("NotifActor", fields:[actorId], references:[id])
  kind NotificationKind
  ticketId Int; ticket Ticket @relation(fields:[ticketId], references:[id])
  commentId Int?; comment Comment? @relation(fields:[commentId], references:[id], onDelete: SetNull)
  readAt DateTime?; createdAt DateTime @default(now())
  @@index([userId, readAt])
}
```
- `parseMentions(body: string): number[]` – regex `/@\[[^\]]+\]\((\d+)\)/g`, trả id duy nhất theo thứ tự xuất hiện.

- [ ] **Step 1: Test (fail)** – `parseMentions("hi @[An](1) và @[Bình](2) @[An](1)")` → `[1, 2]`; `"email a@b.com"` → `[]`; `"@[x](abc)"` → `[]`.
- [ ] **Step 2:** FAIL. **Step 3:** Schema + migrate + implement. **Step 4:** PASS. **Step 5: Commit.**

---

### Task 2: Comment API

**Files:**
- Create: `server/src/services/commentService.ts`, `server/src/services/notificationService.ts`, `server/src/routes/commentRoutes.ts`
- Modify: `server/src/routes/ticketRoutes.ts`, `server/src/app.ts`, `server/src/services/ticketService.ts` (getTicketDetail thêm `commentCount`)
- Test: `server/test/comments.test.ts`

**Interfaces:**
- Consumes: `findTicketByKey`, `recordActivity`, `can`, `parseMentions`.
- Produces:
  - `notify(tx: Tx, n: { userIds: number[]; kind: NotificationKind; actorId: number; ticketId: number; commentId?: number }): Promise<number>` – lọc bỏ `actorId` và id không phải user active; tạo một Notification mỗi người; trả số đã tạo.
  - `CommentDTO = { id; body; author: UserRef; createdAt; updatedAt; editedAt }`.
  - `GET /tickets/:key/comments` → `CommentDTO[]` cũ → mới.
  - `POST /tickets/:key/comments {body}` → `201 CommentDTO`; Activity `COMMENT_ADDED`; `notify(MENTION)` cho `parseMentions(body)`.
  - `PATCH /comments/:id {body}` → 200; không phải tác giả → 403; set `editedAt`; Activity `COMMENT_EDITED`; notify MENTION chỉ cho id có trong body mới mà không có trong body cũ.
  - `DELETE /comments/:id` → 204; không phải tác giả → 403; xóa cứng; Activity `COMMENT_DELETED`.
  - Comment của ticket đã xóa mềm → 404.

- [ ] **Step 1: Test (fail)**
```ts
it("thêm comment → 201, Activity COMMENT_ADDED", ...);
it("danh sách xếp cũ → mới", ...);
it("người khác sửa/xóa → 403 và body không đổi", ...);
it("tác giả sửa → editedAt khác null; tác giả xóa → 204, Activity COMMENT_DELETED", ...);
it("mention B và C (C là chính tác giả) → chỉ B có 1 thông báo MENTION", ...);
it("mention B hai lần → 1 thông báo", ...);                                   // Review Focus 2
it("mention id 9999 và user bị vô hiệu → 201, 0 thông báo", ...);            // Review Focus 1
it("sửa comment thêm mention D, giữ B → chỉ D nhận thêm thông báo", ...);
it("body rỗng → 400", ...);
```
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(comments): comments with author-only edit and mentions`

---

### Task 3: Thông báo giao việc + API thông báo

**Files:**
- Create: `server/src/routes/notificationRoutes.ts`
- Modify: `server/src/services/ticketService.ts`, `server/src/services/notificationService.ts`, `server/src/app.ts`
- Test: `server/test/notifications.test.ts`

**Interfaces:**
- Produces:
  - Trong `createTicket` (assigneeId có) và `updateTicket` (assigneeId đổi sang giá trị khác null): `notify(tx, { userIds: [assigneeId], kind: "ASSIGNED", … })`.
  - `NotificationDTO = { id; kind; actor: UserRef; ticket: { key: string; title: string }; commentId: number | null; readAt; createdAt }`.
  - `GET /notifications` → 20 mới nhất của tôi, bỏ thông báo có ticket đã xóa.
  - `GET /notifications/unread-count` → `{ count: number }` (cũng bỏ ticket đã xóa).
  - `POST /notifications/:id/read` → 204; không phải của tôi → 404.
  - `POST /notifications/read-all` → 204.

- [ ] **Step 1: Test (fail)** – giao ticket cho B → B có ASSIGNED; tự giao cho mình → 0 (Review Focus 5); đổi A→B → chỉ B; read của người khác → 404 (Review Focus 3); read-all → count 0; xóa ticket → thông báo biến khỏi list + count (Review Focus 4); list giới hạn 20, mới nhất trước.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** – `feat(notifications): assignment notifications and notification API`

---

### Task 4: Seed comment

**Files:** Modify `server/prisma/seed.ts` – `seedComments()`: ~15 comment trên 5 ticket của Sprint 2, vài cái có mention, dùng `commentService` để có Activity/Notification thật.

- [ ] **Step 1:** Implement; `npm run seed`. **Step 2: Commit.**

---

### Task 5: Client – tab Comments với @mention

**Files:**
- Modify: `client/src/state/api.ts`, `client/src/app/tickets/[key]/page.tsx`, `client/src/app/tickets/[key]/ActivityList.tsx`
- Create: `client/src/app/tickets/[key]/CommentList.tsx`, `client/src/components/MentionInput/index.tsx`, `client/src/lib/mentions.tsx`

**Interfaces:**
- `api.ts`: `Comment`, `Notification`; tag `"Comments"`, `"Notifications"`; hooks `useGetCommentsQuery(key)`, `useAddCommentMutation`, `useEditCommentMutation`, `useDeleteCommentMutation`, `useGetNotificationsQuery`, `useGetUnreadCountQuery` (dùng với `pollingInterval: 30000`), `useMarkNotificationReadMutation`, `useMarkAllNotificationsReadMutation`. Mutation comment invalidate `Comments`, `{type:"Ticket", id:key}` (lịch sử).
- `lib/mentions.tsx`: `renderMentions(body: string): ReactNode[]` – thay `@[Tên](id)` bằng `<strong className="text-blue-600">@Tên</strong>`, phần còn lại giữ xuống dòng.
- `MentionInput({ value, onChange, users, placeholder })`: textarea; khi đoạn ngay trước con trỏ khớp `/@([^\s@]*)$/` → dropdown tối đa 6 user active khớp `displayName`/`username` (không phân biệt hoa thường, bỏ dấu); ↑/↓/Enter/Click chọn → thay đoạn `@xxx` bằng `@[displayName](id) `; Esc đóng.
- `CommentList`: danh sách (avatar, tên, thời gian, "(đã sửa)", nội dung `renderMentions`); comment của tôi có "Sửa" (chuyển thành `MentionInput` + Lưu/Hủy) và "Xóa" (xác nhận); dưới cùng ô thêm comment + nút "Gửi".
- `ActivityList`: thêm "đã thêm một comment", "đã sửa một comment", "đã xóa một comment".

- [ ] **Step 1:** Implement. **Step 2:** lint + build OK.
- [ ] **Step 3: Kiểm tra tay:** gõ `@mi` → gợi ý "Đặng Minh", chọn → gửi → tên tô đậm; không thấy nút Sửa/Xóa trên comment người khác; sửa comment của mình → "(đã sửa)".
- [ ] **Step 4: Commit** – `feat(client): comments with mention autocomplete`

---

### Task 6: Client – chuông thông báo

**Files:**
- Create: `client/src/components/NotificationBell/index.tsx`
- Modify: `client/src/components/Navbar/index.tsx`

**Interfaces:**
- Chuông với badge đỏ số chưa đọc (ẩn khi 0, "9+" khi > 9); bấm → dropdown 20 thông báo: avatar actor, "**An** đã nhắc đến bạn trong PRJ-12" / "**An** đã giao PRJ-12 cho bạn", tiêu đề ticket, thời gian tương đối (`date-fns` `formatDistanceToNow`, locale `vi`); chưa đọc nền xanh nhạt; bấm → mark read + `router.push("/tickets/<key>")`; nút "Đánh dấu đã đọc tất cả"; rỗng → "Không có thông báo". Click ngoài để đóng.

- [ ] **Step 1:** Implement. **Step 2:** lint + build OK.
- [ ] **Step 3: Kiểm tra tay (2 trình duyệt / 1 ẩn danh):** `po1` mention `dev1` → trong ≤ 30 giây `dev1` thấy badge 1; bấm → mở ticket, badge về 0; `po1` giao ticket cho `dev1` → thông báo "đã giao".
- [ ] **Step 4: Commit** – `feat(client): notification bell`
