"use client";

import Link from "next/link";
import { useDrag, useDrop } from "react-dnd";
import UserAvatar from "@/components/UserAvatar";
import { PriorityBadge, StatusBadge, TypeBadge } from "@/components/TicketBadges";
import { DND_TICKET, DragTicket } from "@/lib/dnd";
import { TYPE_COLOR } from "@/lib/labels";
import type { Ticket } from "@/state/ticketsApi";

type Props = {
  ticket: Ticket;
  index: number;
  onDropAt: (item: DragTicket, index: number) => void;
};

/** Một dòng ticket: kéo được, và thả lên dòng này = chèn trước dòng này. */
const BacklogRow = ({ ticket, index, onDropAt }: Props) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: DND_TICKET,
    item: { id: ticket.id, key: ticket.key } as DragTicket,
    collect: (m) => ({ isDragging: m.isDragging() }),
  }), [ticket.id, ticket.key]);
  const [{ isOver }, drop] = useDrop(() => ({
    accept: DND_TICKET,
    drop: (item: DragTicket, monitor) => {
      if (monitor.didDrop()) return;
      onDropAt(item, index);
    },
    collect: (m) => ({ isOver: m.isOver({ shallow: true }) }),
  }), [index, onDropAt]);

  return (
    <div
      ref={(el) => {
        drag(drop(el));
      }}
      className={`flex cursor-grab items-center gap-3 border-b border-line bg-surface px-3 py-2 text-sm transition-colors last:border-b-0 hover:bg-subtle active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      } ${isOver ? "border-t-2 border-t-primary" : ""}`}
    >
      <TypeBadge type={ticket.type} />
      <Link href={`/tickets/${ticket.key}`} className="w-16 shrink-0 font-medium text-link hover:underline">
        {ticket.key}
      </Link>
      <span className="min-w-0 flex-1 truncate">{ticket.title}</span>
      {ticket.subtaskCount > 0 && <span className="text-xs text-muted">{ticket.subtaskCount} sub-task</span>}
      {ticket.epicKey && <span className={`hidden rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset md:inline ${TYPE_COLOR.EPIC}`}>{ticket.epicKey}</span>}
      <PriorityBadge priority={ticket.priority} />
      <StatusBadge status={ticket.status} />
      <span className="w-6 text-right text-xs text-muted">{ticket.storyPoints ?? "–"}</span>
      <UserAvatar user={ticket.assignee} size={24} />
    </div>
  );
};

export default BacklogRow;
