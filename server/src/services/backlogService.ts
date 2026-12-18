import { prisma } from "../lib/prisma";
import { compareRank } from "../domain/rank";
import { PRIORITY_ORDER } from "../domain/labels";
import { ticketInclude, TicketDTO, toTicketDTO } from "../dto/ticket";
import { SprintDTO, toSprintDTO } from "../dto/sprint";
import { getProject } from "./projectService";

export type BacklogDTO = {
  sprints: (SprintDTO & { tickets: TicketDTO[] })[];
  backlog: TicketDTO[];
};

const byRank = (a: TicketDTO, b: TicketDTO) => compareRank(a.backlogRank, b.backlogRank);

export async function getBacklog(): Promise<BacklogDTO> {
  const project = await getProject();
  const sprints = await prisma.sprint.findMany({
    where: { projectId: project.id, state: { in: ["PLANNED", "ACTIVE"] } },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
  });
  sprints.sort((a, b) => Number(b.state === "ACTIVE") - Number(a.state === "ACTIVE"));
  const rows = await prisma.ticket.findMany({
    where: {
      projectId: project.id,
      deletedAt: null,
      type: { notIn: ["EPIC", "SUBTASK"] },
      OR: [{ sprintId: { in: sprints.map((s) => s.id) } }, { sprintId: null, status: { not: "DONE" } }],
    },
    include: ticketInclude,
  });
  const tickets = rows.map((t) => toTicketDTO(t, project.key));
  return {
    sprints: sprints.map((s) => ({
      ...toSprintDTO(s),
      tickets: tickets.filter((t) => t.sprintId === s.id).sort(byRank),
    })),
    backlog: tickets
      .filter((t) => t.sprintId === null)
      .sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) || byRank(a, b)),
  };
}
