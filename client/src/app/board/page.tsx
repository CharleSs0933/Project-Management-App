"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DndProvider, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Header from "@/components/Header";
import UserAvatar from "@/components/UserAvatar";
import { DND_TICKET, DragTicket } from "@/lib/dnd";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { errorMessage } from "@/lib/ui";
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
      className={`flex min-h-[400px] flex-col gap-3 rounded-lg p-2 ${isOver ? "bg-blue-100 dark:bg-dark-tertiary" : "bg-gray-100 dark:bg-black"}`}
    >
      <div className="flex items-center gap-2 rounded bg-white px-3 py-2 dark:bg-dark-secondary">
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: STATUS_COLOR[status] }} />
        <h3 className="font-semibold dark:text-white">{STATUS_LABEL[status]}</h3>
        <span className="ml-auto rounded-full bg-gray-200 px-2 text-xs dark:bg-dark-tertiary dark:text-gray-200">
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

  if (isLoading) return <div className="p-8">Đang tải...</div>;
  if (!sprint) {
    return (
      <div className="p-8">
        <Header name="Board" />
        <p className="text-gray-600 dark:text-gray-300">
          Chưa có sprint đang chạy.{" "}
          <Link href="/backlog" className="text-blue-primary hover:underline">
            Vào Backlog để start sprint
          </Link>
        </p>
      </div>
    );
  }

  const daysLeft = Math.max(0, Math.ceil((new Date(sprint.endDate).getTime() - Date.now()) / 86_400_000));
  const visible = sprint.tickets.filter((t) =>
    assignee === "all" ? true : assignee === "none" ? !t.assignee : t.assignee?.id === assignee,
  );

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="space-y-4 p-8">
        <Header name={`Board · ${sprint.name}`} />
        <p className="-mt-3 text-sm text-gray-600 dark:text-gray-300">
          {sprint.goal ? `Mục tiêu: ${sprint.goal} · ` : ""}Còn {daysLeft} ngày
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAssignee("all")}
            className={`rounded-full px-3 py-1 text-sm ${assignee === "all" ? "bg-blue-primary text-white" : "bg-white dark:bg-dark-secondary dark:text-white"}`}
          >
            Tất cả
          </button>
          {people.map((u) => (
            <button
              key={u.id}
              onClick={() => setAssignee(u.id)}
              className={`rounded-full p-0.5 ${assignee === u.id ? "ring-2 ring-blue-primary" : ""}`}
              title={u.displayName}
            >
              <UserAvatar user={u} size={30} />
            </button>
          ))}
          <button
            onClick={() => setAssignee("none")}
            className={`rounded-full px-3 py-1 text-sm ${assignee === "none" ? "bg-blue-primary text-white" : "bg-white dark:bg-dark-secondary dark:text-white"}`}
          >
            Chưa giao
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((s) => (
            <Column key={s} status={s} tickets={visible.filter((t) => t.status === s)} onDrop={onDrop} />
          ))}
        </div>
      </div>
    </DndProvider>
  );
}
