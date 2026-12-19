import { api, UserRef } from "./api";
import type { Attachment } from "./attachmentsApi";

export interface Comment {
  id: number;
  body: string;
  author: UserRef;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  attachments: Attachment[];
}

export interface Notification {
  id: number;
  kind: "MENTION" | "ASSIGNED" | "REVIEW_REQUESTED" | "READY_FOR_REVIEW";
  actor: UserRef;
  ticket: { key: string; title: string };
  commentId: number | null;
  readAt: string | null;
  createdAt: string;
}

export const commentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getComments: build.query<Comment[], string>({
      query: (key) => `tickets/${key}/comments`,
      providesTags: (_r, _e, key) => [{ type: "Comments", id: key }],
    }),
    addComment: build.mutation<Comment, { key: string; body: string }>({
      query: ({ key, body }) => ({ url: `tickets/${key}/comments`, method: "POST", body: { body } }),
      invalidatesTags: (_r, _e, { key }) => [{ type: "Comments", id: key }, { type: "Ticket", id: key }],
    }),
    editComment: build.mutation<Comment, { id: number; key: string; body: string }>({
      query: ({ id, body }) => ({ url: `comments/${id}`, method: "PATCH", body: { body } }),
      invalidatesTags: (_r, _e, { key }) => [{ type: "Comments", id: key }, { type: "Ticket", id: key }],
    }),
    deleteComment: build.mutation<void, { id: number; key: string }>({
      query: ({ id }) => ({ url: `comments/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { key }) => [{ type: "Comments", id: key }, { type: "Ticket", id: key }],
    }),
    getNotifications: build.query<Notification[], void>({
      query: () => "notifications",
      providesTags: ["Notifications"],
    }),
    getUnreadCount: build.query<{ count: number }, void>({
      query: () => "notifications/unread-count",
      providesTags: ["Notifications"],
    }),
    markNotificationRead: build.mutation<void, number>({
      query: (id) => ({ url: `notifications/${id}/read`, method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: "notifications/read-all", method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetCommentsQuery,
  useAddCommentMutation,
  useEditCommentMutation,
  useDeleteCommentMutation,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = commentsApi;
