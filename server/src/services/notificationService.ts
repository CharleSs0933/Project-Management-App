import type { NotificationKind } from "@prisma/client";
import type { Tx } from "../lib/tx";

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
