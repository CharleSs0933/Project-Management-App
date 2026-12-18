import type { Priority, Severity, TicketType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { Tx } from "../lib/tx";
import { bad, enumValue, optEnum, optId, optString, reqString } from "../lib/validate";
import { compareRank, rankBetween } from "../domain/rank";
import { PRIORITY_ORDER, SEVERITIES, TICKET_TYPES } from "../domain/labels";
import { ticketInclude, TicketDTO, toTicketDTO } from "../dto/ticket";
import type { PublicUser } from "../dto/user";
import { getProject } from "./projectService";
import { recordActivity } from "./activityService";

export type CreateTicketInput = {
  type: TicketType;
  title: string;
  description?: string | null;
  priority?: Priority;
  storyPoints?: number | null;
  epicId?: number | null;
  parentId?: number | null;
  assigneeId?: number | null;
  severity?: Severity | null;
  stepsToReproduce?: string | null;
  environment?: string | null;
  dueDate?: string | null;
  tags?: string | null;
};

const PARENT_TYPES: TicketType[] = ["STORY", "TASK", "BUG"];

/**
 * Rank cuối cùng: lớn hơn mọi ticket (kể cả đã xóa), nên ticket mới luôn ở cuối nhóm.
 * Khóa dòng Project để các giao dịch song song không sinh trùng rank.
 */
export async function nextRank(tx: Tx): Promise<string> {
  await tx.$queryRaw`SELECT id FROM "Project" ORDER BY id LIMIT 1 FOR UPDATE`;
  const rows = await tx.ticket.findMany({ select: { backlogRank: true } });
  let max: string | null = null;
  for (const r of rows) if (max === null || compareRank(r.backlogRank, max) > 0) max = r.backlogRank;
  return rankBetween(max, null);
}

// ---------- Kiểm tra đầu vào dùng chung cho create/update ----------

export function parseStoryPoints(v: unknown): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 1000) bad("Story point phải là số nguyên ≥ 0");
  return n;
}

export function parseDate(v: unknown, label: string): Date | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) bad(`${label} không hợp lệ`);
  return d;
}

export async function assertAssignee(tx: Tx, assigneeId: number | null | undefined): Promise<void> {
  if (assigneeId == null) return;
  const u = await tx.user.findUnique({ where: { id: assigneeId } });
  if (!u || !u.isActive) bad("Người được giao không hợp lệ");
}

export async function assertEpic(tx: Tx, epicId: number | null | undefined): Promise<void> {
  if (epicId == null) return;
  const e = await tx.ticket.findUnique({ where: { id: epicId } });
  if (!e || e.deletedAt || e.type !== "EPIC") bad("Epic không hợp lệ");
}

async function loadParent(tx: Tx, parentId: number) {
  const p = await tx.ticket.findUnique({ where: { id: parentId } });
  if (!p || p.deletedAt || !PARENT_TYPES.includes(p.type)) {
    bad("Ticket cha phải là Story, Task hoặc Bug");
  }
  return p;
}

export function parseCreateInput(body: Record<string, unknown>): CreateTicketInput {
  return {
    type: enumValue(body.type, TICKET_TYPES, "Loại ticket") as TicketType,
    title: reqString(body.title, "Tiêu đề", 200),
    description: optString(body.description, "Mô tả"),
    priority: optEnum(body.priority, PRIORITY_ORDER, "Độ ưu tiên") as Priority | undefined,
    storyPoints: parseStoryPoints(body.storyPoints),
    epicId: optId(body.epicId, "Epic"),
    parentId: optId(body.parentId, "Ticket cha"),
    assigneeId: optId(body.assigneeId, "Người được giao"),
    severity: body.severity == null ? null : (enumValue(body.severity, SEVERITIES, "Mức độ nghiêm trọng") as Severity),
    stepsToReproduce: optString(body.stepsToReproduce, "Các bước tái hiện"),
    environment: optString(body.environment, "Môi trường", 500),
    dueDate: body.dueDate as string | null | undefined,
    tags: optString(body.tags, "Tags", 500),
  };
}

export async function createTicket(body: Record<string, unknown>, actor: PublicUser): Promise<TicketDTO> {
  const input = parseCreateInput(body);
  const dueDate = parseDate(input.dueDate, "Hạn");
  const project = await getProject();

  const id = await prisma.$transaction(async (tx) => {
    let epicId = input.epicId ?? null;
    let parentId = input.parentId ?? null;
    if (input.type === "EPIC") {
      if (epicId || parentId) bad("Epic không thể thuộc epic khác hoặc có ticket cha");
    } else if (input.type === "SUBTASK") {
      if (!parentId) bad("Sub-task phải có ticket cha");
      if (epicId) bad("Sub-task không gắn trực tiếp vào epic");
      await loadParent(tx, parentId);
    } else {
      if (parentId) bad("Chỉ sub-task mới có ticket cha");
      await assertEpic(tx, epicId);
    }
    await assertAssignee(tx, input.assigneeId);
    if (input.type !== "SUBTASK") parentId = null;
    if (input.type === "EPIC" || input.type === "SUBTASK") epicId = null;

    const isBug = input.type === "BUG";
    const updated = await tx.project.update({
      where: { id: project.id },
      data: { nextTicketNumber: { increment: 1 } },
    });
    const ticket = await tx.ticket.create({
      data: {
        projectId: project.id,
        number: updated.nextTicketNumber - 1,
        type: input.type,
        title: input.title,
        description: input.description ?? null,
        priority: input.priority ?? "MEDIUM",
        storyPoints: input.storyPoints ?? null,
        epicId,
        parentId,
        assigneeId: input.assigneeId ?? null,
        backlogRank: await nextRank(tx),
        severity: isBug ? input.severity ?? null : null,
        stepsToReproduce: isBug ? input.stepsToReproduce ?? null : null,
        environment: isBug ? input.environment ?? null : null,
        dueDate: dueDate ?? null,
        tags: input.tags ?? null,
        reporterId: actor.id,
      },
    });
    await recordActivity(tx, { ticketId: ticket.id, actorId: actor.id, kind: "CREATED" });
    return ticket.id;
  });

  return getTicketDTO(id);
}

export async function getTicketDTO(id: number): Promise<TicketDTO> {
  const project = await getProject();
  const t = await prisma.ticket.findUniqueOrThrow({ where: { id }, include: ticketInclude });
  return toTicketDTO(t, project.key);
}
