"use client";

import { useRef, useState } from "react";
import { useDrag, useDrop } from "react-dnd";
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
        className={`group flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm dark:text-gray-200 ${
          selectedId === node.id ? "bg-blue-100 dark:bg-dark-tertiary" : "hover:bg-gray-100 dark:hover:bg-dark-tertiary"
        } ${isDragging ? "opacity-40" : ""} ${active === "before" ? "border-t-2 border-blue-primary" : ""} ${
          active === "after" ? "border-b-2 border-blue-primary" : ""
        } ${active === "inside" ? "ring-2 ring-blue-primary" : ""}`}
      >
        <button
          type="button"
          className={`w-4 text-gray-500 ${node.children.length === 0 ? "invisible" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node.id);
          }}
          aria-label={isCollapsed ? "Mở" : "Thu gọn"}
        >
          {isCollapsed ? "▸" : "▾"}
        </button>
        <span className="w-14 shrink-0 font-mono text-xs text-gray-500">{node.code}</span>
        <span className="flex-1 truncate">{node.name}</span>
        {total > 0 && (
          <span
            className={`rounded-full px-2 text-xs ${
              done === total ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"
            }`}
          >
            {done}/{total} Done
          </span>
        )}
        <button
          type="button"
          title="Thêm node con"
          className="invisible rounded px-1.5 text-gray-500 hover:bg-gray-200 group-hover:visible dark:hover:bg-dark-secondary"
          onClick={(e) => {
            e.stopPropagation();
            onAddChild(node);
          }}
        >
          +
        </button>
      </div>
      {!isCollapsed && node.children.length > 0 && (
        <ul className="ml-5 border-l border-gray-200 pl-1 dark:border-dark-tertiary">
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
