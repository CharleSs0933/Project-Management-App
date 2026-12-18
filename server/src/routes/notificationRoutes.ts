import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { listNotifications, markAllRead, markRead, unreadCount } from "../services/notificationService";

const router = Router();

router.get("/", asyncHandler(async (req, res) => {
  res.json(await listNotifications(req.user!.id));
}));

router.get("/unread-count", asyncHandler(async (req, res) => {
  res.json({ count: await unreadCount(req.user!.id) });
}));

router.post("/read-all", asyncHandler(async (req, res) => {
  await markAllRead(req.user!.id);
  res.status(204).end();
}));

router.post("/:id/read", asyncHandler(async (req, res) => {
  await markRead(req.params.id, req.user!.id);
  res.status(204).end();
}));

export default router;
