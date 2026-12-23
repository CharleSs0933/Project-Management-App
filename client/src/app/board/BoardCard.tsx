"use client";

import { useDraggable } from "@dnd-kit/core";
import { MoreHorizontal } from "lucide-react";
import WorkItemCard from "@/components/WorkItemCard";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { Ticket, TicketStatus } from "@/state/ticketsApi";

export const cardDomId = (id: number) => `board-card-${id}`;

type Props = { ticket: Ticket; onMove: (ticket: Ticket, status: TicketStatus) => void };

const BoardCard = ({ ticket, onMove }: Props) => {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    attributes: { role: "group", roleDescription: "thẻ kéo được" },
  });
  // Nội dung menu nằm trong portal nhưng sự kiện React vẫn nổi lên thẻ: chặn để không kích hoạt kéo.
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <div
      ref={(el) => {
        setNodeRef(el);
        // Phím chỉ bắt đầu kéo khi focus ở chính thẻ, không phải ở link hay nút menu bên trong.
        setActivatorNodeRef(el);
      }}
      {...attributes}
      {...listeners}
      id={cardDomId(ticket.id)}
      aria-label={`${ticket.key} ${ticket.title}, ${STATUS_LABEL[ticket.status]}`}
      className={cn("cursor-grab rounded-md select-none", isDragging && "opacity-40")}
    >
      <WorkItemCard
        ticket={ticket}
        action={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-xs" aria-label={`Thao tác với ${ticket.key}`} title="Thao tác" />}
            >
              <MoreHorizontal aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44" onMouseDown={stop} onTouchStart={stop}>
              <DropdownMenuGroup>
                <DropdownMenuLabel>Chuyển sang</DropdownMenuLabel>
                {STATUS_ORDER.filter((s) => s !== ticket.status).map((s) => (
                  <DropdownMenuItem key={s} onClick={() => onMove(ticket, s)}>
                    <span className={cn("size-2 rounded-full", STATUS_DOT[s])} aria-hidden />
                    {STATUS_LABEL[s]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
    </div>
  );
};

export default BoardCard;
