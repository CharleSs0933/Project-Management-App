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
import { notify } from "./notificationService";
import { AppError } from "../lib/errors";
import { parseTicketKey } from "../domain/ticketKey";
import { STATUS_ORDER } from "../domain/labels";
import { diffTicket } from "../domain/diffTicket";
import { toUserRef, UserRef } from "../dto/user";
import { computeProgress, Progress } from "../domain/progress";
import type { AttachmentDTO } from "../dto/attachment";
import { listTicketAttachments } from "./attachmentService";

export type CreateTicketInput = {
  type: TicketType;
  title: string;
  description?: string | null;
  priority?: Priority;
  storyPoints?: number | null;
  epicId?: number | null;
  parentId?: number | null;
  assigneeId?: number | null;
  reviewerId?: number | null;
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

/** Người được chọn (giao việc / review) phải tồn tại và còn hoạt động. */
async function assertActiveUser(tx: Tx, userId: number | null | undefined, label: string): Promise<void> {
  if (userId == null) return;
  const u = await tx.user.findUnique({ where: { id: userId } });
  if (!u || !u.isActive) bad(`${label} không hợp lệ`);
}

export const assertAssignee = (tx: Tx, id: number | null | undefined) => assertActiveUser(tx, id, "Người được giao");
export const assertReviewer = (tx: Tx, id: number | null | undefined) => assertActiveUser(tx, id, "Người review");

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
    reviewerId: optId(body.reviewerId, "Người review"),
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
    let sprintId: number | null = null;
    if (input.type === "EPIC") {
      if (epicId || parentId) bad("Epic không thể thuộc epic khác hoặc có ticket cha");
    } else if (input.type === "SUBTASK") {
      if (!parentId) bad("Sub-task phải có ticket cha");
      if (epicId) bad("Sub-task không gắn trực tiếp vào epic");
      sprintId = (await loadParent(tx, parentId)).sprintId;
    } else {
      if (parentId) bad("Chỉ sub-task mới có ticket cha");
      await assertEpic(tx, epicId);
    }
    await assertAssignee(tx, input.assigneeId);
    await assertReviewer(tx, input.reviewerId);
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
        sprintId,
        assigneeId: input.assigneeId ?? null,
        reviewerId: input.reviewerId ?? null,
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
    if (ticket.assigneeId) {
      await notify(tx, { userIds: [ticket.assigneeId], kind: "ASSIGNED", actorId: actor.id, ticketId: ticket.id });
    }
    if (ticket.reviewerId) {
      await notify(tx, { userIds: [ticket.reviewerId], kind: "REVIEW_REQUESTED", actorId: actor.id, ticketId: ticket.id });
    }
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

export type TicketDetailDTO = TicketDTO & { subtasks: TicketDTO[]; attachments: AttachmentDTO[] };

export async function getTicketDetail(key: string): Promise<TicketDetailDTO> {
  const project = await getProject();
  const t = await findTicketByKey(prisma, key);
  const subs = await prisma.ticket.findMany({
    where: { parentId: t.id, deletedAt: null },
    include: ticketInclude,
    orderBy: { number: "asc" },
  });
  return {
    ...toTicketDTO(t, project.key),
    subtasks: subs.map((s) => toTicketDTO(s, project.key)),
    attachments: await listTicketAttachments(t.id),
  };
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
    const reviewerId = optId(body.reviewerId, "Người review");
    if (reviewerId !== undefined) {
      await assertReviewer(tx, reviewerId);
      data.reviewerId = reviewerId;
    }

    const epicId = optId(body.epicId, "Epic");
    if (epicId !== undefined) {
      if (epicId !== null && !PARENT_TYPES.includes(newType)) bad("Chỉ Story, Task, Bug mới thuộc epic");
      await assertEpic(tx, epicId);
      data.epicId = epicId;
    }
    if (newType === "EPIC") {
      data.epicId = null;
      data.sprintId = null;
    }

    const sprintId = optId(body.sprintId, "Sprint");
    if (sprintId !== undefined && sprintId !== before.sprintId) {
      if (newType === "EPIC" || newType === "SUBTASK") bad("Epic và sub-task không chọn sprint riêng");
      await assertTargetSprint(tx, sprintId);
      data.sprintId = sprintId;
      data.backlogRank = await nextRank(tx);
    }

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
    if (after.assigneeId && after.assigneeId !== before.assigneeId) {
      await notify(tx, { userIds: [after.assigneeId], kind: "ASSIGNED", actorId: actor.id, ticketId: before.id });
    }
    // Người review mới: báo được nhờ review. Người review cũ: báo khi ticket vừa sang In Review.
    if (after.reviewerId && after.reviewerId !== before.reviewerId) {
      await notify(tx, { userIds: [after.reviewerId], kind: "REVIEW_REQUESTED", actorId: actor.id, ticketId: before.id });
    } else if (after.reviewerId && after.status === "IN_REVIEW" && before.status !== "IN_REVIEW") {
      await notify(tx, { userIds: [after.reviewerId], kind: "READY_FOR_REVIEW", actorId: actor.id, ticketId: before.id });
    }
    if (after.sprintId !== before.sprintId && after.type !== "EPIC") {
      const names = { from: before.sprint?.name ?? "Backlog", to: after.sprint?.name ?? "Backlog" };
      await syncSubtaskSprint(tx, before.id, after.sprintId, names, actor.id);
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

// ---------- Danh sách, lọc, tìm kiếm ----------

export type TicketFilter = {
  type?: TicketType[];
  status?: TicketStatus[];
  priority?: Priority[];
  assigneeId?: number | "none";
  reviewerId?: number | "none";
  epicId?: number;
  sprint?: number | "backlog";
  q?: string;
};

function list<T extends string>(v: unknown, values: readonly T[], label: string): T[] | undefined {
  if (v === undefined || v === "") return undefined;
  return String(v)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => enumValue(x, values, label));
}

export function parseTicketFilter(q: Record<string, unknown>): TicketFilter {
  const f: TicketFilter = {
    type: list(q.type, TICKET_TYPES, "Loại ticket") as TicketType[] | undefined,
    status: list(q.status, STATUS_ORDER, "Trạng thái") as TicketStatus[] | undefined,
    priority: list(q.priority, PRIORITY_ORDER, "Độ ưu tiên") as Priority[] | undefined,
  };
  if (q.assigneeId === "none") f.assigneeId = "none";
  else if (q.assigneeId !== undefined && q.assigneeId !== "") f.assigneeId = optId(q.assigneeId, "Người được giao") ?? undefined;
  if (q.reviewerId === "none") f.reviewerId = "none";
  else if (q.reviewerId !== undefined && q.reviewerId !== "") f.reviewerId = optId(q.reviewerId, "Người review") ?? undefined;
  if (q.epicId !== undefined && q.epicId !== "") f.epicId = optId(q.epicId, "Epic") ?? undefined;
  if (q.sprint === "backlog") f.sprint = "backlog";
  else if (q.sprint !== undefined && q.sprint !== "") f.sprint = optId(q.sprint, "Sprint") ?? undefined;
  if (typeof q.q === "string" && q.q.trim()) f.q = q.q.trim();
  return f;
}

export function buildTicketWhere(f: TicketFilter): Prisma.TicketWhereInput {
  const where: Prisma.TicketWhereInput = { deletedAt: null };
  if (f.type) where.type = { in: f.type };
  if (f.status) where.status = { in: f.status };
  if (f.priority) where.priority = { in: f.priority };
  if (f.assigneeId === "none") where.assigneeId = null;
  else if (f.assigneeId !== undefined) where.assigneeId = f.assigneeId;
  if (f.reviewerId === "none") where.reviewerId = null;
  else if (f.reviewerId !== undefined) where.reviewerId = f.reviewerId;
  if (f.epicId !== undefined) where.epicId = f.epicId;
  if (f.sprint === "backlog") where.sprintId = null;
  else if (f.sprint !== undefined) where.sprintId = f.sprint;
  if (f.q) {
    const n = parseTicketKey(f.q);
    if (n !== null) where.number = n;
    // Prisma không escape ký tự đại diện của LIKE với Postgres.
    else where.title = { contains: f.q.replace(/[\\%_]/g, (c) => `\\${c}`), mode: "insensitive" };
  }
  return where;
}

export async function listTickets(f: TicketFilter): Promise<TicketDTO[]> {
  const project = await getProject();
  const rows = await prisma.ticket.findMany({
    where: { ...buildTicketWhere(f), projectId: project.id },
    include: ticketInclude,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
  });
  return rows.map((t) => toTicketDTO(t, project.key));
}

export type EpicDTO = TicketDTO & { progress: Progress };

export async function listEpics(): Promise<EpicDTO[]> {
  const project = await getProject();
  const epics = await prisma.ticket.findMany({
    where: { projectId: project.id, type: "EPIC", deletedAt: null },
    include: ticketInclude,
    orderBy: { number: "asc" },
  });
  const children = await prisma.ticket.findMany({
    where: { epicId: { in: epics.map((e) => e.id) }, deletedAt: null },
    select: { epicId: true, type: true, status: true, storyPoints: true },
  });
  return epics.map((e) => ({
    ...toTicketDTO(e, project.key),
    progress: computeProgress(children.filter((c) => c.epicId === e.id)),
  }));
}

// ---------- Sprint của ticket và kéo thả ----------

/** Sprint đích hợp lệ (tồn tại, chưa Completed); null = backlog. */
export async function assertTargetSprint(tx: Tx, sprintId: number | null) {
  if (sprintId === null) return null;
  const s = await tx.sprint.findUnique({ where: { id: sprintId } });
  if (!s || s.state === "COMPLETED") bad("Sprint không hợp lệ");
  return s;
}

/** Đưa mọi sub-task (chưa xóa) theo sprint của cha, ghi Activity cho từng sub-task. */
export async function syncSubtaskSprint(
  tx: Tx,
  parentId: number,
  sprintId: number | null,
  names: { from: string; to: string },
  actorId: number,
): Promise<void> {
  const subs = await tx.ticket.findMany({ where: { parentId, deletedAt: null } });
  for (const s of subs) {
    if (s.sprintId === sprintId) continue;
    await tx.ticket.update({ where: { id: s.id }, data: { sprintId } });
    await recordActivity(tx, {
      ticketId: s.id,
      actorId,
      kind: "FIELD_CHANGED",
      field: "sprint",
      oldValue: names.from,
      newValue: names.to,
    });
  }
}

export async function moveTicket(key: string, body: Record<string, unknown>, actor: PublicUser): Promise<TicketDTO> {
  const project = await getProject();
  const sprintInput = optId(body.sprintId, "Sprint");
  const priority = optEnum(body.priority, PRIORITY_ORDER, "Độ ưu tiên") as Priority | undefined;
  const beforeId = optId(body.beforeId, "Vị trí");
  const afterId = optId(body.afterId, "Vị trí");

  const id = await prisma.$transaction(async (tx) => {
    const t = await findTicketByKey(tx, key);
    if (t.type === "EPIC" || t.type === "SUBTASK") bad("Không thể kéo epic hoặc sub-task");
    const sprintId = sprintInput === undefined ? t.sprintId : sprintInput;
    const target = await assertTargetSprint(tx, sprintId);
    const lanePriority = priority ?? t.priority;

    // Làn đích (không gồm chính ticket), sắp theo rank.
    const lane = (
      await tx.ticket.findMany({
        where: {
          projectId: project.id,
          deletedAt: null,
          sprintId,
          type: { notIn: ["EPIC", "SUBTASK"] },
          id: { not: t.id },
          ...(sprintId === null ? { priority: lanePriority } : {}),
        },
        select: { id: true, backlogRank: true },
      })
    ).sort((a, b) => compareRank(a.backlogRank, b.backlogRank));

    const invalid = () => bad("Vị trí không hợp lệ");
    const idx = (nid: number | null | undefined) => {
      if (nid == null) return -1;
      const i = lane.findIndex((x) => x.id === nid);
      if (i < 0) invalid();
      return i;
    };
    const bi = idx(beforeId);
    const ai = idx(afterId);
    let before: { backlogRank: string } | null = null;
    let after: { backlogRank: string } | null = null;
    if (beforeId != null && afterId != null) {
      if (bi >= ai) invalid();
      before = lane[bi];
      after = lane[ai];
    } else if (beforeId != null) {
      before = lane[bi];
      after = lane[bi + 1] ?? null;
    } else if (afterId != null) {
      after = lane[ai];
      before = lane[ai - 1] ?? null;
    }
    const backlogRank = before || after ? rankBetween(before?.backlogRank ?? null, after?.backlogRank ?? null) : await nextRank(tx);

    await tx.ticket.update({
      where: { id: t.id },
      data: { backlogRank, sprintId, ...(priority ? { priority } : {}) },
    });
    const updated = await tx.ticket.findUniqueOrThrow({ where: { id: t.id }, include: ticketInclude });
    for (const c of diffTicket(t, updated, project.key)) {
      await recordActivity(tx, { ticketId: t.id, actorId: actor.id, kind: "FIELD_CHANGED", ...c });
    }
    if (t.sprintId !== sprintId) {
      await syncSubtaskSprint(tx, t.id, sprintId, { from: t.sprint?.name ?? "Backlog", to: target?.name ?? "Backlog" }, actor.id);
    }
    return t.id;
  });
  return getTicketDTO(id);
}

/** Ticket được giao cho tôi, chưa Done, không phải epic; theo trạng thái rồi độ ưu tiên. */
export async function listMyTickets(userId: number): Promise<TicketDTO[]> {
  const project = await getProject();
  const rows = await prisma.ticket.findMany({
    where: { projectId: project.id, assigneeId: userId, deletedAt: null, status: { not: "DONE" }, type: { not: "EPIC" } },
    include: ticketInclude,
  });
  return rows
    .map((t) => toTicketDTO(t, project.key))
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
        PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) ||
        a.number - b.number,
    );
}
