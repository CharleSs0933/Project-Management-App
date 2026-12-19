# Đính kèm ảnh vào ticket và comment — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người dùng đính kèm, xem và xóa ảnh trên ticket và comment.

**Architecture:** File ảnh lưu trên ổ đĩa server (`UPLOAD_DIR`, mặc định `server/uploads`), metadata trong bảng Postgres `Attachment`. Multer (memory storage) nhận multipart; service kiểm tra rồi mới ghi file, ghi DB trong transaction, dọn file nếu DB lỗi. Client gọi qua proxy `/api/*` có sẵn của Next; ảnh hiển thị bằng `<img src="/api/attachments/:id/file">` (cookie đăng nhập tự đi kèm).

**Tech Stack:** Express + Prisma 5 + multer 1.x; Vitest + Supertest; Next.js 14 + RTK Query + Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-19-image-attachments-design.md`

## Global Constraints

- Loại ảnh nhận: `image/png`, `image/jpeg`, `image/gif`, `image/webp`; đuôi tương ứng `.png .jpg .jpeg .gif .webp` (không phân biệt hoa thường). Phải khớp cả MIME lẫn đuôi. Không nhận SVG.
- Tối đa 10MB (10 * 1024 * 1024 byte) mỗi ảnh, tối đa 10 ảnh mỗi request. Field multipart: `files`.
- Thông báo lỗi (400), nguyên văn:
  - sai loại: `Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP`
  - quá cỡ: `Ảnh vượt quá 10MB`
  - quá số lượng: `Tối đa 10 ảnh mỗi lần`
  - không có file: `Chưa chọn ảnh nào`
- 404: `Không tìm thấy ảnh`. 403 (ảnh của comment người khác): `Bạn chỉ có thể sửa/xóa comment của mình` (dùng lại `can(actor, "comment.edit", { authorId })`).
- Mọi route mới nằm sau `requireAuth`.
- Tên file lưu trên ổ: `randomUUID() + đuôi chữ thường`; không bao giờ dùng tên gốc làm đường dẫn.
- `server/uploads/` vào `.gitignore`.
- Chữ trên giao diện bằng tiếng Việt, theo giọng các nhãn hiện có.

## Review Focus

1. Tên file tiếng Việt (`ảnh lỗi.png`): multer giải mã `originalname` dạng latin1 → phải đổi sang UTF-8, nếu không tên lưu và hiện ra bị vỡ dấu. Test ở Task 2.
2. Request lỗi giữa chừng (1 ảnh hợp lệ + 1 ảnh sai loại): không được ghi file hay bản ghi nào. Test ở Task 2.
3. Bản ghi còn nhưng file trên ổ đã mất (sao lưu thiếu, xóa tay): `GET` trả 404 chứ không phải 500. Test ở Task 2.
4. Xem ảnh khi chưa đăng nhập hoặc với id không phải số: 401 / 404, không lộ đường dẫn ổ đĩa. Test ở Task 2.
5. Upload qua proxy Next với ảnh gần 10MB: phải đi qua nguyên vẹn. Kiểm tra tay ở Task 5.

---

## File Structure

Server:
- `server/prisma/schema.prisma` — model `Attachment`, enum `ActivityKind` thêm `ATTACHMENT_ADDED`, `ATTACHMENT_DELETED`.
- `server/src/lib/uploads.ts` (mới) — thư mục upload, multer middleware, kiểm tra loại, ghi/xóa/dọn file.
- `server/src/dto/attachment.ts` (mới) — `AttachmentDTO`, `toAttachmentDTO`.
- `server/src/services/attachmentService.ts` (mới) — thêm/xóa/lấy file.
- `server/src/routes/attachmentRoutes.ts` (mới) — `GET /attachments/:id/file`, `DELETE /attachments/:id`.
- Sửa: `src/app.ts`, `src/lib/errors.ts` (MulterError), `src/routes/ticketRoutes.ts`, `src/routes/commentRoutes.ts`, `src/services/ticketService.ts` (detail), `src/services/commentService.ts` (DTO + xóa), `src/dto/ticket.ts`, `prisma/seed.ts`, `prisma/seed-erp.ts`.
- Test: `server/test/attachments.test.ts` (mới; ảnh mẫu là Buffer khai báo ngay trong file test).

Client:
- `client/src/state/attachmentsApi.ts` (mới).
- `client/src/components/Attachments/` (mới) — `AttachmentGrid.tsx` (hàng ảnh nhỏ + modal xem lớn + nút xóa), `ImagePicker.tsx` (chọn / kéo thả / dán → `File[]`).
- Sửa: `client/src/state/ticketsApi.ts`, `client/src/state/commentsApi.ts`, `client/src/app/tickets/[key]/TicketDetailView.tsx`, `CommentList.tsx`, `ActivityList.tsx`.

---

### Task 1: Schema, lưu file và dọn khi seed

**Files:**
- Modify: `server/prisma/schema.prisma`, `server/package.json`, `.gitignore`, `server/.env.example`, `server/.env.test`, `server/prisma/seed.ts`, `server/prisma/seed-erp.ts`
- Create: `server/src/lib/uploads.ts`, migration `server/prisma/migrations/<ts>_attachments/`

**Interfaces:**
- Produces:
  - Prisma model `Attachment { id Int @id @default(autoincrement()); ticketId Int (→ Ticket); commentId Int? (→ Comment, onDelete: Cascade); uploaderId Int (→ User); fileName String; storedName String @unique; mimeType String; size Int; createdAt DateTime @default(now()); @@index([ticketId]); @@index([commentId]) }` + quan hệ ngược `attachments Attachment[]` trên Ticket, Comment, User.
  - `ActivityKind` thêm `ATTACHMENT_ADDED`, `ATTACHMENT_DELETED`.
  - `uploads.ts`:
    - `uploadDir(): string` — `process.env.UPLOAD_DIR` hoặc `path.resolve(__dirname, "../../uploads")`; tạo thư mục nếu chưa có.
    - `uploadImages: RequestHandler` — `multer({ storage: memoryStorage(), limits: { fileSize: 10*1024*1024, files: 10 } }).array("files", 10)`.
    - `type ValidImage = { fileName: string; storedName: string; mimeType: string; size: number; buffer: Buffer }`
    - `validateImages(files: Express.Multer.File[] | undefined): ValidImage[]` — ném `AppError(400, …)` theo Global Constraints; đổi `originalname` latin1 → UTF-8; sinh `storedName`.
    - `writeImages(imgs: ValidImage[]): Promise<void>`, `removeStoredFiles(names: string[]): Promise<void>` (bỏ qua file không tồn tại), `storedPath(storedName: string): string`, `clearUploads(): Promise<void>` (xóa mọi file trong thư mục).

- [ ] **Step 1:** `cd server && npm i multer@^1.4.5-lts.1 && npm i -D @types/multer`.
- [ ] **Step 2:** Sửa schema như trên; `npx prisma migrate dev --name attachments`. Kỳ vọng: migration tạo bảng `Attachment` và thêm 2 giá trị enum; `npx tsc --noEmit` không lỗi.
- [ ] **Step 3:** Viết `uploads.ts`. Thêm `UPLOAD_DIR=./uploads-test` vào `.env.test` và `UPLOAD_DIR=./uploads` vào `.env.example`; thêm `server/uploads/` và `server/uploads-test/` vào `.gitignore` gốc.
- [ ] **Step 4:** Trong `main()` của `seed.ts` và `seed-erp.ts`, gọi `await clearUploads()` ngay sau `truncateAll()`. Trong `test/helpers.ts`, `resetDb` cũng gọi `clearUploads()`.
- [ ] **Step 5:** `npm test` — toàn bộ test cũ vẫn PASS.
- [ ] **Step 6:** Commit `feat(server): Attachment model and upload storage`.

### Task 2: API ảnh của ticket, xem file, xóa

**Files:**
- Create: `server/src/dto/attachment.ts`, `server/src/services/attachmentService.ts`, `server/src/routes/attachmentRoutes.ts`, `server/test/attachments.test.ts`
- Modify: `server/src/app.ts`, `server/src/lib/errors.ts`, `server/src/routes/ticketRoutes.ts`, `server/src/services/ticketService.ts`, `server/src/dto/ticket.ts`

**Interfaces:**
- Consumes: Task 1 (`uploadImages`, `validateImages`, `writeImages`, `removeStoredFiles`, `storedPath`), `findTicketByKey`, `recordActivity`, `toUserRef`, `idParam`, `can`.
- Produces:
  - `type AttachmentDTO = { id: number; ticketId: number; commentId: number | null; fileName: string; mimeType: string; size: number; uploader: UserRef; createdAt: Date }`; `toAttachmentDTO(row with uploader)`.
  - `addTicketAttachments(key: string, files: Express.Multer.File[] | undefined, actor: PublicUser): Promise<AttachmentDTO[]>` — 1 Activity `ATTACHMENT_ADDED`, `newValue` = tên file nối bằng `", "`.
  - `addCommentAttachments(commentId: unknown, files, actor): Promise<AttachmentDTO[]>` (thân viết ở Task 3; khai báo dùng chung helper nội bộ `saveAttachments(ticketId, commentId | null, files, actor)`).
  - `getAttachmentFile(id: unknown): Promise<{ path: string; mimeType: string; fileName: string }>` — 404 nếu không có bản ghi, ticket đã xóa mềm, hoặc file không còn trên ổ.
  - `deleteAttachment(id: unknown, actor: PublicUser): Promise<void>` — ảnh ticket: ai cũng xóa được, ghi Activity `ATTACHMENT_DELETED` với `oldValue` = tên file; ảnh comment: chỉ tác giả comment, không ghi Activity. Xóa file sau khi commit.
  - Routes: `POST /tickets/:key/attachments` (201, mảng DTO), `GET /attachments/:id/file`, `DELETE /attachments/:id` (204).
  - `TicketDetailDTO` thêm `attachments: AttachmentDTO[]` (chỉ `commentId: null`, cũ → mới).
  - `errorHandler`: `MulterError` `LIMIT_FILE_SIZE` → 400 `Ảnh vượt quá 10MB`; `LIMIT_FILE_COUNT` và `LIMIT_UNEXPECTED_FILE` → 400 `Tối đa 10 ảnh mỗi lần`.
  - `GET` file trả header: `Content-Type` = mimeType, `Content-Disposition: inline; filename*=UTF-8''<encodeURIComponent(fileName)>`, `Cache-Control: private, max-age=31536000, immutable`.

- [ ] **Step 1: Viết test hỏng** trong `test/attachments.test.ts` (dùng `setupProject`, `createTicket`, `loginAs`, `createUser`; ảnh mẫu là `Buffer` PNG 1×1 hằng trong file test; ảnh lớn = `Buffer.alloc(10*1024*1024 + 1)` với tên `.png`):
  - `upload 2 ảnh → 201, 2 DTO, detail.attachments có 2, Activity ATTACHMENT_ADDED` — `expect(res.body.map(a => a.fileName)).toEqual(["a.png", "b.jpg"])`.
  - `tên tiếng Việt giữ nguyên dấu` — `.attach("files", png, "ảnh lỗi.png")` → `fileName === "ảnh lỗi.png"`.
  - `GET file → 200, đúng bytes và content-type` — `expect(Buffer.compare(res.body, png)).toBe(0)`; `content-type` bắt đầu bằng `image/png`.
  - `sai loại (.txt / text/plain) → 400 'Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP'`; `ảnh .svg → 400 cùng thông báo`.
  - `1 ảnh hợp lệ + 1 sai loại → 400, không có bản ghi, thư mục upload rỗng`.
  - `quá 10MB → 400 'Ảnh vượt quá 10MB'`; `11 ảnh → 400 'Tối đa 10 ảnh mỗi lần'`; `không có file → 400 'Chưa chọn ảnh nào'`.
  - `chưa đăng nhập: POST và GET file → 401`.
  - `GET id không tồn tại / id 'abc' → 404`; `file trên ổ bị xóa tay → 404 'Không tìm thấy ảnh'`.
  - `DELETE ảnh ticket bởi người khác → 204, file biến mất trên ổ, Activity ATTACHMENT_DELETED oldValue = tên file`.
  - `ticket không tồn tại → 404`.
- [ ] **Step 2:** `npx vitest run test/attachments.test.ts` — FAIL (route chưa có).
- [ ] **Step 3:** Hiện thực các Interfaces trên. Ghi file trước, rồi `prisma.$transaction` tạo bản ghi + Activity; nếu transaction lỗi thì `removeStoredFiles` rồi ném tiếp. `GET` dùng `res.sendFile(path)`.
- [ ] **Step 4:** `npx vitest run test/attachments.test.ts` — PASS; `npm test` — tất cả PASS.
- [ ] **Step 5:** Commit `feat(server): ticket image attachments`.

### Task 3: Ảnh của comment

**Files:**
- Modify: `server/src/services/attachmentService.ts`, `server/src/services/commentService.ts`, `server/src/routes/commentRoutes.ts`, `server/test/attachments.test.ts`

**Interfaces:**
- Consumes: Task 2 (`saveAttachments`, `AttachmentDTO`, `toAttachmentDTO`, `removeStoredFiles`).
- Produces:
  - `POST /comments/:id/attachments` → 201, mảng DTO (có `commentId`). Chỉ tác giả comment; không ghi Activity.
  - `CommentDTO` thêm `attachments: AttachmentDTO[]` (cũ → mới) trong `listComments`, `addComment` (mảng rỗng), `editComment`.
  - `deleteComment` lấy `storedName` các ảnh của comment trước khi xóa, xóa comment (cascade bản ghi), rồi `removeStoredFiles` sau commit.

- [ ] **Step 1: Thêm test hỏng:**
  - `tác giả upload ảnh vào comment → 201; GET /tickets/PRJ-1/comments có attachments 1 phần tử; detail.attachments vẫn rỗng`.
  - `người khác upload vào comment → 403 'Bạn chỉ có thể sửa/xóa comment của mình'`.
  - `người khác xóa ảnh của comment → 403; tác giả xóa → 204`.
  - `xóa comment → bản ghi Attachment của nó = 0, file trên ổ biến mất`.
  - `comment không tồn tại → 404`.
- [ ] **Step 2:** `npx vitest run test/attachments.test.ts` — các test mới FAIL.
- [ ] **Step 3:** Hiện thực.
- [ ] **Step 4:** `npm test` — tất cả PASS (gồm `comments.test.ts` cũ).
- [ ] **Step 5:** Commit `feat(server): comment image attachments`.

### Task 4: Client — API và khu "Ảnh đính kèm" của ticket

**Files:**
- Create: `client/src/state/attachmentsApi.ts`, `client/src/components/Attachments/AttachmentGrid.tsx`, `client/src/components/Attachments/ImagePicker.tsx`
- Modify: `client/src/state/ticketsApi.ts`, `client/src/state/commentsApi.ts`, `client/src/app/tickets/[key]/TicketDetailView.tsx`, `client/src/app/tickets/[key]/ActivityList.tsx`

**Interfaces:**
- Consumes: API Task 2–3.
- Produces:
  - Type `Attachment` (giống `AttachmentDTO`, ngày là `string`); `attachmentUrl(id: number): string` → `/api/attachments/${id}/file`.
  - `TicketDetail.attachments: Attachment[]`, `Comment.attachments: Attachment[]`, `Activity.kind` thêm 2 giá trị.
  - Mutations (`api.injectEndpoints`, gửi `FormData`, field `files`): `uploadTicketAttachments({ key, files: File[] })` → invalidate `{ type: "Ticket", id: key }`; `uploadCommentAttachments({ commentId, key, files })` → invalidate `{ type: "Comments", id: key }`; `deleteAttachment({ id, key })` → invalidate cả hai.
  - `<AttachmentGrid items={Attachment[]} canDelete={(a) => boolean} onDelete={(a) => void} />` — ảnh nhỏ 96×96 `object-cover`, bấm mở ảnh lớn trong `Modal` có sẵn kèm tên file; nút xóa hỏi `confirm("Xóa ảnh này?")`.
  - `<ImagePicker onFiles={(files: File[]) => void} pasteTarget?: "window" | "self" />` — nút "Thêm ảnh" (input `accept="image/png,image/jpeg,image/gif,image/webp" multiple`), nhận kéo thả lên vùng của nó, nhận Ctrl+V ảnh từ clipboard. Lọc bỏ file không phải ảnh và báo `Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP` ngay trên client.
  - `describeActivity`: `ATTACHMENT_ADDED` → `đã đính kèm ảnh: ${newValue}`; `ATTACHMENT_DELETED` → `đã xóa ảnh: ${oldValue}`.

- [ ] **Step 1:** Viết `attachmentsApi.ts` và cập nhật types.
- [ ] **Step 2:** Viết `AttachmentGrid` và `ImagePicker`.
- [ ] **Step 3:** Trong `TicketDetailView`, dưới khối "Mô tả": tiêu đề "Ảnh đính kèm (n)", `ImagePicker` với `pasteTarget="window"` (bỏ qua paste khi đang gõ trong input/textarea), `AttachmentGrid` (`canDelete` luôn true). Khi upload: hiện "Đang tải ảnh…", lỗi hiện bằng `errorMessage(err)`.
- [ ] **Step 4:** `cd client && npx tsc --noEmit && npm run lint` — không lỗi.
- [ ] **Step 5:** Commit `feat(client): ticket image attachments`.

### Task 5: Client — ảnh trong comment, rồi kiểm tra toàn bộ

**Files:**
- Modify: `client/src/app/tickets/[key]/CommentList.tsx`

**Interfaces:**
- Consumes: Task 4 (`ImagePicker` với `pasteTarget="self"`, `AttachmentGrid`, `useAddCommentMutation`, `useUploadCommentAttachmentsMutation`, `useDeleteAttachmentMutation`).

- [ ] **Step 1:** Ô viết comment: `ImagePicker` gắn vào ô; ảnh chờ gửi hiện ảnh nhỏ (dùng `URL.createObjectURL`, thu hồi khi bỏ) có nút bỏ. Nội dung comment vẫn bắt buộc như hiện nay (không gửi comment chỉ có ảnh). Khi Gửi: `addComment` → nếu có ảnh thì `uploadCommentAttachments(commentId)`; nếu upload lỗi, comment vẫn còn và báo lỗi, giữ ảnh chờ để thử lại vào đúng comment đó.
- [ ] **Step 2:** Mỗi `CommentItem` hiện `AttachmentGrid` dưới nội dung; `canDelete` = `mine`.
- [ ] **Step 3:** `npx tsc --noEmit && npm run lint` — không lỗi.
- [ ] **Step 4: Kiểm tra tay** (server dev + client `npm run build && npm run start`): đăng nhập `po`; trên một ticket: thêm ảnh bằng nút, kéo thả, Ctrl+V ảnh chụp màn hình; mở ảnh lớn; xóa; lịch sử thay đổi có dòng tương ứng. Comment kèm 2 ảnh; đăng nhập `ba` thấy ảnh nhưng không có nút xóa. Upload ảnh ~9MB qua `localhost:3000` thành công; ảnh 11MB báo `Ảnh vượt quá 10MB`.
- [ ] **Step 5:** Commit `feat(client): image attachments in comments`.
