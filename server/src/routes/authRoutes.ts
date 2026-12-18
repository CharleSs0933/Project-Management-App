import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { changePassword, clearAuthCookie, login, setAuthCookie } from "../services/authService";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { user, token } = await login(req.body?.username, req.body?.password);
    setAuthCookie(res, token);
    res.json({ user });
  }),
);

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post(
  "/change-password",
  requireAuth,
  asyncHandler(async (req, res) => {
    await changePassword(req.user!.id, req.body?.currentPassword, req.body?.newPassword);
    res.status(204).end();
  }),
);

export default router;
