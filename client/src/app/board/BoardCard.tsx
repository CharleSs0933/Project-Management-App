"use client";

import DraggableTicket, { TicketMoveMenu } from "@/components/DraggableTicket";
import WorkItemCard from "@/components/WorkItemCard";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { Ticket, TicketStatus } from "@/state/ticketsApi";

type Props = { ticket: Ticket; onMove: (ticket: Ticket, status: TicketStatus) => void };

const BoardCard = ({ ticket, onMove }: Props) => (
  <DraggableTicket ticket={ticket} className="rounded-md">
    <WorkItemCard
      ticket={ticket}
      action={
        <TicketMoveMenu ticketKey={ticket.key}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Chuyển sang</DropdownMenuLabel>
            {STATUS_ORDER.filter((s) => s !== ticket.status).map((s) => (
              <DropdownMenuItem key={s} onClick={() => onMove(ticket, s)}>
                <span className={cn("size-2 rounded-full", STATUS_DOT[s])} aria-hidden />
                {STATUS_LABEL[s]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </TicketMoveMenu>
      }
    />
  </DraggableTicket>
);

export default BoardCard;
