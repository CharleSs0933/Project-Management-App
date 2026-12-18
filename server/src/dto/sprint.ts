import type { Sprint } from "@prisma/client";

export type SprintDTO = {
  id: number;
  name: string;
  goal: string | null;
  startDate: Date;
  endDate: Date;
  state: Sprint["state"];
  startedAt: Date | null;
  completedAt: Date | null;
};

export function toSprintDTO(s: Sprint): SprintDTO {
  return {
    id: s.id,
    name: s.name,
    goal: s.goal,
    startDate: s.startDate,
    endDate: s.endDate,
    state: s.state,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
  };
}
