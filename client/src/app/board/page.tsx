"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DndProvider, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Header from "@/components/Header";
import { Empty, Loading } from "@/components/PageState";
import UserAvatar from "@/components/UserAvatar";
import { DND_TICKET, DragTicket } from "@/lib/dnd";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { chipClass, errorMessage, errorText, pageClass } from "@/lib/ui";
import { useAppDispatch } from "@/app/redux";
import { sprintsApi, useGetActiveSprintQuery } from "@/state/sprintsApi";
import { Ticket, TicketStatus, useUpdateTicketMutation } from "@/state/ticketsApi";
import { UserRef } from "@/state/api";
import BoardCard from "./BoardCard";

function Column({ status, tickets, onDrop }: { status: TicketStatus; tickets: Ticket[]; onDrop: (item: DragTicket, status: TicketStatus) => void }) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: DND_TICKET,
    drop: (item: DragTicket) => onDrop(item, status),
    collect: (m) => ({ isOver: m.isOver() }),
  }), [status, onDrop]);
  return (
    <div
      ref={(el) => {
        drop(el);
      }}
      className={`flex min-h-[420px] flex-col gap-2 rounded-xl border p-2 transition-colors ${isOver ? "border-dashed border-primary bg-primary-soft" : "border-transparent bg-subtle"}`}
    >
      <div className="flex items-center gap-2 px-2 py-1.5">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[status] }} aria-hidden />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-2">{STATUS_LABEL[status]}</h3>
        <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-medium tabular-nums text-ink-2">
          {tickets.length}
        </span>
      </div>
      {tickets.map((t) => (
        <BoardCard key={t.id} ticket={t} />
      ))}
    </div>
  );
}

export default function BoardPage() {
  const dispatch = useAppDispatch();
  const { data: sprint, isLoading } = useGetActiveSprintQuery();
  const [updateTicket] = useUpdateTicketMutation();
  const [assignee, setAssignee] = useState<number | "all" | "none">("all");
  const [error, setError] = useState<string | null>(null);

  const people = useMemo(() => {
    const map = new Map<number, UserRef>();
    sprint?.tickets.forEach((t) => t.assignee && map.set(t.assignee.id, t.assignee));
    return Array.from(map.values());
  }, [sprint]);

  const onDrop = useMemo(
    () => (item: DragTicket, status: TicketStatus) => {
      const current = sprint?.tickets.find((t) => t.id === item.id);
      if (!current || current.status === status) return;
      const patch = dispatch(
        sprintsApi.util.updateQueryData("getActiveSprint", undefined, (d) => {
          const t = d?.tickets.find((x) => x.id === item.id);
          if (t) t.status = status;
        }),
      );
      updateTicket({ key: item.key, patch: { status } })
        .unwrap()
        .catch((err) => {
          patch.undo();
          setError(errorMessage(err));
        });
    },
    [sprint, dispatch, updateTicket],
  );

  if (isLoading) return <div className={pageClass}><Loading /></div>;
  if (!sprint) {
    return (
      <div className={pageClass}>
        <Header name="Board" />
        <Empty>
          Chưa có sprint đang chạy.{" "}
          <Link href="/backlog" className="font-medium text-link hover:underline">
            Vào Backlog để start sprint
          </Link>
        </Empty>
      </div>
    );
  }

  const daysLeft = Math.max(0, Math.ceil((new Date(sprint.endDate).getTime() - Date.now()) / 86_400_000));
  const visible = sprint.tickets.filter((t) =>
    assignee === "all" ? true : assignee === "none" ? !t.assignee : t.assignee?.id === assignee,
  );

  return (
    <DndProvider backend={HTML5Backend}>
      <div className={pageClass}>
        <Header
          name={`Board · ${sprint.name}`}
          description={`${sprint.goal ? `Mục tiêu: ${sprint.goal} · ` : ""}Còn ${daysLeft} ngày`}
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo người được giao">
          <button
            onClick={() => setAssignee("all")}
            className={chipClass(assignee === "all")}
            aria-pressed={assignee === "all"}
          >
            Tất cả
          </button>
          {people.map((u) => (
            <button
              key={u.id}
              onClick={() => setAssignee(u.id)}
              className={`rounded-full p-0.5 ring-offset-2 ring-offset-canvas transition-shadow ${assignee === u.id ? "ring-2 ring-primary" : "hover:ring-2 hover:ring-line-strong"}`}
              title={u.displayName}
              aria-label={`Chỉ xem việc của ${u.displayName}`}
              aria-pressed={assignee === u.id}
            >
              <UserAvatar user={u} size={30} />
            </button>
          ))}
          <button
            onClick={() => setAssignee("none")}
            className={chipClass(assignee === "none")}
            aria-pressed={assignee === "none"}
          >
            Chưa giao
          </button>
        </div>
        {error && <p role="alert" className={errorText}>{error}</p>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((s) => (
            <Column key={s} status={s} tickets={visible.filter((t) => t.status === s)} onDrop={onDrop} />
          ))}
        </div>
      </div>
    </DndProvider>
  );
}
