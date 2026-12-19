import { api, UserRef } from "./api";
import type { Attachment } from "./attachmentsApi";

export type TicketType = "EPIC" | "STORY" | "TASK" | "BUG" | "SUBTASK";
export type TicketStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";
export type Severity = "CRITICAL" | "MAJOR" | "MINOR" | "TRIVIAL";

export interface Ticket {
  id: number;
  key: string;
  number: number;
  type: TicketType;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  storyPoints: number | null;
  epicId: number | null;
  epicKey: string | null;
  parentId: number | null;
  parentKey: string | null;
  sprintId: number | null;
  sprintName?: string | null;
  backlogRank: string;
  severity: Severity | null;
  stepsToReproduce: string | null;
  environment: string | null;
  startDate: string | null;
  dueDate: string | null;
  tags: string | null;
  reporter: UserRef;
  assignee: UserRef | null;
  reviewer: UserRef | null;
  subtaskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TicketDetail extends Ticket {
  subtasks: Ticket[];
  attachments: Attachment[];
}

export interface Activity {
  id: number;
  kind: "CREATED" | "FIELD_CHANGED" | "COMMENT_ADDED" | "COMMENT_EDITED" | "COMMENT_DELETED" | "DELETED" | "ATTACHMENT_ADDED" | "ATTACHMENT_DELETED";
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  actor: UserRef;
  createdAt: string;
}

export interface Ratio {
  done: number;
  total: number;
  percent: number;
}

export interface Progress {
  tickets: Ratio;
  points: Ratio;
}

export interface Epic extends Ticket {
  progress: Progress;
}

export interface TicketFilter {
  type?: TicketType[];
  status?: TicketStatus[];
  priority?: Priority[];
  assigneeId?: number | "none";
  reviewerId?: number | "none";
  epicId?: number;
  sprint?: number | "backlog";
  q?: string;
}

export type TicketInput = Partial<{
  type: TicketType;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  storyPoints: number | null;
  epicId: number | null;
  parentId: number | null;
  sprintId: number | null;
  assigneeId: number | null;
  reviewerId: number | null;
  severity: Severity | null;
  stepsToReproduce: string | null;
  environment: string | null;
  dueDate: string | null;
}>;

export function filterToQuery(f: TicketFilter): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) continue;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  return p.toString();
}

const ticketChanged = (key?: string) => [
  "Tickets" as const,
  "Epics" as const,
  "Backlog" as const,
  "Sprints" as const,
  "Wbs" as const,
  ...(key ? [{ type: "Ticket" as const, id: key }] : []),
];

export const ticketsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTickets: build.query<Ticket[], TicketFilter>({
      query: (f) => `tickets?${filterToQuery(f)}`,
      providesTags: ["Tickets"],
    }),
    getTicket: build.query<TicketDetail, string>({
      query: (key) => `tickets/${key}`,
      providesTags: (_r, _e, key) => [{ type: "Ticket", id: key }],
    }),
    createTicket: build.mutation<Ticket, TicketInput>({
      query: (body) => ({ url: "tickets", method: "POST", body }),
      invalidatesTags: (r) => ticketChanged(r?.parentKey ?? undefined),
    }),
    updateTicket: build.mutation<Ticket, { key: string; patch: TicketInput }>({
      query: ({ key, patch }) => ({ url: `tickets/${key}`, method: "PATCH", body: patch }),
      invalidatesTags: (r, _e, { key }) => [
        ...ticketChanged(key),
        ...(r?.parentKey ? [{ type: "Ticket" as const, id: r.parentKey }] : []),
      ],
    }),
    deleteTicket: build.mutation<void, string>({
      query: (key) => ({ url: `tickets/${key}`, method: "DELETE" }),
      invalidatesTags: ["Tickets", "Epics", "Backlog", "Sprints", "Ticket", "Wbs"],
    }),
    getActivities: build.query<Activity[], string>({
      query: (key) => `tickets/${key}/activities`,
      providesTags: (_r, _e, key) => [{ type: "Ticket", id: key }],
    }),
    getEpics: build.query<Epic[], void>({
      query: () => "epics",
      providesTags: ["Epics"],
    }),
  }),
});

export const {
  useGetTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useDeleteTicketMutation,
  useGetActivitiesQuery,
  useGetEpicsQuery,
} = ticketsApi;
