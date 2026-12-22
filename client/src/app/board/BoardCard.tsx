"use client";

import Link from "next/link";
import { CornerDownRight } from "lucide-react";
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
      className={`cursor-grab space-y-2.5 rounded-lg border border-line bg-surface p-3 shadow-card transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop active:cursor-grabbing ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="flex items-center gap-2">
        <TypeBadge type={ticket.type} />
        <PriorityBadge priority={ticket.priority} />
        <span className="ml-auto rounded-sm bg-subtle px-1.5 py-0.5 text-xs font-medium tabular-nums text-ink-2" title="Story point">{ticket.storyPoints ?? "–"}</span>
      </div>
      <Link href={`/tickets/${ticket.key}`} className="line-clamp-3 block text-sm font-medium text-ink hover:text-link">
        {ticket.title}
      </Link>
      {ticket.parentKey && <p className="flex items-center gap-1 text-xs text-muted"><CornerDownRight className="h-3 w-3" aria-hidden /> {ticket.parentKey}</p>}
      <div className="flex items-center justify-between">
        <Link href={`/tickets/${ticket.key}`} className="text-xs font-medium text-link hover:underline">
          {ticket.key}
        </Link>
        <div className="flex items-center gap-1.5">
          {ticket.status === "IN_REVIEW" && ticket.reviewer && (
            <span
              className="flex items-center gap-1 rounded-full bg-warning-soft py-0.5 pl-0.5 pr-2 text-xs font-medium text-warning"
              title={`Người review: ${ticket.reviewer.displayName}`}
            >
              <UserAvatar user={ticket.reviewer} size={20} />
              Review
            </span>
          )}
          <UserAvatar user={ticket.assignee} size={24} />
        </div>
      </div>
    </div>
  );
};

export default BoardCard;
