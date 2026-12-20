import { Router } from "express";
import { AppError, asyncHandler } from "../lib/errors";
import { deleteAttachment, getAttachmentFile, NOT_FOUND } from "../services/attachmentService";
import { isInlineMime } from "../lib/uploads";

const router = Router();

router.get("/:id/file", asyncHandler(async (req, res) => {
  const f = await getAttachmentFile(req.params.id);
  if (f.file.kind === "url") {
    // File nằm trên bucket: chuyển hướng tới URL ký sẵn (header Content-Type/Disposition lưu kèm object).
    // Không cache lần chuyển hướng vì URL hết hạn sau 1 giờ.
    res.set("Cache-Control", "private, no-store");
    res.redirect(302, f.file.url);
    return;
  }
  const filePath = f.file.path;
  // Header chỉ được đặt khi file thực sự bắt đầu gửi, để response lỗi vẫn là JSON.
  // Chỉ ảnh và PDF được mở trong trình duyệt; file khác (kể cả .txt) luôn tải xuống.
  const disposition = isInlineMime(f.mimeType) ? "inline" : "attachment";
  const headers = {
    "Content-Type": f.mimeType,
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(f.fileName)}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=31536000, immutable",
  };
  await new Promise<void>((resolve, reject) =>
    res.sendFile(filePath, { cacheControl: false, headers }, (err?: NodeJS.ErrnoException) => {
      if (!err || res.headersSent) return resolve();
      reject(err.code === "ENOENT" ? new AppError(404, NOT_FOUND) : err);
    }),
  );
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteAttachment(req.params.id, req.user!);
  res.status(204).end();
}));

export default router;
