import type { NotificationKind } from "@prisma/client";
import type { Tx } from "../lib/tx";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { idParam } from "../lib/validate";
import { formatTicketKey } from "../domain/ticketKey";
import { toUserRef, UserRef } from "../dto/user";
import { getProject } from "./projectService";

/**
 * Điểm duy nhất tạo thông báo: bỏ chính người thao tác, id không tồn tại hoặc user bị vô hiệu.
 * Trả số thông báo đã tạo.
 */
export async function notify(
  tx: Tx,
  n: { userIds: number[]; kind: NotificationKind; actorId: number; ticketId: number; commentId?: number },
): Promise<number> {
  const ids = [...new Set(n.userIds)].filter((id) => id !== n.actorId);
  if (ids.length === 0) return 0;
  const users = await tx.user.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true } });
  if (users.length === 0) return 0;
  await tx.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      actorId: n.actorId,
      kind: n.kind,
      ticketId: n.ticketId,
      commentId: n.commentId ?? null,
    })),
  });
  return users.length;
}


export type NotificationDTO = {
  id: number;
  kind: NotificationKind;
  actor: UserRef;
  ticket: { key: string; title: string };
  commentId: number | null;
  readAt: Date | null;
  createdAt: Date;
};

const visible = (userId: number) => ({ userId, ticket: { deletedAt: null } });

export async function listNotifications(userId: number): Promise<NotificationDTO[]> {
  const project = await getProject();
  const rows = await prisma.notification.findMany({
    where: visible(userId),
    include: { actor: true, ticket: { select: { number: true, title: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 20,
  });
  return rows.map((n) => ({
    id: n.id,
    kind: n.kind,
    actor: toUserRef(n.actor),
    ticket: { key: formatTicketKey(project.key, n.ticket.number), title: n.ticket.title },
    commentId: n.commentId,
    readAt: n.readAt,
    createdAt: n.createdAt,
  }));
}

export async function unreadCount(userId: number): Promise<number> {
  return prisma.notification.count({ where: { ...visible(userId), readAt: null } });
}

export async function markRead(idRaw: unknown, userId: number): Promise<void> {
  const id = idParam(idRaw);
  const n = await prisma.notification.findUnique({ where: { id } });
  if (!n || n.userId !== userId) throw new AppError(404, "Không tìm thấy thông báo");
  if (!n.readAt) await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}

export async function markAllRead(userId: number): Promise<void> {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
