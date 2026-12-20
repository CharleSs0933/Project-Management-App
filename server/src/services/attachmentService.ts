import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { can } from "../lib/permissions";
import { idParam } from "../lib/validate";
import { locateStoredFile, removeStoredFiles, StoredFile, validateFiles, writeFiles } from "../lib/uploads";
import { attachmentInclude, AttachmentDTO, toAttachmentDTO } from "../dto/attachment";
import type { PublicUser } from "../dto/user";
import { recordActivity } from "./activityService";
import { findTicketByKey } from "./ticketService";

export const NOT_FOUND = "Không tìm thấy file";
const NOT_OWNER = "Bạn chỉ có thể sửa/xóa comment của mình";

type Files = Express.Multer.File[] | undefined;

/** Kiểm tra → ghi file → ghi DB trong transaction; DB lỗi thì dọn file đã ghi. */
async function saveAttachments(
  ticketId: number,
  commentId: number | null,
  files: Files,
  actor: PublicUser,
): Promise<AttachmentDTO[]> {
  const valid = validateFiles(files);
  await writeFiles(valid);
  try {
    return await prisma.$transaction(async (tx) => {
      const rows = [];
      for (const f of valid) {
        rows.push(
          await tx.attachment.create({
            data: {
              ticketId,
              commentId,
              uploaderId: actor.id,
              fileName: f.fileName,
              storedName: f.storedName,
              mimeType: f.mimeType,
              size: f.size,
            },
            include: attachmentInclude,
          }),
        );
      }
      if (commentId === null) {
        await recordActivity(tx, {
          ticketId,
          actorId: actor.id,
          kind: "ATTACHMENT_ADDED",
          newValue: valid.map((f) => f.fileName).join(", "),
        });
      }
      return rows.map(toAttachmentDTO);
    });
  } catch (err) {
    await removeStoredFiles(valid.map((f) => f.storedName));
    throw err;
  }
}

export async function addTicketAttachments(key: string, files: Files, actor: PublicUser): Promise<AttachmentDTO[]> {
  const t = await findTicketByKey(prisma, key);
  return saveAttachments(t.id, null, files, actor);
}

export async function addCommentAttachments(idRaw: unknown, files: Files, actor: PublicUser): Promise<AttachmentDTO[]> {
  const c = await prisma.comment.findUnique({ where: { id: idParam(idRaw) }, include: { ticket: true } });
  if (!c || c.ticket.deletedAt) throw new AppError(404, "Không tìm thấy comment");
  if (!can(actor, "comment.edit", { authorId: c.authorId })) throw new AppError(403, NOT_OWNER);
  return saveAttachments(c.ticketId, c.id, files, actor);
}

/** Ảnh của ticket (không thuộc comment), cũ → mới. */
export async function listTicketAttachments(ticketId: number): Promise<AttachmentDTO[]> {
  const rows = await prisma.attachment.findMany({
    where: { ticketId, commentId: null },
    include: attachmentInclude,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map(toAttachmentDTO);
}

async function loadAttachment(idRaw: unknown) {
  const n = Number(idRaw);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(404, NOT_FOUND);
  const a = await prisma.attachment.findUnique({ where: { id: n }, include: { ticket: true, comment: true } });
  if (!a || a.ticket.deletedAt) throw new AppError(404, NOT_FOUND);
  return a;
}

export async function getAttachmentFile(
  idRaw: unknown,
): Promise<{ file: StoredFile; mimeType: string; fileName: string }> {
  const a = await loadAttachment(idRaw);
  const file = await locateStoredFile(a.storedName);
  if (!file) throw new AppError(404, NOT_FOUND);
  return { file, mimeType: a.mimeType, fileName: a.fileName };
}

export async function deleteAttachment(idRaw: unknown, actor: PublicUser): Promise<void> {
  const a = await loadAttachment(idRaw);
  if (a.comment && !can(actor, "comment.edit", { authorId: a.comment.authorId })) {
    throw new AppError(403, NOT_OWNER);
  }
  await prisma.$transaction(async (tx) => {
    await tx.attachment.delete({ where: { id: a.id } });
    if (!a.comment) {
      await recordActivity(tx, { ticketId: a.ticketId, actorId: actor.id, kind: "ATTACHMENT_DELETED", oldValue: a.fileName });
    }
  });
  await removeStoredFiles([a.storedName]);
}
