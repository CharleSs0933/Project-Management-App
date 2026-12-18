import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { idParam } from "../lib/validate";
import { createUser, listUsers, resetPassword, updateUser } from "../services/userService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(await listUsers());
}));

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await createUser(req.body ?? {}));
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  res.json(await updateUser(idParam(req.params.id), req.body ?? {}, req.user!));
}));

router.post("/:id/reset-password", asyncHandler(async (req, res) => {
  await resetPassword(idParam(req.params.id), req.body?.password);
  res.status(204).end();
}));

export default router;
