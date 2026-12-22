"use client";

import { useDrag } from "react-dnd";
import WorkItemCard from "@/components/WorkItemCard";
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
      className={`cursor-grab active:cursor-grabbing ${isDragging ? "opacity-40" : ""}`}
    >
      <WorkItemCard ticket={ticket} />
    </div>
  );
};

export default BoardCard;
