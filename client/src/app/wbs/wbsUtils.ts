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

/** Cây phẳng theo thứ tự hiển thị, kèm độ sâu: dùng cho ô chọn "Node cha". */
export function flatten(tree: WbsNode[], depth = 0): { node: WbsNode; depth: number }[] {
  return tree.flatMap((n) => [{ node: n, depth }, ...flatten(n.children, depth + 1)]);
}

/** Nhãn thụt lề cho <option> (select không nhận padding nên dùng khoảng trắng không ngắt). */
export const indentLabel = (n: WbsNode, depth: number) => `${"\u00A0\u00A0\u00A0".repeat(depth)}${n.code} · ${n.name}`;
