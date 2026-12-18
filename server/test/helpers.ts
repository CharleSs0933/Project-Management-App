import { prisma } from "../src/lib/prisma";

export async function resetDb(): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

import request from "supertest";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { createApp } from "../src/app";

let userSeq = 0;

export async function createUser(
  p: Partial<{ username: string; displayName: string; role: Role; password: string; isActive: boolean }> = {},
) {
  userSeq += 1;
  const username = (p.username ?? `user${userSeq}`).toLowerCase();
  return prisma.user.create({
    data: {
      username,
      displayName: p.displayName ?? `User ${userSeq}`,
      role: p.role ?? "DEV",
      isActive: p.isActive ?? true,
      passwordHash: await bcrypt.hash(p.password ?? "password123", 4),
    },
  });
}

export async function createProject(p: Partial<{ key: string; name: string }> = {}) {
  return prisma.project.create({ data: { key: p.key ?? "PRJ", name: p.name ?? "Dự án" } });
}

export async function loginAs(user: { username: string }, password = "password123") {
  const agent = request.agent(createApp());
  const res = await agent.post("/auth/login").send({ username: user.username, password });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}
