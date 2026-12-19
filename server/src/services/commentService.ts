import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { can } from "../lib/permissions";
import { idParam, reqString } from "../lib/validate";
import { parseMentions } from "../domain/mentions";
import { PublicUser, toUserRef, UserRef } from "../dto/user";
import { recordActivity } from "./activityService";
import { notify } from "./notificationService";
import { findTicketByKey } from "./ticketService";
import { attachmentInclude, AttachmentDTO, toAttachmentDTO } from "../dto/attachment";
import { removeStoredFiles } from "../lib/uploads";

export type CommentDTO = {
  id: number;
  body: string;
  author: UserRef;
  createdAt: Date;
  updatedAt: Date;
  editedAt: Date | null;
  attachments: AttachmentDTO[];
};

const commentInclude = {
  author: true,
  attachments: { include: attachmentInclude, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
} satisfies Prisma.CommentInclude;

type CommentRow = Awaited<ReturnType<typeof prisma.comment.findFirstOrThrow<{ include: typeof commentInclude }>>>;

const toDTO = (c: CommentRow): CommentDTO => ({
  id: c.id,
  body: c.body,
  author: toUserRef(c.author),
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
  editedAt: c.editedAt,
  attachments: c.attachments.map(toAttachmentDTO),
});

const parseBody = (v: unknown) => reqString(v, "Nội dung comment", 5000);

export async function listComments(key: string): Promise<CommentDTO[]> {
  const t = await findTicketByKey(prisma, key);
  const rows = await prisma.comment.findMany({
    where: { ticketId: t.id },
    include: commentInclude,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map(toDTO);
}

export async function addComment(key: string, bodyRaw: unknown, actor: PublicUser): Promise<CommentDTO> {
  const body = parseBody(bodyRaw);
  return prisma.$transaction(async (tx) => {
    const t = await findTicketByKey(tx, key);
    const c = await tx.comment.create({ data: { ticketId: t.id, authorId: actor.id, body }, include: commentInclude });
    await recordActivity(tx, { ticketId: t.id, actorId: actor.id, kind: "COMMENT_ADDED" });
    await notify(tx, { userIds: parseMentions(body), kind: "MENTION", actorId: actor.id, ticketId: t.id, commentId: c.id });
    return toDTO(c);
  });
}

async function loadOwnComment(id: number, actor: PublicUser, action: "comment.edit" | "comment.delete") {
  const c = await prisma.comment.findUnique({ where: { id }, include: { ticket: true } });
  if (!c || c.ticket.deletedAt) throw new AppError(404, "Không tìm thấy comment");
  if (!can(actor, action, { authorId: c.authorId })) {
    throw new AppError(403, "Bạn chỉ có thể sửa/xóa comment của mình");
  }
  return c;
}

export async function editComment(idRaw: unknown, bodyRaw: unknown, actor: PublicUser): Promise<CommentDTO> {
  const c = await loadOwnComment(idParam(idRaw), actor, "comment.edit");
  const body = parseBody(bodyRaw);
  return prisma.$transaction(async (tx) => {
    const updated = await tx.comment.update({
      where: { id: c.id },
      data: { body, editedAt: new Date() },
      include: commentInclude,
    });
    await recordActivity(tx, { ticketId: c.ticketId, actorId: actor.id, kind: "COMMENT_EDITED" });
    const before = parseMentions(c.body);
    const added = parseMentions(body).filter((id) => !before.includes(id));
    await notify(tx, { userIds: added, kind: "MENTION", actorId: actor.id, ticketId: c.ticketId, commentId: c.id });
    return toDTO(updated);
  });
}

export async function deleteComment(idRaw: unknown, actor: PublicUser): Promise<void> {
  const c = await loadOwnComment(idParam(idRaw), actor, "comment.delete");
  const files = await prisma.attachment.findMany({ where: { commentId: c.id }, select: { storedName: true } });
  await prisma.$transaction(async (tx) => {
    await tx.comment.delete({ where: { id: c.id } });
    await recordActivity(tx, { ticketId: c.ticketId, actorId: actor.id, kind: "COMMENT_DELETED" });
  });
  await removeStoredFiles(files.map((f) => f.storedName));
}
