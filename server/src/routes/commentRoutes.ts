import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { deleteComment, editComment } from "../services/commentService";

const router = Router();

router.patch("/:id", asyncHandler(async (req, res) => {
  res.json(await editComment(req.params.id, req.body?.body, req.user!));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteComment(req.params.id, req.user!);
  res.status(204).end();
}));

export default router;
