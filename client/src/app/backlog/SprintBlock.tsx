"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ChevronDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUS_TONE } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { SprintWithTickets } from "@/state/sprintsApi";
import type { Ticket } from "@/state/ticketsApi";

const TONES = [
  ["neutral", "Cần làm"],
  ["info", "Đang làm"],
  ["success", "Hoàn thành"],
] as const;

/** Tổng story point theo nhóm trạng thái. */
const PointTotals = ({ tickets }: { tickets: Ticket[] }) => (
  <span className="flex gap-1">
    {TONES.map(([tone, label]) => {
      const sum = tickets.reduce((s, t) => (STATUS_TONE[t.status] === tone ? s + (t.storyPoints ?? 0) : s), 0);
      return (
        <Badge key={tone} variant={tone} className="tabular-nums" title={`${label}: ${sum} point`}>
          <span className="sr-only">{label}: </span>
          {sum}
          <span className="sr-only"> point</span>
        </Badge>
      );
    })}
  </span>
);

type BlockProps = {
  title: string;
  note?: React.ReactNode;
  tickets: Ticket[];
  actions?: React.ReactNode;
  children: React.ReactNode;
};

/** Khối thu gọn được: dùng cho từng sprint và cho backlog. */
export const LaneBlock = ({ title, note, tickets, actions, children }: BlockProps) => {
  const [open, setOpen] = useState(true);
  return (
    <section aria-label={title} className="space-y-2 rounded-lg bg-sunken p-2">
      <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 rounded-sm text-sm font-semibold"
        >
          <ChevronDown className={cn("size-4 transition-transform", !open && "-rotate-90")} aria-hidden />
          <h3>{title}</h3>
        </button>
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {note}
          <span>{tickets.length} ticket</span>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <PointTotals tickets={tickets} />
          {actions}
        </div>
      </div>
      {open && children}
    </section>
  );
};

type Props = {
  sprint: SprintWithTickets;
  hasActive: boolean;
  onStart: () => void;
  onComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
  children: React.ReactNode;
};

const SprintBlock = ({ sprint, hasActive, onStart, onComplete, onEdit, onDelete, children }: Props) => (
  <LaneBlock
    title={sprint.name}
    tickets={sprint.tickets}
    note={
      <>
        {sprint.state === "ACTIVE" && <Badge variant="info">Đang chạy</Badge>}
        <span>
          {format(new Date(sprint.startDate), "dd/MM")} – {format(new Date(sprint.endDate), "dd/MM/yyyy")}
        </span>
      </>
    }
    actions={
      <>
        {sprint.state === "PLANNED" && (
          <Button variant="outline" onClick={onStart} disabled={hasActive} title={hasActive ? "Đã có sprint đang chạy" : undefined}>
            Bắt đầu sprint
          </Button>
        )}
        {sprint.state === "ACTIVE" && (
          <Button variant="outline" onClick={onComplete}>
            Hoàn thành sprint
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Thao tác với ${sprint.name}`} title="Thao tác" />}>
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={onEdit}>
              <Pencil aria-hidden /> Sửa sprint
            </DropdownMenuItem>
            {sprint.state === "PLANNED" && (
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2 aria-hidden /> Xóa sprint
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </>
    }
  >
    {sprint.goal && <p className="px-1 text-sm text-muted-foreground">Mục tiêu: {sprint.goal}</p>}
    {children}
  </LaneBlock>
);

export default SprintBlock;
