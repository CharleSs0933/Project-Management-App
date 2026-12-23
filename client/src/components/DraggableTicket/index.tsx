"use client";

import { useDraggable } from "@dnd-kit/core";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { dragItemId } from "@/hooks/use-dnd-sensors";
import { STATUS_LABEL } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/state/ticketsApi";

/** Vỏ kéo được cho thẻ / dòng ticket. Phím cách nhấc lên; link và nút bên trong vẫn dùng như thường. */
const DraggableTicket = ({ ticket, className, children }: { ticket: Ticket; className?: string; children: React.ReactNode }) => {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    attributes: { role: "group", roleDescription: "ticket kéo được" },
  });
  return (
    <div
      ref={(el) => {
        setNodeRef(el);
        // Phím chỉ bắt đầu kéo khi focus ở chính vỏ này, không phải ở link hay nút bên trong.
        setActivatorNodeRef(el);
      }}
      {...attributes}
      {...listeners}
      id={dragItemId(ticket.id)}
      aria-label={`${ticket.key} ${ticket.title}, ${STATUS_LABEL[ticket.status]}`}
      className={cn("cursor-grab select-none", isDragging && "opacity-40", className)}
    >
      {children}
    </div>
  );
};

/** Menu "…" trên thẻ / dòng: cách chuyển chỗ không cần kéo. */
export const TicketMoveMenu = ({ ticketKey, children }: { ticketKey: string; children: React.ReactNode }) => {
  // Nội dung menu nằm trong portal nhưng sự kiện React vẫn nổi lên vỏ kéo: chặn để không kích hoạt kéo.
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-xs" aria-label={`Thao tác với ${ticketKey}`} title="Thao tác" />}
      >
        <MoreHorizontal aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48" onMouseDown={stop} onTouchStart={stop}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default DraggableTicket;
