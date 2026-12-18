import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma";
import { AUTH_COOKIE, verifyToken } from "../services/authService";
import { toPublicUser } from "../dto/user";

export const requireAuth: RequestHandler = (req, res, next) => {
  const deny = () => res.status(401).json({ message: "Chưa đăng nhập" });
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
