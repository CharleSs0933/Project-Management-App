import fs from "fs";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { can } from "../lib/permissions";
import { idParam } from "../lib/validate";
import { removeStoredFiles, storedPath, validateImages, writeImages } from "../lib/uploads";
import { attachmentInclude, AttachmentDTO, toAttachmentDTO } from "../dto/attachment";
import type { PublicUser } from "../dto/user";
import { recordActivity } from "./activityService";
import { findTicketByKey } from "./ticketService";

const NOT_FOUND = "Không tìm thấy ảnh";
const NOT_OWNER = "Bạn chỉ có thể sửa/xóa comment của mình";

type Files = Express.Multer.File[] | undefined;

/** Kiểm tra → ghi file → ghi DB trong transaction; DB lỗi thì dọn file đã ghi. */
async function saveAttachments(
  ticketId: number,
  commentId: number | null,
  files: Files,
  actor: PublicUser,
): Promise<AttachmentDTO[]> {
  const imgs = validateImages(files);
  await writeImages(imgs);
  try {
    return await prisma.$transaction(async (tx) => {
      const rows = [];
      for (const img of imgs) {
        rows.push(
          await tx.attachment.create({
            data: {
              ticketId,
              commentId,
              uploaderId: actor.id,
              fileName: img.fileName,
              storedName: img.storedName,
              mimeType: img.mimeType,
              size: img.size,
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
          newValue: imgs.map((i) => i.fileName).join(", "),
        });
      }
      return rows.map(toAttachmentDTO);
    });
  } catch (err) {
    await removeStoredFiles(imgs.map((i) => i.storedName));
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

export async function getAttachmentFile(idRaw: unknown): Promise<{ path: string; mimeType: string; fileName: string }> {
  const a = await loadAttachment(idRaw);
  const p = storedPath(a.storedName);
  if (!fs.existsSync(p)) throw new AppError(404, NOT_FOUND);
  return { path: p, mimeType: a.mimeType, fileName: a.fileName };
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
