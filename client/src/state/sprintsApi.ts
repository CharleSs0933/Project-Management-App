import { api, UserRef } from "./api";
import type { Priority, Progress, Ticket, TicketStatus } from "./ticketsApi";

export type SprintState = "PLANNED" | "ACTIVE" | "COMPLETED";

export interface Sprint {
  id: number;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
  state: SprintState;
  startedAt: string | null;
  completedAt: string | null;
}

export interface SprintWithTickets extends Sprint {
  tickets: Ticket[];
}

export interface Backlog {
  sprints: SprintWithTickets[];
  backlog: Ticket[];
}

export interface SprintProgress {
  sprint: Sprint;
  daysLeft: number;
  progress: Progress;
  byStatus: Record<TicketStatus, number>;
  byAssignee: { user: UserRef | null; done: number; total: number }[];
}

export type MoveArgs = {
  key: string;
  sprintId: number | null;
  priority?: Priority;
  beforeId?: number | null;
  afterId?: number | null;
};

export type SprintInput = { name: string; goal?: string | null; startDate: string; endDate: string };

const sprintTags = ["Backlog", "Sprints", "Tickets", "Ticket", "Epics", "Wbs"] as const;

/** Đặt ticket vào làn/vị trí mới trong cache backlog (cập nhật lạc quan). */
function applyMove(draft: Backlog, args: MoveArgs) {
  let moved: Ticket | undefined;
  const take = (list: Ticket[]) => {
    const i = list.findIndex((t) => t.key === args.key);
    if (i >= 0) moved = list.splice(i, 1)[0];
  };
  take(draft.backlog);
  draft.sprints.forEach((s) => take(s.tickets));
  if (!moved) return;
  const t: Ticket = { ...moved, sprintId: args.sprintId, priority: args.priority ?? moved.priority };
  const lane =
    args.sprintId === null ? draft.backlog : draft.sprints.find((s) => s.id === args.sprintId)?.tickets;
  if (!lane) return;
  let idx = -1;
  if (args.afterId != null) idx = lane.findIndex((x) => x.id === args.afterId);
  else if (args.beforeId != null) {
    const b = lane.findIndex((x) => x.id === args.beforeId);
    idx = b >= 0 ? b + 1 : -1;
  } else if (args.sprintId === null) {
    // cuối nhóm priority
    const last = lane.map((x) => x.priority).lastIndexOf(t.priority);
    idx = last >= 0 ? last + 1 : -1;
  }
  if (idx < 0) lane.push(t);
  else lane.splice(idx, 0, t);
}

export const sprintsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBacklog: build.query<Backlog, void>({
      query: () => "backlog",
      providesTags: ["Backlog"],
    }),
    moveTicket: build.mutation<Ticket, MoveArgs>({
      query: ({ key, ...body }) => ({ url: `tickets/${key}/move`, method: "POST", body }),
      async onQueryStarted(args, { dispatch, queryFulfilled }) {
        const patch = dispatch(sprintsApi.util.updateQueryData("getBacklog", undefined, (d) => applyMove(d, args)));
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: [...sprintTags],
    }),
    getSprints: build.query<Sprint[], SprintState[] | void>({
      query: (states) => (states && states.length ? `sprints?state=${states.join(",")}` : "sprints"),
      providesTags: ["Sprints"],
    }),
    getActiveSprint: build.query<SprintWithTickets | null, void>({
      query: () => "sprints/active",
      providesTags: ["Sprints", "Tickets"],
    }),
    getSprintProgress: build.query<SprintProgress | null, void>({
      query: () => "sprints/active/progress",
      providesTags: ["Sprints", "Tickets"],
    }),
    getMyTickets: build.query<Ticket[], void>({
      query: () => "me/tickets",
      providesTags: ["Tickets"],
    }),
    createSprint: build.mutation<Sprint, SprintInput>({
      query: (body) => ({ url: "sprints", method: "POST", body }),
      invalidatesTags: [...sprintTags],
    }),
    updateSprint: build.mutation<Sprint, Partial<SprintInput> & { id: number }>({
      query: ({ id, ...body }) => ({ url: `sprints/${id}`, method: "PATCH", body }),
      invalidatesTags: [...sprintTags],
    }),
    deleteSprint: build.mutation<void, number>({
      query: (id) => ({ url: `sprints/${id}`, method: "DELETE" }),
      invalidatesTags: [...sprintTags],
    }),
    startSprint: build.mutation<Sprint, number>({
      query: (id) => ({ url: `sprints/${id}/start`, method: "POST" }),
      invalidatesTags: [...sprintTags],
    }),
    completeSprint: build.mutation<
      { sprint: Sprint; movedCount: number; target: Sprint | null },
      { id: number; moveTo: "backlog" | "new" | number }
    >({
      query: ({ id, moveTo }) => ({ url: `sprints/${id}/complete`, method: "POST", body: { moveTo } }),
      invalidatesTags: [...sprintTags],
    }),
  }),
});

export const {
  useGetBacklogQuery,
  useMoveTicketMutation,
  useGetSprintsQuery,
  useGetActiveSprintQuery,
  useGetSprintProgressQuery,
  useGetMyTicketsQuery,
  useCreateSprintMutation,
  useUpdateSprintMutation,
  useDeleteSprintMutation,
  useStartSprintMutation,
  useCompleteSprintMutation,
} = sprintsApi;
