import { Prisma, Sprint, SprintState, TicketStatus } from "@prisma/client";
import { computeProgress, Progress } from "../domain/progress";
import { PublicUser, toUserRef, UserRef } from "../dto/user";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { bad, enumValue, idParam, optString, reqString } from "../lib/validate";
import { compareRank } from "../domain/rank";
import { ticketInclude, TicketDTO, toTicketDTO } from "../dto/ticket";
import { SprintDTO, toSprintDTO } from "../dto/sprint";

import { getProject } from "./projectService";
import { recordActivity } from "./activityService";
import { nextRank, parseDate, syncSubtaskSprint } from "./ticketService";
import type { Tx } from "../lib/tx";

const STATES: readonly SprintState[] = ["PLANNED", "ACTIVE", "COMPLETED"];

async function findSprint(db: Tx | typeof prisma, id: number): Promise<Sprint> {
  const s = await db.sprint.findUnique({ where: { id } });
  if (!s) throw new AppError(404, "Không tìm thấy sprint");
  return s;
}

function checkDates(start: Date, end: Date) {
  if (end.getTime() < start.getTime()) bad("Ngày kết thúc phải sau ngày bắt đầu");
}

export async function listSprints(stateParam: unknown): Promise<SprintDTO[]> {
  const project = await getProject();
  const states =
    typeof stateParam === "string" && stateParam
      ? stateParam.split(",").map((s) => enumValue(s.trim(), STATES, "Trạng thái sprint"))
      : undefined;
  const rows = await prisma.sprint.findMany({
    where: { projectId: project.id, ...(states ? { state: { in: states } } : {}) },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
  });
  return rows.map(toSprintDTO);
}

export async function createSprint(body: Record<string, unknown>): Promise<SprintDTO> {
  const project = await getProject();
  const name = reqString(body.name, "Tên sprint", 100);
  const startDate = parseDate(body.startDate, "Ngày bắt đầu");
  const endDate = parseDate(body.endDate, "Ngày kết thúc");
  if (!startDate || !endDate) bad("Cần ngày bắt đầu và ngày kết thúc");
  checkDates(startDate!, endDate!);
  const s = await prisma.sprint.create({
    data: {
      projectId: project.id,
      name,
      goal: optString(body.goal, "Mục tiêu", 1000) ?? null,
      startDate: startDate!,
      endDate: endDate!,
    },
  });
  return toSprintDTO(s);
}

export async function updateSprint(idRaw: unknown, body: Record<string, unknown>): Promise<SprintDTO> {
  const s = await findSprint(prisma, idParam(idRaw));
  if (s.state === "COMPLETED") bad("Sprint đã hoàn thành, không sửa được");
  const data: Prisma.SprintUpdateInput = {};
  if (body.name !== undefined) data.name = reqString(body.name, "Tên sprint", 100);
  const goal = optString(body.goal, "Mục tiêu", 1000);
  if (goal !== undefined) data.goal = goal;
  const start = parseDate(body.startDate, "Ngày bắt đầu");
  const end = parseDate(body.endDate, "Ngày kết thúc");
  if (start === null || end === null) bad("Ngày không được để trống");
  if (start) data.startDate = start;
  if (end) data.endDate = end;
  checkDates(start ?? s.startDate, end ?? s.endDate);
  return toSprintDTO(await prisma.sprint.update({ where: { id: s.id }, data }));
}

/** Chuyển ticket (không phải epic/sub-task) sang đích, kèm sub-task; ghi Activity. */
async function moveSprintTickets(
  tx: Tx,
  ticketIds: number[],
  from: Sprint,
  to: Sprint | null,
  actorId: number,
): Promise<void> {
  const names = { from: from.name, to: to?.name ?? "Backlog" };
  for (const id of ticketIds) {
    await tx.ticket.update({ where: { id }, data: { sprintId: to?.id ?? null, backlogRank: await nextRank(tx) } });
    await recordActivity(tx, { ticketId: id, actorId, kind: "FIELD_CHANGED", field: "sprint", oldValue: names.from, newValue: names.to });
    await syncSubtaskSprint(tx, id, to?.id ?? null, names, actorId);
  }
}

async function parentTicketsIn(tx: Tx, sprintId: number, onlyOpen: boolean) {
  const rows = await tx.ticket.findMany({
    where: {
      sprintId,
      deletedAt: null,
      type: { notIn: ["EPIC", "SUBTASK"] },
      ...(onlyOpen ? { status: { not: "DONE" } } : {}),
    },
    select: { id: true, backlogRank: true },
  });
  return rows.sort((a, b) => compareRank(a.backlogRank, b.backlogRank)).map((r) => r.id);
}

export async function deleteSprint(idRaw: unknown, actor: PublicUser): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const s = await findSprint(tx, idParam(idRaw));
    if (s.state !== "PLANNED") bad("Chỉ xóa được sprint chưa bắt đầu");
    await moveSprintTickets(tx, await parentTicketsIn(tx, s.id, false), s, null, actor.id);
    await tx.sprint.delete({ where: { id: s.id } });
  });
}

export async function startSprint(idRaw: unknown): Promise<SprintDTO> {
  const id = idParam(idRaw);
  try {
    return await prisma.$transaction(async (tx) => {
      const s = await findSprint(tx, id);
      if (s.state !== "PLANNED") bad("Chỉ start được sprint chưa bắt đầu");
      const active = await tx.sprint.count({ where: { projectId: s.projectId, state: "ACTIVE" } });
      if (active > 0) throw new AppError(409, "Đã có sprint đang chạy");
      return toSprintDTO(await tx.sprint.update({ where: { id }, data: { state: "ACTIVE", startedAt: new Date() } }));
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AppError(409, "Đã có sprint đang chạy");
    }
    throw e;
  }
}

export async function completeSprint(
  idRaw: unknown,
  moveTo: unknown,
  actor: PublicUser,
): Promise<{ sprint: SprintDTO; movedCount: number; target: SprintDTO | null }> {
  const id = idParam(idRaw);
  return prisma.$transaction(async (tx) => {
    const s = await findSprint(tx, id);
    if (s.state !== "ACTIVE") bad("Chỉ hoàn thành được sprint đang chạy");

    let target: Sprint | null = null;
    if (moveTo === "new") {
      const length = s.endDate.getTime() - s.startDate.getTime();
      const start = new Date();
      target = await tx.sprint.create({
        data: {
          projectId: s.projectId,
          name: `${s.name} (tiếp)`,
          startDate: start,
          endDate: new Date(start.getTime() + length),
        },
      });
    } else if (moveTo !== "backlog") {
      const targetId = Number(moveTo);
      if (!Number.isInteger(targetId) || targetId <= 0) bad("Đích chuyển ticket không hợp lệ");
      target = await tx.sprint.findUnique({ where: { id: targetId } });
      if (!target || target.id === s.id || target.state !== "PLANNED") bad("Sprint đích phải là sprint chưa bắt đầu");
    }

    const ids = await parentTicketsIn(tx, s.id, true);
    await moveSprintTickets(tx, ids, s, target, actor.id);
    const done = await tx.sprint.update({ where: { id: s.id }, data: { state: "COMPLETED", completedAt: new Date() } });
    return { sprint: toSprintDTO(done), movedCount: ids.length, target: target ? toSprintDTO(target) : null };
  });
}

export async function getActiveSprint(): Promise<(SprintDTO & { tickets: TicketDTO[] }) | null> {
  const project = await getProject();
  const s = await prisma.sprint.findFirst({ where: { projectId: project.id, state: "ACTIVE" } });
  if (!s) return null;
  const rows = await prisma.ticket.findMany({
    where: { sprintId: s.id, deletedAt: null, type: { not: "EPIC" } },
    include: ticketInclude,
  });
  const tickets = rows
    .map((t) => toTicketDTO(t, project.key))
    .sort((a, b) => compareRank(a.backlogRank, b.backlogRank));
  return { ...toSprintDTO(s), tickets };
}

export type SprintProgressDTO = {
  sprint: SprintDTO;
  daysLeft: number;
  progress: Progress;
  byStatus: Record<TicketStatus, number>;
  byAssignee: { user: UserRef | null; done: number; total: number }[];
};

export async function getActiveProgress(): Promise<SprintProgressDTO | null> {
  const project = await getProject();
  const s = await prisma.sprint.findFirst({ where: { projectId: project.id, state: "ACTIVE" } });
  if (!s) return null;
  const tickets = await prisma.ticket.findMany({
    where: { sprintId: s.id, deletedAt: null, type: { in: ["STORY", "TASK", "BUG"] } },
    include: { assignee: true },
  });
  const byStatus: Record<TicketStatus, number> = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  const people = new Map<number | null, { user: UserRef | null; done: number; total: number }>();
  for (const t of tickets) {
    byStatus[t.status]++;
    const k = t.assigneeId;
    const row = people.get(k) ?? { user: t.assignee ? toUserRef(t.assignee) : null, done: 0, total: 0 };
    row.total++;
    if (t.status === "DONE") row.done++;
    people.set(k, row);
  }
  return {
    sprint: toSprintDTO(s),
    daysLeft: Math.max(0, Math.ceil((s.endDate.getTime() - Date.now()) / 86_400_000)),
    progress: computeProgress(tickets),
    byStatus,
    byAssignee: [...people.values()].sort((a, b) => b.total - a.total),
  };
}
