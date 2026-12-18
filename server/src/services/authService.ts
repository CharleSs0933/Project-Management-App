import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { PublicUser, toPublicUser } from "../dto/user";

export const AUTH_COOKIE = "pm_token";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
export const MIN_PASSWORD = 8;

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET chưa được cấu hình");
  return s;
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(userId: number): string {
  return jwt.sign({ userId }, secret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): { userId: number } | null {
  try {
    const payload = jwt.verify(token, secret());
    if (typeof payload === "object" && typeof payload.userId === "number") return { userId: payload.userId };
    return null;
  } catch {
    return null;
  }
}

export function assertPassword(password: unknown): asserts password is string {
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    throw new AppError(400, "Mật khẩu tối thiểu 8 ký tự");
  }
}

export async function login(username: string, password: string): Promise<{ user: PublicUser; token: string }> {
  const fail = new AppError(401, "Sai tên đăng nhập hoặc mật khẩu");
  if (typeof username !== "string" || typeof password !== "string") throw fail;
  const user = await prisma.user.findUnique({ where: { username: username.trim().toLowerCase() } });
  if (!user || !user.isActive) throw fail;
  if (!(await verifyPassword(password, user.passwordHash))) throw fail;
  return { user: toPublicUser(user), token: signToken(user.id) };
}

export async function changePassword(userId: number, currentPassword: unknown, newPassword: unknown): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (typeof currentPassword !== "string" || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, "Mật khẩu hiện tại không đúng");
  }
  assertPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(newPassword) } });
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: SEVEN_DAYS_MS });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
}
