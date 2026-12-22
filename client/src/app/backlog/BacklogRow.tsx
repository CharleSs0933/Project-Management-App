"use client";

import { useDrag, useDrop } from "react-dnd";
import WorkItemRow from "@/components/WorkItemRow";
import { DND_TICKET, DragTicket } from "@/lib/dnd";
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
      className={`cursor-grab border-b border-border bg-card last:border-b-0 active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      } ${isOver ? "border-t-2 border-t-primary" : ""}`}
    >
      <WorkItemRow ticket={ticket} />
    </div>
  );
};

export default BacklogRow;
