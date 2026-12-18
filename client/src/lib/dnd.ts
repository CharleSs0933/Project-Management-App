/**
 * Hàng xóm sau khi thả `draggedId` vào vị trí `dropIndex` của làn (chỉ số tính trên làn hiện tại,
 * có thể vẫn chứa chính ticket đang kéo).
 */
export function computeNeighbors(
  laneIds: number[],
  draggedId: number,
  dropIndex: number,
): { beforeId: number | null; afterId: number | null } {
  const from = laneIds.indexOf(draggedId);
  const idx = from >= 0 && from < dropIndex ? dropIndex - 1 : dropIndex;
  const rest = laneIds.filter((id) => id !== draggedId);
  return { beforeId: rest[idx - 1] ?? null, afterId: rest[idx] ?? null };
}

export const DND_TICKET = "ticket";
export type DragTicket = { id: number; key: string };
