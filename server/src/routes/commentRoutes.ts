import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { deleteComment, editComment } from "../services/commentService";
import { addCommentAttachments } from "../services/attachmentService";
import { uploadImages } from "../lib/uploads";

const router = Router();

router.patch("/:id", asyncHandler(async (req, res) => {
  res.json(await editComment(req.params.id, req.body?.body, req.user!));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteComment(req.params.id, req.user!);
  res.status(204).end();
}));

router.post("/:id/attachments", uploadImages, asyncHandler(async (req, res) => {
  res.status(201).json(await addCommentAttachments(req.params.id, req.files as Express.Multer.File[] | undefined, req.user!));
}));

export default router;
