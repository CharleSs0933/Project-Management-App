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

/** Khớp danh sách ở server (server/src/lib/uploads.ts). */
export const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
export const ACCEPTED_EXTENSIONS = [
  ...IMAGE_EXTENSIONS,
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
  ".zip",
  ".rar",
  ".7z",
];
/** Giới hạn mỗi file (MB), khớp MAX_UPLOAD_MB của server. Mặc định 20; trên Vercel là 4. */
export const MAX_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB) || 20;
export const MAX_FILE_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const MSG_BAD_TYPE =
  "Loại file không được hỗ trợ. Chỉ nhận ảnh, PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP, RAR, 7Z";
export const MSG_TOO_LARGE = `File vượt quá ${MAX_UPLOAD_MB}MB`;

export function fileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i).toLowerCase();
}

export const isImageName = (name: string) => IMAGE_EXTENSIONS.includes(fileExtension(name));
export const isImage = (a: Pick<Attachment, "mimeType">) => a.mimeType.startsWith("image/");

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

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
