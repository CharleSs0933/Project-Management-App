import { prisma } from "../src/lib/prisma";
import { truncateAll } from "../src/lib/db";
import { clearUploads } from "../src/lib/uploads";

export async function resetDb(): Promise<void> {
  await truncateAll();
  await clearUploads();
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

/** Tạo dự án PRJ + một user đã đăng nhập. */
export async function setupProject(role: Role = "PO") {
  const project = await createProject();
  const me = await createUser({ role, displayName: "Tôi" });
  const agent = await loginAs(me);
  return { project, me, agent };
}

/** Tạo ticket qua API, ném lỗi nếu không 201. */
export async function createTicket(agent: request.Agent, body: Record<string, unknown>) {
  const res = await agent.post("/tickets").send(body);
  if (res.status !== 201) throw new Error(`create ticket failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export async function createSprint(
  p: Partial<{ name: string; state: "PLANNED" | "ACTIVE" | "COMPLETED"; startDate: Date; endDate: Date }> = {},
) {
  const project = await prisma.project.findFirstOrThrow({ orderBy: { id: "asc" } });
  const start = p.startDate ?? new Date();
  return prisma.sprint.create({
    data: {
      projectId: project.id,
      name: p.name ?? "Sprint 1",
      state: p.state ?? "PLANNED",
      startDate: start,
      endDate: p.endDate ?? new Date(start.getTime() + 14 * 86_400_000),
    },
  });
}
