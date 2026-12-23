"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  DragOverlay,
  KeyboardCode,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { toast } from "sonner";
import Link from "next/link";
import Header from "@/components/Header";
import { Empty, LoadError } from "@/components/PageState";
import UserAvatar from "@/components/UserAvatar";
import WorkItemCard from "@/components/WorkItemCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/work-item-meta";
import { chipClass, errorMessage, pageClass } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/app/redux";
import { sprintsApi, useGetActiveSprintQuery } from "@/state/sprintsApi";
import { Ticket, TicketStatus, useUpdateTicketMutation } from "@/state/ticketsApi";
import { UserRef } from "@/state/api";
import BoardCard, { cardDomId } from "./BoardCard";

/* Khung cuộn cả hai chiều để tiêu đề cột dính lại khi cuộn; relative để chữ sr-only trong thẻ không làm tràn trang. */
const boardClass = "relative flex max-h-[calc(100svh-4rem)] gap-2 overflow-auto";
const columnClass = "flex min-h-[420px] w-[280px] min-w-[272px] flex-col rounded-lg bg-sunken";

/** Chuột / chạm: cột nằm dưới con trỏ. Bàn phím không có con trỏ nên so theo vùng thẻ. */
const collision: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args);

/** Mỗi lần bấm mũi tên nhảy sang hẳn cột kề bên. */
const nextColumn: KeyboardCoordinateGetter = (event, { currentCoordinates, context: { over, droppableRects } }) => {
  const step = event.code === KeyboardCode.Right ? 1 : event.code === KeyboardCode.Left ? -1 : 0;
  if (!step || !over) return;
  event.preventDefault();
  const target = droppableRects.get(STATUS_ORDER[STATUS_ORDER.indexOf(over.id as TicketStatus) + step]);
  return target && { ...currentCoordinates, x: target.left + 8 };
};

const ticketOf = (active: { data: { current?: Record<string, unknown> } }) => active.data.current?.ticket as Ticket;

const announcements: Announcements = {
  onDragStart: ({ active }) => `Đã nhấc ${ticketOf(active).key}, đang ở cột ${STATUS_LABEL[ticketOf(active).status]}.`,
  onDragOver: ({ active, over }) =>
    over ? `${ticketOf(active).key} đang ở trên cột ${STATUS_LABEL[over.id as TicketStatus]}.` : undefined,
  onDragEnd: ({ active, over }) =>
    over
      ? `Đã thả ${ticketOf(active).key} vào cột ${STATUS_LABEL[over.id as TicketStatus]}.`
      : `${ticketOf(active).key} trở về chỗ cũ.`,
  onDragCancel: ({ active }) => `Đã hủy. ${ticketOf(active).key} trở về chỗ cũ.`,
};
const screenReaderInstructions = {
  draggable: "Bấm phím cách để nhấc thẻ, mũi tên trái hoặc phải để đổi cột, phím cách để thả, Esc để hủy.",
};
const keyboardCodes = {
  // Không dùng Enter để nhấc: Enter dành cho mở link và menu.
  start: [KeyboardCode.Space],
  cancel: [KeyboardCode.Esc],
  end: [KeyboardCode.Space, KeyboardCode.Enter],
};

type ColumnProps = {
  status: TicketStatus;
  tickets: Ticket[];
  onMove: (ticket: Ticket, status: TicketStatus) => void;
};

function Column({ status, tickets, onMove }: ColumnProps) {
  const { setNodeRef, isOver, active } = useDroppable({ id: status });
  const canDrop = isOver && active && ticketOf(active).status !== status;
  return (
    <section
      ref={setNodeRef}
      aria-label={`${STATUS_LABEL[status]}, ${tickets.length} ticket`}
      className={cn(columnClass, canDrop && "bg-selected outline-2 -outline-offset-2 outline-primary")}
    >
      <div className={cn("sticky top-0 z-10 flex items-center gap-2 rounded-t-lg bg-sunken px-3 py-2.5", canDrop && "bg-transparent")}>
        <span className={cn("size-2 rounded-full", STATUS_DOT[status])} aria-hidden />
        <h3 className="text-xs font-medium text-muted-foreground">{STATUS_LABEL[status]}</h3>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">{tickets.length}</span>
      </div>
      <div className="flex flex-col gap-2 px-2 pb-2">
        {tickets.map((t) => (
          <BoardCard key={t.id} ticket={t} onMove={onMove} />
        ))}
      </div>
    </section>
  );
}

const BoardSkeleton = () => (
  <div className={pageClass} role="status" aria-label="Đang tải board">
    <Skeleton className="h-10 w-72" />
    <Skeleton className="h-8 w-56" />
    <div className={boardClass}>
      {STATUS_ORDER.map((s, i) => (
        <div key={s} className={cn(columnClass, "gap-2 p-2")}>
          <Skeleton className="my-1 h-4 w-24" />
          {Array.from({ length: 3 - (i % 2) }, (_, n) => (
            <Skeleton key={n} className="h-24" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export default function BoardPage() {
  const dispatch = useAppDispatch();
  const { data: sprint, isLoading, isError, isFetching, refetch } = useGetActiveSprintQuery();
  const [updateTicket] = useUpdateTicketMutation();
  const [assignee, setAssignee] = useState<number | "all" | "none">("all");
  const [dragging, setDragging] = useState<Ticket | null>(null);
  const focusAfterMove = useRef<number | null>(null);
  const sensors = useSensors(
    // Khoảng cách / độ trễ để bấm link và cuộn bằng tay không bị hiểu là kéo.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: nextColumn, keyboardCodes }),
  );

  const people = useMemo(() => {
    const map = new Map<number, UserRef>();
    sprint?.tickets.forEach((t) => t.assignee && map.set(t.assignee.id, t.assignee));
    return Array.from(map.values());
  }, [sprint]);

  // Đổi cột bằng menu làm thẻ được dựng lại ở cột mới: đưa focus theo thẻ.
  useEffect(() => {
    if (focusAfterMove.current === null) return;
    document.getElementById(cardDomId(focusAfterMove.current))?.focus();
    focusAfterMove.current = null;
  }, [sprint]);

  const move = (ticket: Ticket, status: TicketStatus) => {
    if (ticket.status === status) return;
    const patch = dispatch(
      sprintsApi.util.updateQueryData("getActiveSprint", undefined, (d) => {
        const t = d?.tickets.find((x) => x.id === ticket.id);
        if (t) t.status = status;
      }),
    );
    updateTicket({ key: ticket.key, patch: { status } })
      .unwrap()
      .catch((err) => {
        patch.undo();
        toast.error(`Chưa chuyển được ${ticket.key} sang ${STATUS_LABEL[status]}`, { description: errorMessage(err) });
      });
  };

  if (isLoading) return <BoardSkeleton />;
  if (!sprint) {
    return (
      <div className={pageClass}>
        <Header section name="Board" />
        {isError ? (
          <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được board.</LoadError>
        ) : (
          <Empty>
            Chưa có sprint đang chạy.{" "}
            <Link href="/backlog" className="font-medium text-primary hover:underline">
              Vào Backlog để start sprint
            </Link>
          </Empty>
        )}
      </div>
    );
  }

  const daysLeft = Math.max(0, Math.ceil((new Date(sprint.endDate).getTime() - Date.now()) / 86_400_000));
  const visible = sprint.tickets.filter((t) =>
    assignee === "all" ? true : assignee === "none" ? !t.assignee : t.assignee?.id === assignee,
  );

  return (
    <div className={pageClass}>
      <Header
        section
        name={`Board · ${sprint.name}`}
        description={`${sprint.goal ? `Mục tiêu: ${sprint.goal} · ` : ""}Còn ${daysLeft} ngày`}
      />
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo người được giao">
        <button onClick={() => setAssignee("all")} className={chipClass(assignee === "all")} aria-pressed={assignee === "all"}>
          Tất cả
        </button>
        {people.map((u) => (
          <button
            key={u.id}
            onClick={() => setAssignee(u.id)}
            className={cn(
              "rounded-full p-0.5 ring-offset-2 ring-offset-background transition-shadow",
              assignee === u.id ? "ring-2 ring-primary" : "hover:ring-2 hover:ring-input",
            )}
            title={u.displayName}
            aria-label={`Chỉ xem việc của ${u.displayName}`}
            aria-pressed={assignee === u.id}
          >
            <UserAvatar user={u} size={28} />
          </button>
        ))}
        <button onClick={() => setAssignee("none")} className={chipClass(assignee === "none")} aria-pressed={assignee === "none"}>
          Chưa giao
        </button>
      </div>
      {sprint.tickets.length === 0 ? (
        <Empty>
          Sprint này chưa có ticket.{" "}
          <Link href="/backlog" className="font-medium text-primary hover:underline">
            Vào Backlog để thêm ticket
          </Link>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty>
          <p>Không có ticket nào khớp bộ lọc.</p>
          <Button variant="outline" className="mt-3" onClick={() => setAssignee("all")}>
            Xóa bộ lọc
          </Button>
        </Empty>
      ) : (
        <DndContext
          id="board"
          sensors={sensors}
          collisionDetection={collision}
          accessibility={{ announcements, screenReaderInstructions }}
          onDragStart={({ active }) => setDragging(ticketOf(active))}
          onDragCancel={() => setDragging(null)}
          onDragEnd={({ active, over }) => {
            setDragging(null);
            if (over) move(ticketOf(active), over.id as TicketStatus);
          }}
        >
          <div className={boardClass}>
            {STATUS_ORDER.map((s) => (
              <Column
                key={s}
                status={s}
                tickets={visible.filter((t) => t.status === s)}
                onMove={(t, status) => {
                  focusAfterMove.current = t.id;
                  move(t, status);
                }}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {dragging && (
              <div className="cursor-grabbing rounded-md shadow-overlay">
                <WorkItemCard ticket={dragging} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
