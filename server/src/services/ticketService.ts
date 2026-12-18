import type { Priority, Prisma, PrismaClient, Severity, TicketStatus, TicketType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { Tx } from "../lib/tx";
import { bad, enumValue, optEnum, optId, optString, reqString } from "../lib/validate";
import { compareRank, rankBetween } from "../domain/rank";
import { PRIORITY_ORDER, SEVERITIES, TICKET_TYPES } from "../domain/labels";
import { ticketInclude, TicketDTO, toTicketDTO } from "../dto/ticket";
import type { PublicUser } from "../dto/user";
import { getProject } from "./projectService";
import { recordActivity } from "./activityService";
import { AppError } from "../lib/errors";
import { parseTicketKey } from "../domain/ticketKey";
import { STATUS_ORDER } from "../domain/labels";
import { diffTicket } from "../domain/diffTicket";
import { toUserRef, UserRef } from "../dto/user";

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

// ---------- Đọc / sửa / xóa ----------


type Db = Tx | PrismaClient;

export async function findTicketByKey(db: Db, key: string) {
  const number = parseTicketKey(key);
  const project = await getProject();
  const t =
    number === null
      ? null
      : await db.ticket.findUnique({
          where: { projectId_number: { projectId: project.id, number } },
          include: ticketInclude,
        });
  if (!t || t.deletedAt) throw new AppError(404, "Không tìm thấy ticket");
  return t;
}

export type TicketDetailDTO = TicketDTO & { subtasks: TicketDTO[] };

export async function getTicketDetail(key: string): Promise<TicketDetailDTO> {
  const project = await getProject();
  const t = await findTicketByKey(prisma, key);
  const subs = await prisma.ticket.findMany({
    where: { parentId: t.id, deletedAt: null },
    include: ticketInclude,
    orderBy: { number: "asc" },
  });
  return { ...toTicketDTO(t, project.key), subtasks: subs.map((s) => toTicketDTO(s, project.key)) };
}

export async function updateTicket(key: string, body: Record<string, unknown>, actor: PublicUser): Promise<TicketDTO> {
  const project = await getProject();
  const id = await prisma.$transaction(async (tx) => {
    const before = await findTicketByKey(tx, key);
    const data: Prisma.TicketUncheckedUpdateInput = {};

    const type = optEnum(body.type, TICKET_TYPES, "Loại ticket") as TicketType | undefined;
    const newType = type ?? before.type;
    if (type && type !== before.type) {
      if (type === "SUBTASK" || before.type === "SUBTASK") bad("Không thể đổi loại sub-task");
      if (type === "EPIC") {
        if (before.epicId || before._count.subtasks > 0) bad("Không thể đổi thành epic khi đang thuộc epic hoặc có sub-task");
      }
      if (before.type === "EPIC") {
        const children = await tx.ticket.count({ where: { epicId: before.id, deletedAt: null } });
        if (children > 0) bad("Epic còn ticket con");
      }
      data.type = type;
    }

    if (body.title !== undefined) data.title = reqString(body.title, "Tiêu đề", 200);
    const description = optString(body.description, "Mô tả");
    if (description !== undefined) data.description = description;
    if (body.status !== undefined) data.status = enumValue(body.status, STATUS_ORDER, "Trạng thái") as TicketStatus;
    const priority = optEnum(body.priority, PRIORITY_ORDER, "Độ ưu tiên");
    if (priority) data.priority = priority as Priority;
    const storyPoints = parseStoryPoints(body.storyPoints);
    if (storyPoints !== undefined) data.storyPoints = storyPoints;
    const dueDate = parseDate(body.dueDate, "Hạn");
    if (dueDate !== undefined) data.dueDate = dueDate;
    const tags = optString(body.tags, "Tags", 500);
    if (tags !== undefined) data.tags = tags;

    const assigneeId = optId(body.assigneeId, "Người được giao");
    if (assigneeId !== undefined) {
      await assertAssignee(tx, assigneeId);
      data.assigneeId = assigneeId;
    }

    const epicId = optId(body.epicId, "Epic");
    if (epicId !== undefined) {
      if (epicId !== null && !PARENT_TYPES.includes(newType)) bad("Chỉ Story, Task, Bug mới thuộc epic");
      await assertEpic(tx, epicId);
      data.epicId = epicId;
    }
    if (newType === "EPIC") data.epicId = null;

    if (body.severity !== undefined) {
      data.severity = body.severity === null ? null : (enumValue(body.severity, SEVERITIES, "Mức độ nghiêm trọng") as Severity);
    }
    const steps = optString(body.stepsToReproduce, "Các bước tái hiện");
    if (steps !== undefined) data.stepsToReproduce = steps;
    const env = optString(body.environment, "Môi trường", 500);
    if (env !== undefined) data.environment = env;

    await tx.ticket.update({ where: { id: before.id }, data });
    const after = await tx.ticket.findUniqueOrThrow({ where: { id: before.id }, include: ticketInclude });
    for (const c of diffTicket(before, after, project.key)) {
      await recordActivity(tx, { ticketId: before.id, actorId: actor.id, kind: "FIELD_CHANGED", ...c });
    }
    return before.id;
  });
  return getTicketDTO(id);
}

export async function deleteTicket(key: string, actor: PublicUser): Promise<void> {
  const project = await getProject();
  await prisma.$transaction(async (tx) => {
    const t = await findTicketByKey(tx, key);
    const now = new Date();
    await tx.ticket.update({ where: { id: t.id }, data: { deletedAt: now } });
    await recordActivity(tx, { ticketId: t.id, actorId: actor.id, kind: "DELETED" });

    if (t.type === "EPIC") {
      const children = await tx.ticket.findMany({ where: { epicId: t.id, deletedAt: null } });
      for (const c of children) {
        await tx.ticket.update({ where: { id: c.id }, data: { epicId: null } });
        await recordActivity(tx, {
          ticketId: c.id,
          actorId: actor.id,
          kind: "FIELD_CHANGED",
          field: "epic",
          oldValue: `${project.key}-${t.number}`,
          newValue: null,
        });
      }
    }
    const subs = await tx.ticket.findMany({ where: { parentId: t.id, deletedAt: null } });
    for (const s of subs) {
      await tx.ticket.update({ where: { id: s.id }, data: { deletedAt: now } });
      await recordActivity(tx, { ticketId: s.id, actorId: actor.id, kind: "DELETED" });
    }
  });
}

export type ActivityDTO = {
  id: number;
  kind: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  actor: UserRef;
  createdAt: Date;
};

export async function listActivities(key: string): Promise<ActivityDTO[]> {
  const t = await findTicketByKey(prisma, key);
  const rows = await prisma.activity.findMany({
    where: { ticketId: t.id },
    include: { actor: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return rows.map((a) => ({
    id: a.id,
    kind: a.kind,
    field: a.field,
    oldValue: a.oldValue,
    newValue: a.newValue,
    actor: toUserRef(a.actor),
    createdAt: a.createdAt,
  }));
}
