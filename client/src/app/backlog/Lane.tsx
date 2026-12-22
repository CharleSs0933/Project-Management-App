"use client";

import { useCallback } from "react";
import { useDrop } from "react-dnd";
import { computeNeighbors, DND_TICKET, DragTicket } from "@/lib/dnd";
import type { Priority, Ticket } from "@/state/ticketsApi";
import { useMoveTicketMutation } from "@/state/sprintsApi";
import BacklogRow from "./BacklogRow";

type Props = {
  tickets: Ticket[];
  sprintId: number | null;
  priority?: Priority;
  emptyText: string;
  onError: (msg: string) => void;
};

/** Một làn thả: một sprint, hoặc một nhóm priority trong backlog. */
const Lane = ({ tickets, sprintId, priority, emptyText, onError }: Props) => {
  const [move] = useMoveTicketMutation();

  const onDropAt = useCallback(
    (item: DragTicket, index: number) => {
      const ids = tickets.map((t) => t.id);
      const { beforeId, afterId } = computeNeighbors(ids, item.id, index);
      const from = ids.indexOf(item.id);
      if (from >= 0 && (from === index || from === index - 1)) return; // không đổi chỗ
      move({ key: item.key, sprintId, priority, beforeId, afterId })
        .unwrap()
        .catch((e) => onError(e?.data?.message ?? "Không di chuyển được ticket"));
    },
    [tickets, sprintId, priority, move, onError],
  );

  const [{ isOver }, drop] = useDrop(() => ({
    accept: DND_TICKET,
    drop: (item: DragTicket, monitor) => {
      if (monitor.didDrop()) return;
      onDropAt(item, tickets.length);
    },
    collect: (m) => ({ isOver: m.isOver({ shallow: true }) }),
  }), [onDropAt, tickets.length]);

  return (
    <div
      ref={(el) => {
        drop(el);
      }}
      className={`min-h-[44px] overflow-hidden rounded-lg border transition-colors ${isOver ? "border-dashed border-primary bg-selected" : "border-border"}`}
    >
      {tickets.map((t, i) => (
        <BacklogRow key={t.id} ticket={t} index={i} onDropAt={onDropAt} />
      ))}
      {tickets.length === 0 && <p className="px-3 py-3 text-center text-sm text-muted-foreground">{emptyText}</p>}
    </div>
  );
};

export default Lane;
