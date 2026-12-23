"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import DraggableTicket, { TicketMoveMenu } from "@/components/DraggableTicket";
import WorkItemRow from "@/components/WorkItemRow";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Gap, isSamePlace } from "@/lib/dnd";
import { cn } from "@/lib/utils";
import type { Priority, Ticket } from "@/state/ticketsApi";

export type MoveTarget = { sprintId: number | null; name: string };

type Props = {
  tickets: Ticket[];
  name: string;
  sprintId: number | null;
  priority?: Priority;
  emptyText: string;
  /** Các nơi có thể chuyển tới bằng menu. */
  targets: MoveTarget[];
  onSend: (ticket: Ticket, target: MoveTarget) => void;
};

/** Khe chèn ở mép trên phần tử; hiện vạch khi ticket đang kéo sẽ rơi vào đây. */
function useGap(gap: Gap) {
  const { active } = useDndContext();
  const { setNodeRef, isOver } = useDroppable({
    id: `gap-${gap.sprintId ?? gap.priority}-${gap.index}`,
    data: gap,
  });
  const show = isOver && active && !isSamePlace(gap, active.id as number);
  return { setNodeRef, line: show ? <span className="absolute inset-x-0 -top-px z-10 h-0.5 bg-primary" aria-hidden /> : null };
}

function Row({ gap, targets, onSend }: { gap: Gap } & Pick<Props, "targets" | "onSend">) {
  const ticket = gap.lane[gap.index];
  const { setNodeRef, line } = useGap(gap);
  return (
    <li ref={setNodeRef} className="relative">
      {line}
      <DraggableTicket ticket={ticket}>
        <WorkItemRow ticket={ticket}>
          <TicketMoveMenu ticketKey={ticket.key}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Chuyển tới</DropdownMenuLabel>
              {targets
                .filter((t) => t.sprintId !== gap.sprintId)
                .map((t) => (
                  <DropdownMenuItem key={t.sprintId} onClick={() => onSend(ticket, t)}>
                    <span className="truncate">{t.name}</span>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
          </TicketMoveMenu>
        </WorkItemRow>
      </DraggableTicket>
    </li>
  );
}

function End({ gap, emptyText }: { gap: Gap; emptyText: string }) {
  const { setNodeRef, line } = useGap(gap);
  const empty = gap.lane.length === 0;
  return (
    <li ref={setNodeRef} className={cn("relative", empty && "px-3 py-2.5 text-center text-sm text-muted-foreground")}>
      {line}
      {empty && emptyText}
    </li>
  );
}

/** Một làn thả: một sprint, hoặc một nhóm priority trong backlog. */
const Lane = ({ tickets, name, sprintId, priority, emptyText, targets, onSend }: Props) => {
  const gap = { lane: tickets, laneName: name, sprintId, priority };
  return (
    <ul className={cn("divide-y divide-border rounded-md border bg-card", tickets.length ? "border-border" : "border-dashed border-input")}>
      {tickets.map((t, index) => (
        <Row key={t.id} gap={{ ...gap, index }} targets={targets} onSend={onSend} />
      ))}
      <End gap={{ ...gap, index: tickets.length }} emptyText={emptyText} />
    </ul>
  );
};

export default Lane;
