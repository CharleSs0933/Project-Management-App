"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useDrag, useDrop } from "react-dnd";
import { ChevronDown, ChevronRight, GripVertical, Pencil, Plus } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import type { WbsNode } from "@/state/wbsApi";
import { contains, findNode } from "./wbsUtils";

export const DND_WBS = "wbs-node";
type DragNode = { id: number };
export type DropPlace = "before" | "after" | "inside";
export type MoveRequest = { id: number; parentId: number | null; position: number };

/** Tính đích của thao tác thả: chèn trước/sau `target` (cùng cha) hoặc thành con cuối. */
export function computeMove(tree: WbsNode[], dragId: number, target: WbsNode, place: DropPlace): MoveRequest {
  if (place === "inside") return { id: dragId, parentId: target.id, position: target.children.length };
  const siblings = (target.parentId === null ? tree : findNode(tree, target.parentId)?.children ?? []).filter(
    (n) => n.id !== dragId,
  );
  const idx = siblings.findIndex((n) => n.id === target.id);
  return { id: dragId, parentId: target.parentId, position: place === "before" ? idx : idx + 1 };
}

type RowProps = {
  node: WbsNode;
  depth: number;
  tree: WbsNode[];
  /** Node vừa tạo: tô nổi để người dùng thấy nó nằm đâu. */
  highlightId: number | null;
  collapsed: Set<number>;
  onToggle: (id: number) => void;
  onOpen: (id: number) => void;
  onAddChild: (parent: WbsNode) => void;
  onMove: (m: MoveRequest) => void;
};

function placeFor(el: HTMLElement | null, y: number | undefined): DropPlace {
  if (!el || y === undefined) return "inside";
  const r = el.getBoundingClientRect();
  const rel = (y - r.top) / r.height;
  return rel < 0.25 ? "before" : rel > 0.75 ? "after" : "inside";
}

/** Lưới cột dùng chung cho tiêu đề và từng dòng; màn hình nhỏ chỉ còn tên + thao tác. */
const WBS_GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(0,1fr)_170px_80px_120px_64px]";

const rowAction =
  "flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity hover:bg-border hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100";

function Row(props: RowProps) {
  const { node, depth, tree, highlightId, collapsed, onToggle, onOpen, onAddChild, onMove } = props;
  const ref = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<DropPlace | null>(null);
  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: DND_WBS,
      item: { id: node.id } as DragNode,
      collect: (m) => ({ isDragging: m.isDragging() }),
    }),
    [node.id],
  );
  const [{ isOver, canDrop }, drop] = useDrop(
    () => ({
      accept: DND_WBS,
      canDrop: (item: DragNode) => {
        const dragged = findNode(tree, item.id);
        return !!dragged && !contains(dragged, node.id);
      },
      hover: (_item, m) => setPlace(placeFor(ref.current, m.getClientOffset()?.y)),
      drop: (item: DragNode, m) => {
        if (m.didDrop()) return;
        onMove(computeMove(tree, item.id, node, placeFor(ref.current, m.getClientOffset()?.y)));
      },
      collect: (m) => ({ isOver: m.isOver({ shallow: true }), canDrop: m.canDrop() }),
    }),
    [node, tree, onMove],
  );

  const isCollapsed = collapsed.has(node.id);
  const active = isOver && canDrop ? place : null;
  const { done, total } = node.progress;
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <li>
      <div
        ref={(el) => {
          ref.current = el;
          drag(drop(el));
        }}
        onClick={() => onOpen(node.id)}
        className={`group ${WBS_GRID} min-h-[44px] cursor-pointer rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent ${
          highlightId === node.id ? "bg-selected" : ""
        } ${isDragging ? "opacity-40" : ""} ${active === "before" ? "border-t-2 border-primary" : ""} ${
          active === "after" ? "border-b-2 border-primary" : ""
        } ${active === "inside" ? "ring-2 ring-primary" : ""}`}
      >
        <div className="flex min-w-0 items-center gap-1.5" style={{ paddingLeft: depth * 20 }}>
          <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground opacity-0 group-hover:opacity-100" aria-hidden />
          <button
            type="button"
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-border hover:text-foreground ${
              node.children.length === 0 ? "invisible" : ""
            }`}
            onClick={stop(() => onToggle(node.id))}
            aria-label={isCollapsed ? `Mở ${node.code}` : `Thu gọn ${node.code}`}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{node.code}</span>
          <Link
            href={`/wbs/${node.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`min-w-0 truncate text-foreground hover:text-primary hover:underline ${depth === 0 ? "font-semibold" : ""}`}
          >
            {node.name}
          </Link>
          {node.children.length > 0 && isCollapsed && (
            <span className="shrink-0 rounded-sm bg-muted px-1.5 text-xs text-muted-foreground">+{node.children.length}</span>
          )}
        </div>

        <div className="hidden min-w-0 items-center gap-2 md:flex">
          {node.owner ? (
            <>
              <UserAvatar user={node.owner} size={22} />
              <span className="truncate text-muted-foreground">{node.owner.displayName}</span>
            </>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
        <span className="hidden text-right tabular-nums text-muted-foreground md:block">
          {node.estimate === null ? "—" : `${node.estimate}h`}
        </span>
        <span className="hidden md:block">
          {total > 0 ? (
            <span
              className={`rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ${
                done === total ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {done}/{total} Done
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Chưa có ticket</span>
          )}
        </span>

        <div className="flex justify-end gap-0.5">
          <button
            type="button"
            title="Thêm node con"
            aria-label={`Thêm node con cho ${node.code}`}
            className={rowAction}
            onClick={stop(() => onAddChild(node))}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button type="button" title="Sửa node" aria-label={`Sửa ${node.code}`} className={rowAction} onClick={stop(() => onOpen(node.id))}>
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      </div>
      {!isCollapsed && node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <Row key={c.id} {...props} node={c} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

type Props = Omit<RowProps, "node" | "depth" | "collapsed" | "onToggle">;

const WbsTree = (props: Props) => {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const onToggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <div>
      <div className={`${WBS_GRID} border-b border-border px-2 pb-2 text-xs font-medium text-muted-foreground`}>
        <span className="pl-12">Hạng mục</span>
        <span className="hidden md:block">Phụ trách</span>
        <span className="hidden text-right md:block">Ước lượng</span>
        <span className="hidden md:block">Tiến độ</span>
        <span className="sr-only">Thao tác</span>
      </div>
      <ul className="mt-1">
        {props.tree.map((n) => (
          <Row key={n.id} {...props} node={n} depth={0} collapsed={collapsed} onToggle={onToggle} />
        ))}
      </ul>
    </div>
  );
};

export default WbsTree;
