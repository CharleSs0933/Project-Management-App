import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { deleteAttachment, getAttachmentFile } from "../services/attachmentService";

const router = Router();

router.get("/:id/file", asyncHandler(async (req, res) => {
  const f = await getAttachmentFile(req.params.id);
  res.setHeader("Content-Type", f.mimeType);
  res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(f.fileName)}`);
  res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
  await new Promise<void>((resolve, reject) => res.sendFile(f.path, { cacheControl: false }, (err) => (err ? reject(err) : resolve())));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteAttachment(req.params.id, req.user!);
  res.status(204).end();
}));

export default router;
