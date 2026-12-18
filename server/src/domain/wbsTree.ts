export type FlatNode = { id: number; parentId: number | null; position: number };
export type TreeNode<T> = T & { code: string; depth: number; children: TreeNode<T>[] };

const bySlot = (a: FlatNode, b: FlatNode) => a.position - b.position || a.id - b.id;

/** Dựng cây từ danh sách phẳng; mã (1, 1.2, 1.2.1) tính từ vị trí, không lưu. */
export function buildTree<T extends FlatNode>(nodes: T[]): TreeNode<T>[] {
  const kids = new Map<number | null, T[]>();
  for (const n of nodes) {
    const list = kids.get(n.parentId) ?? [];
    list.push(n);
    kids.set(n.parentId, list);
  }
  const build = (parentId: number | null, prefix: string, depth: number): TreeNode<T>[] =>
    (kids.get(parentId) ?? []).sort(bySlot).map((n, i) => {
      const code = prefix ? `${prefix}.${i + 1}` : String(i + 1);
      return { ...n, code, depth, children: build(n.id, code, depth + 1) };
    });
  return build(null, "", 0);
}

export function flatten<T>(tree: TreeNode<T>[]): TreeNode<T>[] {
  return tree.flatMap((n) => [n, ...flatten(n.children)]);
}

export function descendantIds(nodes: FlatNode[], id: number): number[] {
  const out: number[] = [];
  const walk = (pid: number) => {
    for (const n of nodes) {
      if (n.parentId === pid) {
        out.push(n.id);
        walk(n.id);
      }
    }
  };
  walk(id);
  return out;
}
