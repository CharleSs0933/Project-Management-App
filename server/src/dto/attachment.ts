import type { Attachment, User } from "@prisma/client";
import { toUserRef, UserRef } from "./user";

export type AttachmentDTO = {
  id: number;
  ticketId: number;
  commentId: number | null;
  fileName: string;
  mimeType: string;
  size: number;
  uploader: UserRef;
  createdAt: Date;
};

export const attachmentInclude = { uploader: true } as const;

export function toAttachmentDTO(a: Attachment & { uploader: User }): AttachmentDTO {
  return {
    id: a.id,
    ticketId: a.ticketId,
    commentId: a.commentId,
    fileName: a.fileName,
    mimeType: a.mimeType,
    size: a.size,
    uploader: toUserRef(a.uploader),
    createdAt: a.createdAt,
  };
}
