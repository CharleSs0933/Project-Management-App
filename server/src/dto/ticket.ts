import { Prisma } from "@prisma/client";
import { formatTicketKey } from "../domain/ticketKey";
import { toUserRef, UserRef } from "./user";

export const ticketInclude = {
  reporter: true,
  assignee: true,
  reviewer: true,
  epic: { select: { number: true } },
  parent: { select: { number: true } },
  sprint: { select: { name: true } },
  _count: { select: { subtasks: { where: { deletedAt: null } } } },
} satisfies Prisma.TicketInclude;

export type TicketWithRefs = Prisma.TicketGetPayload<{ include: typeof ticketInclude }>;

export type TicketDTO = {
  id: number;
  key: string;
  number: number;
  type: TicketWithRefs["type"];
  title: string;
  description: string | null;
  status: TicketWithRefs["status"];
  priority: TicketWithRefs["priority"];
  storyPoints: number | null;
  epicId: number | null;
  epicKey: string | null;
  parentId: number | null;
  parentKey: string | null;
  sprintId: number | null;
  sprintName: string | null;
  backlogRank: string;
  severity: TicketWithRefs["severity"];
  stepsToReproduce: string | null;
  environment: string | null;
  startDate: Date | null;
  dueDate: Date | null;
  tags: string | null;
  reporter: UserRef;
  assignee: UserRef | null;
  reviewer: UserRef | null;
  subtaskCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export function toTicketDTO(t: TicketWithRefs, projectKey: string): TicketDTO {
  return {
    id: t.id,
    key: formatTicketKey(projectKey, t.number),
    number: t.number,
    type: t.type,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    storyPoints: t.storyPoints,
    epicId: t.epicId,
    epicKey: t.epic ? formatTicketKey(projectKey, t.epic.number) : null,
    parentId: t.parentId,
    parentKey: t.parent ? formatTicketKey(projectKey, t.parent.number) : null,
    sprintId: t.sprintId,
    sprintName: t.sprint?.name ?? null,
    backlogRank: t.backlogRank,
    severity: t.severity,
    stepsToReproduce: t.stepsToReproduce,
    environment: t.environment,
    startDate: t.startDate,
    dueDate: t.dueDate,
    tags: t.tags,
    reporter: toUserRef(t.reporter),
    assignee: t.assignee ? toUserRef(t.assignee) : null,
    reviewer: t.reviewer ? toUserRef(t.reviewer) : null,
    subtaskCount: t._count.subtasks,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}
