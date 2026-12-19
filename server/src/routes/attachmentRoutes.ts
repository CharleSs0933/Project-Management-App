import { Router } from "express";
import { AppError, asyncHandler } from "../lib/errors";
import { deleteAttachment, getAttachmentFile } from "../services/attachmentService";

const router = Router();

router.get("/:id/file", asyncHandler(async (req, res) => {
  const f = await getAttachmentFile(req.params.id);
  // Header chỉ được đặt khi file thực sự bắt đầu gửi, để response lỗi vẫn là JSON.
  const headers = {
    "Content-Type": f.mimeType,
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.fileName)}`,
    "Cache-Control": "private, max-age=31536000, immutable",
  };
  await new Promise<void>((resolve, reject) =>
    res.sendFile(f.path, { cacheControl: false, headers }, (err?: NodeJS.ErrnoException) => {
      if (!err || res.headersSent) return resolve();
      reject(err.code === "ENOENT" ? new AppError(404, "Không tìm thấy ảnh") : err);
    }),
  );
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteAttachment(req.params.id, req.user!);
  res.status(204).end();
}));

export default router;
