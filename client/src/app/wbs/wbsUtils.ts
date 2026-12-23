import type { Option } from "@/components/OptionList";
import type { WbsNode } from "@/state/wbsApi";

export function findNode(tree: WbsNode[], id: number): WbsNode | undefined {
  for (const n of tree) {
    if (n.id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return undefined;
}

export const countDescendants = (n: WbsNode): number => n.children.reduce((s, c) => s + 1 + countDescendants(c), 0);

export const contains = (node: WbsNode, id: number): boolean =>
  node.id === id || node.children.some((c) => contains(c, id));

/** Chuỗi node từ gốc tới `id` (gồm cả node đó), dùng cho breadcrumb. */
export function pathTo(tree: WbsNode[], id: number): WbsNode[] {
  for (const n of tree) {
    if (n.id === id) return [n];
    const sub = pathTo(n.children, id);
    if (sub.length) return [n, ...sub];
  }
  return [];
}

/** Lựa chọn cho ô "Node cha", theo thứ tự hiển thị. Bỏ `exclude` cùng con cháu của nó. */
export function parentOptions(tree: WbsNode[], exclude?: number): Option<number | null>[] {
  const walk = (nodes: WbsNode[], depth: number): Option<number | null>[] =>
    nodes
      .filter((n) => n.id !== exclude)
      .flatMap((n) => [{ value: n.id, label: `${n.code} · ${n.name}`, depth }, ...walk(n.children, depth + 1)]);
  return [{ value: null, label: "Node gốc (cấp cao nhất)" }, ...walk(tree, 0)];
}

export type DropPlace = "before" | "after" | "inside";
export type MoveRequest = { id: number; parentId: number | null; position: number };

/**
 * Đích của thao tác thả: chèn trước / sau `target` (cùng cha) hoặc thành con cuối của nó.
 * null khi không chuyển được (thả vào chính nó hay con cháu của nó) hoặc vẫn ở nguyên chỗ cũ.
 */
export function computeMove(tree: WbsNode[], dragged: WbsNode, target: WbsNode, place: DropPlace): MoveRequest | null {
  if (contains(dragged, target.id)) return null;
  const parentId = place === "inside" ? target.id : target.parentId;
  const current = parentId === null ? tree : findNode(tree, parentId)?.children ?? [];
  const siblings = current.filter((n) => n.id !== dragged.id);
  const position =
    place === "inside" ? siblings.length : siblings.findIndex((n) => n.id === target.id) + (place === "after" ? 1 : 0);
  if (current.findIndex((n) => n.id === dragged.id) === position) return null;
  return { id: dragged.id, parentId, position };
}
