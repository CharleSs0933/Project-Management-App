"use client";

import { useRef, useState } from "react";
import { useDrag, useDrop } from "react-dnd";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import type { WbsNode } from "@/state/wbsApi";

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

export function findNode(tree: WbsNode[], id: number): WbsNode | undefined {
  for (const n of tree) {
    if (n.id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return undefined;
}

const contains = (node: WbsNode, id: number): boolean =>
  node.id === id || node.children.some((c) => contains(c, id));

type RowProps = {
  node: WbsNode;
  tree: WbsNode[];
  selectedId: number | null;
  collapsed: Set<number>;
  onToggle: (id: number) => void;
  onSelect: (id: number) => void;
  onAddChild: (parent: WbsNode) => void;
  onMove: (m: MoveRequest) => void;
};

function placeFor(el: HTMLElement | null, y: number | undefined): DropPlace {
  if (!el || y === undefined) return "inside";
  const r = el.getBoundingClientRect();
  const rel = (y - r.top) / r.height;
  return rel < 0.25 ? "before" : rel > 0.75 ? "after" : "inside";
}

function Row(props: RowProps) {
  const { node, tree, selectedId, collapsed, onToggle, onSelect, onAddChild, onMove } = props;
  const ref = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<DropPlace | null>(null);
  const [{ isDragging }, drag] = useDrag(() => ({
    type: DND_WBS,
    item: { id: node.id } as DragNode,
    collect: (m) => ({ isDragging: m.isDragging() }),
  }), [node.id]);
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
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
  }), [node, tree, onMove]);

  const isCollapsed = collapsed.has(node.id);
  const active = isOver && canDrop ? place : null;
  const { done, total } = node.progress;

  return (
    <li>
      <div
        ref={(el) => {
          ref.current = el;
          drag(drop(el));
        }}
        onClick={() => onSelect(node.id)}
        className={`group flex min-h-[36px] cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
          selectedId === node.id ? "bg-primary-soft font-medium text-link" : "hover:bg-subtle"
        } ${isDragging ? "opacity-40" : ""} ${active === "before" ? "border-t-2 border-primary" : ""} ${
          active === "after" ? "border-b-2 border-primary" : ""
        } ${active === "inside" ? "ring-2 ring-primary" : ""}`}
      >
        <button
          type="button"
          className={`flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-line hover:text-ink ${node.children.length === 0 ? "invisible" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node.id);
          }}
          aria-label={isCollapsed ? "Mở" : "Thu gọn"}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        <span className="w-14 shrink-0 font-mono text-xs text-muted tabular-nums">{node.code}</span>
        <span className="min-w-0 flex-1 truncate">{node.name}</span>
        {total > 0 && (
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ${
              done === total ? "bg-success-soft text-success" : "bg-subtle text-ink-2"
            }`}
          >
            {done}/{total} Done
          </span>
        )}
        <button
          type="button"
          title="Thêm node con"
          aria-label={`Thêm node con cho ${node.code}`}
          className="invisible flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-line hover:text-ink focus-visible:visible group-hover:visible"
          onClick={(e) => {
            e.stopPropagation();
            onAddChild(node);
          }}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {!isCollapsed && node.children.length > 0 && (
        <ul className="ml-4 border-l border-line pl-2">
          {node.children.map((c) => (
            <Row key={c.id} {...props} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

type Props = Omit<RowProps, "node" | "collapsed" | "onToggle">;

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
    <ul>
      {props.tree.map((n) => (
        <Row key={n.id} {...props} node={n} collapsed={collapsed} onToggle={onToggle} />
      ))}
    </ul>
  );
};

export default WbsTree;
