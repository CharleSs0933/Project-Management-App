import { api, UserRef } from "./api";

export interface Attachment {
  id: number;
  ticketId: number;
  commentId: number | null;
  fileName: string;
  mimeType: string;
  size: number;
  uploader: UserRef;
  createdAt: string;
}

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
export const MSG_BAD_TYPE = "Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP";

export const attachmentUrl = (id: number) => `/api/attachments/${id}/file`;

function toFormData(files: File[]): FormData {
  const fd = new FormData();
  for (const f of files) fd.append("files", f, f.name);
  return fd;
}

export const attachmentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    uploadTicketAttachments: build.mutation<Attachment[], { key: string; files: File[] }>({
      query: ({ key, files }) => ({ url: `tickets/${key}/attachments`, method: "POST", body: toFormData(files) }),
      invalidatesTags: (_r, _e, { key }) => [{ type: "Ticket", id: key }],
    }),
    uploadCommentAttachments: build.mutation<Attachment[], { commentId: number; key: string; files: File[] }>({
      query: ({ commentId, files }) => ({ url: `comments/${commentId}/attachments`, method: "POST", body: toFormData(files) }),
      invalidatesTags: (_r, _e, { key }) => [{ type: "Comments", id: key }],
    }),
    deleteAttachment: build.mutation<void, { id: number; key: string }>({
      query: ({ id }) => ({ url: `attachments/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { key }) => [
        { type: "Ticket", id: key },
        { type: "Comments", id: key },
      ],
    }),
  }),
});

export const { useUploadTicketAttachmentsMutation, useUploadCommentAttachmentsMutation, useDeleteAttachmentMutation } =
  attachmentsApi;
