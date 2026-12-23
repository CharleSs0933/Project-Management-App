import type { ClientRect, CollisionDetection, KeyboardCoordinateGetter } from "@dnd-kit/core";
import type { Priority, Ticket } from "@/state/ticketsApi";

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

/** Khe chèn: nằm ở mép trên của một dòng, hoặc ở cuối làn. */
export type Gap = { lane: Ticket[]; laneName: string; sprintId: number | null; priority?: Priority; index: number };

/** Thả vào khe này thì ticket vẫn ở nguyên chỗ cũ. */
export function isSamePlace(gap: Gap, draggedId: number): boolean {
  const from = gap.lane.findIndex((t) => t.id === draggedId);
  return from >= 0 && (from === gap.index || from === gap.index - 1);
}

/** Con trỏ cách khe xa hơn mức này thì coi như thả ra ngoài. */
const MAX_DISTANCE = 48;

/** Chọn khe có mép trên gần con trỏ nhất (bàn phím: gần mép trên của dòng đang nhấc nhất). */
export const nearestGap: CollisionDetection = ({ droppableContainers, droppableRects, pointerCoordinates, collisionRect }) => {
  const y = pointerCoordinates?.y ?? collisionRect.top;
  let best: { id: string | number; value: number } | null = null;
  for (const { id } of droppableContainers) {
    const rect = droppableRects.get(id);
    if (!rect) continue;
    if (pointerCoordinates && (pointerCoordinates.x < rect.left || pointerCoordinates.x > rect.right)) continue;
    const value = Math.abs(rect.top - y);
    if (value <= MAX_DISTANCE && (!best || value < best.value)) best = { id, value };
  }
  return best ? [{ id: best.id, data: { value: best.value } }] : [];
};

/** Mũi tên lên / xuống: nhảy tới khe kế tiếp làm ticket đổi chỗ thật. */
export const nextGap: KeyboardCoordinateGetter = (event, { currentCoordinates, active, context }) => {
  const step = event.code === "ArrowDown" ? 1 : event.code === "ArrowUp" ? -1 : 0;
  if (!step) return;
  event.preventDefault();
  const stops: ClientRect[] = [];
  context.droppableContainers.forEach((c) => {
    const rect = context.droppableRects.get(c.id);
    if (rect && !isSamePlace(c.data.current as Gap, active as number)) stops.push(rect);
  });
  stops.sort((a, b) => a.top - b.top);
  const next =
    step > 0 ? stops.find((r) => r.top > currentCoordinates.y + 1) : stops.reverse().find((r) => r.top < currentCoordinates.y - 1);
  return next && { ...currentCoordinates, y: next.top };
};
