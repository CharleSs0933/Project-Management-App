import type { Project } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { bad, optString, reqString } from "../lib/validate";

export type ProjectDTO = { id: number; key: string; name: string; description: string | null };

const KEY_RE = /^[A-Z][A-Z0-9]{1,9}$/;

/** MVP chỉ có một dự án: lấy dự án có id nhỏ nhất. */
export async function getProject(): Promise<Project> {
  const project = await prisma.project.findFirst({ orderBy: { id: "asc" } });
  if (!project) throw new AppError(500, "Chưa có dự án");
  return project;
}

export function toProjectDTO(p: Project): ProjectDTO {
  return { id: p.id, key: p.key, name: p.name, description: p.description };
}

export async function updateProject(input: Record<string, unknown>): Promise<ProjectDTO> {
  const project = await getProject();
  const data: { key?: string; name?: string; description?: string | null } = {};
  if (input.key !== undefined) {
    if (typeof input.key !== "string" || !KEY_RE.test(input.key)) {
      bad("Mã dự án gồm 2–10 ký tự in hoa/số, bắt đầu bằng chữ");
    }
    data.key = input.key as string;
  }
  if (input.name !== undefined) data.name = reqString(input.name, "Tên dự án", 100);
  const description = optString(input.description, "Mô tả", 2000);
  if (description !== undefined) data.description = description;
  return toProjectDTO(await prisma.project.update({ where: { id: project.id }, data }));
}
