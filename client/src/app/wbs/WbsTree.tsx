"use client";

import Link from "next/link";
import { useState } from "react";
import {
  type Announcements,
  type ClientRect,
  type CollisionDetection,
  DndContext,
  DragOverlay,
  type KeyboardCoordinateGetter,
  pointerWithin,
  useDndContext,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { ChevronDown, ChevronRight, GripVertical, Pencil, Plus } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { dragItemId, useDndSensors, useFocusMoved } from "@/hooks/use-dnd-sensors";
import { nearestGap } from "@/lib/dnd";
import { cn } from "@/lib/utils";
import type { WbsNode } from "@/state/wbsApi";
import { computeMove, DropPlace, MoveRequest } from "./wbsUtils";

type Dragged = { node: WbsNode; tree: WbsNode[] };
type Zone = { target: WbsNode; place: DropPlace };
type DndItem = { data: { current?: Record<string, unknown> } };
const draggedOf = (active: DndItem) => active.data.current as Dragged;
const zoneOf = (over: DndItem) => over.data.current as Zone;
const moveOf = (active: DndItem, over: DndItem) => {
  const { node, tree } = draggedOf(active);
  const { target, place } = zoneOf(over);
  return computeMove(tree, node, target, place);
};

/** Chuột / chạm: vùng nằm dưới con trỏ. Bàn phím: vùng có mép trên gần nhất. */
const collision: CollisionDetection = (args) => (args.pointerCoordinates ? pointerWithin(args) : nearestGap(args));

/** Mũi tên lên / xuống: nhảy tới chỗ kế tiếp làm node đổi vị trí thật. */
const nextZone: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const step = event.code === "ArrowDown" ? 1 : event.code === "ArrowUp" ? -1 : 0;
  const { active, droppableContainers, droppableRects } = context;
  if (!step || !active) return;
  event.preventDefault();
  const zones: { place: DropPlace; spot: string; rect: ClientRect }[] = [];
  droppableContainers.forEach((c) => {
    const rect = droppableRects.get(c.id);
    const move = moveOf(active, c);
    if (rect && move) zones.push({ place: zoneOf(c).place, spot: `${move.parentId}:${move.position}`, rect });
  });
  // "Sau A" và "trước B" là cùng một chỗ khi A, B liền nhau: chỉ dừng một lần.
  const before = new Set(zones.filter((z) => z.place === "before").map((z) => z.spot));
  const stops = zones.filter((z) => z.place !== "after" || !before.has(z.spot)).map((z) => z.rect);
  stops.sort((a, b) => a.top - b.top);
  const next =
    step > 0 ? stops.find((r) => r.top > currentCoordinates.y + 1) : stops.reverse().find((r) => r.top < currentCoordinates.y - 1);
  return next && { ...currentCoordinates, y: next.top };
};

const PLACE_TEXT: Record<DropPlace, string> = { before: "trước", after: "sau", inside: "thành node con của" };
const nameOf = (n: WbsNode) => `${n.code} ${n.name}`;
const whereText = (over: DndItem) => `${PLACE_TEXT[zoneOf(over).place]} ${nameOf(zoneOf(over).target)}`;
const announcements: Announcements = {
  onDragStart: ({ active }) => `Đã nhấc ${nameOf(draggedOf(active).node)}.`,
  onDragOver: ({ active, over }) => (over && moveOf(active, over) ? `Sẽ đặt ${whereText(over)}.` : "Vẫn ở chỗ cũ."),
  onDragEnd: ({ active, over }) =>
    over && moveOf(active, over)
      ? `Đã đặt ${nameOf(draggedOf(active).node)} ${whereText(over)}.`
      : `${nameOf(draggedOf(active).node)} trở về chỗ cũ.`,
  onDragCancel: ({ active }) => `Đã hủy. ${nameOf(draggedOf(active).node)} trở về chỗ cũ.`,
};
const screenReaderInstructions = {
  draggable: "Bấm phím cách để nhấc node, mũi tên lên hoặc xuống để đổi vị trí, phím cách để thả, Esc để hủy.",
};

const ZONE_CLASS: Record<DropPlace, string> = {
  before: "top-0 h-1/4",
  inside: "top-1/4 h-1/2",
  after: "top-3/4 h-1/4",
};

/** Một phần tư trên của dòng: chèn trước. Một phần tư dưới: chèn sau. Phần giữa: thành node con. */
function DropZone({ target, place, indent }: Zone & { indent: number }) {
  const { active } = useDndContext();
  const { setNodeRef, isOver, over } = useDroppable({ id: `${place}-${target.id}`, data: { target, place } });
  const show = isOver && active && over && moveOf(active, over);
  return (
    <>
      <span ref={setNodeRef} className={cn("pointer-events-none absolute inset-x-0", ZONE_CLASS[place])} aria-hidden />
      {show &&
        (place === "inside" ? (
          <span className="pointer-events-none absolute inset-0 rounded-md ring-2 ring-primary ring-inset" aria-hidden />
        ) : (
          <span
            className={cn("pointer-events-none absolute right-0 z-10 h-0.5 bg-primary", place === "before" ? "-top-px" : "-bottom-px")}
            style={{ left: indent }}
            aria-hidden
          />
        ))}
    </>
  );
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
};

/** Lưới cột dùng chung cho tiêu đề và từng dòng; khung hẹp (kể cả do sidebar mở) chỉ còn tên + thao tác. */
const WBS_GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-2 @2xl:grid-cols-[minmax(0,1fr)_170px_80px_120px_64px]";

/** Thao tác hiện khi rê chuột hoặc focus vào dòng; màn cảm ứng không rê được nên luôn hiện. */
const revealClass =
  "text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100";

function Row(props: RowProps) {
  const { node, depth, tree, highlightId, collapsed, onToggle, onOpen, onAddChild } = props;
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: node.id,
    data: { node, tree },
    attributes: { roleDescription: "node kéo được" },
  });
  const isCollapsed = collapsed.has(node.id);
  const { done, total } = node.progress;
  const indent = 8 + depth * 20;
  const stop = (fn?: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn?.();
  };

  return (
    <li className={cn(isDragging && "opacity-40")}>
      {/* Chuột kéo được ở cả dòng; bàn phím nhấc bằng nút tay nắm. */}
      <div
        ref={setNodeRef}
        {...listeners}
        onClick={() => onOpen(node.id)}
        className={cn(
          "group relative min-h-10 cursor-pointer rounded-md py-1 text-sm transition-colors select-none hover:bg-accent",
          WBS_GRID,
          highlightId === node.id && "bg-selected",
        )}
      >
        {(["before", "inside", "after"] as const).map((place) => (
          <DropZone key={place} target={node} place={place} indent={indent} />
        ))}
        <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: depth * 20 }}>
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            id={dragItemId(node.id)}
            aria-label={`Di chuyển ${nameOf(node)}`}
            onClick={stop()}
            className={cn("flex size-6 shrink-0 cursor-grab items-center justify-center rounded-sm", revealClass)}
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
          <Button
            variant="ghost"
            size="icon-xs"
            className={cn("text-muted-foreground aria-expanded:bg-transparent aria-expanded:hover:bg-muted", node.children.length === 0 && "invisible")}
            onClick={stop(() => onToggle(node.id))}
            aria-label={isCollapsed ? `Mở ${node.code}` : `Thu gọn ${node.code}`}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronRight aria-hidden /> : <ChevronDown aria-hidden />}
          </Button>
          <span className="mr-1 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{node.code}</span>
          <Link
            href={`/wbs/${node.id}`}
            draggable={false}
            onClick={stop()}
            className={cn("min-w-0 truncate hover:underline", depth === 0 && "font-semibold")}
          >
            {node.name}
          </Link>
          {node.children.length > 0 && isCollapsed && (
            <Badge variant="neutral" className="ml-1 shrink-0">
              +{node.children.length}
            </Badge>
          )}
        </div>

        <div className="hidden min-w-0 items-center gap-2 @2xl:flex">
          {node.owner ? (
            <>
              <UserAvatar user={node.owner} size={24} />
              <span className="truncate">{node.owner.displayName}</span>
            </>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
        <span className="hidden text-right tabular-nums @2xl:block">
          {node.estimate === null ? <span className="text-muted-foreground">—</span> : `${node.estimate}h`}
        </span>
        <span className="hidden @2xl:block">
          {total > 0 ? (
            <Badge variant={done === total ? "success" : "neutral"} className="tabular-nums">
              {done}/{total} Done
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">Chưa có ticket</span>
          )}
        </span>

        <div className="flex justify-end gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            title="Thêm node con"
            aria-label={`Thêm node con cho ${node.code}`}
            className={revealClass}
            onClick={stop(() => onAddChild(node))}
          >
            <Plus aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Sửa node"
            aria-label={`Sửa ${node.code}`}
            className={revealClass}
            onClick={stop(() => onOpen(node.id))}
          >
            <Pencil aria-hidden />
          </Button>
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

type Props = Pick<RowProps, "tree" | "highlightId" | "onOpen" | "onAddChild"> & { onMove: (m: MoveRequest) => void };

const WbsTree = ({ onMove, ...props }: Props) => {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [dragging, setDragging] = useState<WbsNode | null>(null);
  const sensors = useDndSensors(nextZone);
  const focusMoved = useFocusMoved(props.tree);
  const onToggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <DndContext
      id="wbs"
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{ announcements, screenReaderInstructions }}
      onDragStart={({ active }) => setDragging(draggedOf(active).node)}
      onDragCancel={() => setDragging(null)}
      onDragEnd={({ active, over, activatorEvent }) => {
        setDragging(null);
        const move = over && moveOf(active, over);
        if (!move) return;
        if (activatorEvent instanceof KeyboardEvent) focusMoved(move.id);
        onMove(move);
      }}
    >
      <div className="@container rounded-lg border border-border">
        <div className={cn(WBS_GRID, "h-10 rounded-t-lg border-b border-border bg-muted text-xs font-medium text-muted-foreground")}>
          <span className="pl-14">Hạng mục</span>
          <span className="hidden @2xl:block">Phụ trách</span>
          <span className="hidden text-right @2xl:block">Ước lượng</span>
          <span className="hidden @2xl:block">Tiến độ</span>
          <span className="sr-only">Thao tác</span>
        </div>
        <ul className="relative py-1">
          {props.tree.map((n) => (
            <Row key={n.id} {...props} node={n} depth={0} collapsed={collapsed} onToggle={onToggle} />
          ))}
        </ul>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragging && (
          // Thẻ gọn thay vì cả dòng, để không che vạch chèn.
          <div className="flex h-10 w-fit max-w-80 cursor-grabbing items-center gap-2 rounded-md bg-card px-2 text-sm shadow-overlay">
            <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{dragging.code}</span>
            <span className="truncate">{dragging.name}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};

export default WbsTree;
