import { Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { bad, enumValue, optEnum, reqString } from "../lib/validate";
import { PublicUser, toPublicUser } from "../dto/user";
import { assertPassword, hashPassword } from "./authService";

export const ROLES: readonly Role[] = ["PO", "BA", "DEV"];
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;

export async function listUsers(): Promise<PublicUser[]> {
  const users = await prisma.user.findMany();
  return users
    .map(toPublicUser)
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "vi"));
}

export async function createUser(input: Record<string, unknown>): Promise<PublicUser> {
  const username = reqString(input.username, "Tên đăng nhập", 30).toLowerCase();
  if (!USERNAME_RE.test(username)) bad("Tên đăng nhập chỉ gồm chữ thường, số, . _ - (3–30 ký tự)");
  const displayName = reqString(input.displayName, "Tên hiển thị", 100);
  const role = enumValue(input.role, ROLES, "Vai trò");
  assertPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: { username, displayName, role, passwordHash: await hashPassword(input.password) },
    });
    return toPublicUser(user);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AppError(409, "Tên đăng nhập đã tồn tại");
    }
    throw e;
  }
}

async function findUser(id: number) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, "Không tìm thấy người dùng");
  return user;
}

export async function updateUser(id: number, input: Record<string, unknown>, actor: PublicUser): Promise<PublicUser> {
  await findUser(id);
  const data: Prisma.UserUpdateInput = {};
  if (input.displayName !== undefined) data.displayName = reqString(input.displayName, "Tên hiển thị", 100);
  const role = optEnum(input.role, ROLES, "Vai trò");
  if (role) data.role = role;
  if (input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean") bad("Trạng thái không hợp lệ");
    if (input.isActive === false && id === actor.id) bad("Không thể vô hiệu hóa chính mình");
    data.isActive = input.isActive;
  }
  return toPublicUser(await prisma.user.update({ where: { id }, data }));
}

export async function resetPassword(id: number, password: unknown): Promise<void> {
  await findUser(id);
  assertPassword(password);
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
}
