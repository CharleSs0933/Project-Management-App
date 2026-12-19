import {
  Bug,
  CheckSquare,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  CornerDownRight,
  Equal,
  Layers,
  LucideIcon,
  Bookmark,
} from "lucide-react";
import {
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_BADGE,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_COLOR,
  TYPE_LABEL,
} from "@/lib/labels";
import type { Priority, TicketStatus, TicketType } from "@/state/ticketsApi";

const pill =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset";

const TYPE_ICON: Record<TicketType, LucideIcon> = {
  EPIC: Layers,
  STORY: Bookmark,
  TASK: CheckSquare,
  BUG: Bug,
  SUBTASK: CornerDownRight,
};

const PRIORITY_ICON: Record<Priority, LucideIcon> = {
  URGENT: ChevronsUp,
  HIGH: ChevronUp,
  MEDIUM: Equal,
  LOW: ChevronDown,
};

export const TypeBadge = ({ type }: { type: TicketType }) => {
  const Icon = TYPE_ICON[type];
  return (
    <span className={`${pill} ${TYPE_COLOR[type]}`}>
      <Icon className="h-3 w-3" aria-hidden />
      {TYPE_LABEL[type]}
    </span>
  );
};

export const PriorityBadge = ({ priority }: { priority: Priority }) => {
  const Icon = PRIORITY_ICON[priority];
  return (
    <span className={`${pill} bg-surface text-ink-2 ring-line-strong`}>
      <Icon className={`h-3.5 w-3.5 ${PRIORITY_COLOR[priority]}`} aria-hidden />
      {PRIORITY_LABEL[priority]}
    </span>
  );
};

export const StatusBadge = ({ status }: { status: TicketStatus }) => (
  <span className={`${pill} ${STATUS_BADGE[status]}`}>
    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[status] }} aria-hidden />
    {STATUS_LABEL[status]}
  </span>
);
