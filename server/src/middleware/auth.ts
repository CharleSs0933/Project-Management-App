import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma";
import { AUTH_COOKIE, clearAuthCookie, verifyToken } from "../services/authService";
import { toPublicUser } from "../dto/user";

export const requireAuth: RequestHandler = (req, res, next) => {
  // Xóa cookie hỏng/hết hiệu lực, nếu không middleware của client sẽ chuyển /login → / mãi.
  const deny = () => {
    clearAuthCookie(res);
    res.status(401).json({ message: "Chưa đăng nhập" });
  };
  const token = req.cookies?.[AUTH_COOKIE];
  const payload = typeof token === "string" ? verifyToken(token) : null;
  if (!payload) {
    deny();
    return;
  }
  prisma.user
    .findUnique({ where: { id: payload.userId } })
    .then((user) => {
      if (!user || !user.isActive) {
        deny();
        return;
      }
      req.user = toPublicUser(user);
      next();
    })
    .catch(next);
};
