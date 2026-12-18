import { api, UserRef } from "./api";
import type { Ticket } from "./ticketsApi";

export interface WbsNode {
  id: number;
  parentId: number | null;
  position: number;
  code: string;
  name: string;
  owner: UserRef | null;
  estimate: number | null;
  progress: { done: number; total: number };
  children: WbsNode[];
}

export interface WbsNodeDetail extends WbsNode {
  description: string | null;
  tickets: Ticket[];
}

export type WbsNodeInput = Partial<{
  parentId: number | null;
  name: string;
  description: string | null;
  ownerId: number | null;
  estimate: number | null;
}>;

export const wbsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getWbsTree: build.query<WbsNode[], void>({
      query: () => "wbs",
      providesTags: ["Wbs"],
    }),
    getWbsNode: build.query<WbsNodeDetail, number>({
      query: (id) => `wbs/${id}`,
      providesTags: ["Wbs"],
    }),
    createWbsNode: build.mutation<WbsNode, WbsNodeInput>({
      query: (body) => ({ url: "wbs", method: "POST", body }),
      invalidatesTags: ["Wbs"],
    }),
    updateWbsNode: build.mutation<WbsNode, { id: number; patch: WbsNodeInput }>({
      query: ({ id, patch }) => ({ url: `wbs/${id}`, method: "PATCH", body: patch }),
      invalidatesTags: ["Wbs"],
    }),
    moveWbsNode: build.mutation<WbsNode[], { id: number; parentId: number | null; position: number }>({
      query: ({ id, ...body }) => ({ url: `wbs/${id}/move`, method: "POST", body }),
      invalidatesTags: ["Wbs"],
    }),
    deleteWbsNode: build.mutation<{ deletedCount: number }, number>({
      query: (id) => ({ url: `wbs/${id}`, method: "DELETE" }),
      invalidatesTags: ["Wbs"],
    }),
    linkTicket: build.mutation<void, { id: number; ticketKey: string }>({
      query: ({ id, ticketKey }) => ({ url: `wbs/${id}/links`, method: "POST", body: { ticketKey } }),
      invalidatesTags: ["Wbs"],
    }),
    unlinkTicket: build.mutation<void, { id: number; ticketKey: string }>({
      query: ({ id, ticketKey }) => ({ url: `wbs/${id}/links/${ticketKey}`, method: "DELETE" }),
      invalidatesTags: ["Wbs"],
    }),
    getTicketWbs: build.query<{ id: number; code: string; name: string }[], string>({
      query: (key) => `tickets/${key}/wbs`,
      providesTags: ["Wbs"],
    }),
  }),
});

export const {
  useGetWbsTreeQuery,
  useGetWbsNodeQuery,
  useCreateWbsNodeMutation,
  useUpdateWbsNodeMutation,
  useMoveWbsNodeMutation,
  useDeleteWbsNodeMutation,
  useLinkTicketMutation,
  useUnlinkTicketMutation,
  useGetTicketWbsQuery,
} = wbsApi;
