"use client";

import Link from "next/link";
import { useDrag } from "react-dnd";
import UserAvatar from "@/components/UserAvatar";
import { PriorityBadge, TypeBadge } from "@/components/TicketBadges";
import { DND_TICKET, DragTicket } from "@/lib/dnd";
import type { Ticket } from "@/state/ticketsApi";

const BoardCard = ({ ticket }: { ticket: Ticket }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: DND_TICKET,
    item: { id: ticket.id, key: ticket.key } as DragTicket,
    collect: (m) => ({ isDragging: m.isDragging() }),
  }), [ticket.id, ticket.key]);
  return (
    <div
      ref={(el) => {
        drag(el);
      }}
      className={`cursor-grab space-y-2 rounded-md bg-white p-3 shadow dark:bg-dark-secondary dark:text-gray-200 ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="flex items-center gap-2">
        <TypeBadge type={ticket.type} />
        <PriorityBadge priority={ticket.priority} />
        <span className="ml-auto text-xs text-gray-500">{ticket.storyPoints ?? "–"} pt</span>
      </div>
      <Link href={`/tickets/${ticket.key}`} className="block text-sm font-medium hover:underline">
        {ticket.title}
      </Link>
      {ticket.parentKey && <p className="text-xs text-gray-500">↳ {ticket.parentKey}</p>}
      <div className="flex items-center justify-between">
        <Link href={`/tickets/${ticket.key}`} className="text-xs font-medium text-blue-primary hover:underline">
          {ticket.key}
        </Link>
        <UserAvatar user={ticket.assignee} size={24} />
      </div>
    </div>
  );
};

export default BoardCard;
