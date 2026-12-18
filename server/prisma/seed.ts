import dotenv from "dotenv";
dotenv.config();
import type { Project, Role, User } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { truncateAll } from "../src/lib/db";
import { hashPassword } from "../src/services/authService";

export const SEED_PASSWORD = "password123";

const USERS: { username: string; displayName: string; role: Role }[] = [
  { username: "po1", displayName: "Nguyễn An", role: "PO" },
  { username: "po2", displayName: "Trần Bình", role: "PO" },
  { username: "ba1", displayName: "Lê Chi", role: "BA" },
  { username: "ba2", displayName: "Phạm Dung", role: "BA" },
  { username: "ba3", displayName: "Hoàng Giang", role: "BA" },
  { username: "dev1", displayName: "Vũ Hà", role: "DEV" },
  { username: "dev2", displayName: "Đỗ Khánh", role: "DEV" },
  { username: "dev3", displayName: "Bùi Lan", role: "DEV" },
  { username: "dev4", displayName: "Đặng Minh", role: "DEV" },
  { username: "dev5", displayName: "Ngô Nam", role: "DEV" },
];

export async function seedUsers(): Promise<User[]> {
  const passwordHash = await hashPassword(SEED_PASSWORD);
  const users: User[] = [];
  for (const [i, u] of USERS.entries()) {
    users.push(await prisma.user.create({ data: { ...u, passwordHash, profilePictureUrl: `p${i + 1}.jpeg` } }));
  }
  return users;
}

export async function seedProject(): Promise<Project> {
  return prisma.project.create({
    data: { key: "PRJ", name: "Mini Jira", description: "Dự án mẫu" },
  });
}

async function main() {
  await truncateAll();
  const users = await seedUsers();
  const project = await seedProject();
  console.log(`Seed: ${users.length} users, project ${project.key}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
