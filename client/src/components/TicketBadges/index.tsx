import {
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_COLOR,
  TYPE_LABEL,
} from "@/lib/labels";
import type { Priority, TicketStatus, TicketType } from "@/state/ticketsApi";

const pill = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold";

export const TypeBadge = ({ type }: { type: TicketType }) => (
  <span className={`${pill} ${TYPE_COLOR[type]}`}>{TYPE_LABEL[type]}</span>
);

export const PriorityBadge = ({ priority }: { priority: Priority }) => (
  <span className={`${pill} ${PRIORITY_COLOR[priority]}`}>{PRIORITY_LABEL[priority]}</span>
);

export const StatusBadge = ({ status }: { status: TicketStatus }) => (
  <span className={`${pill} text-white`} style={{ backgroundColor: STATUS_COLOR[status] }}>
    {STATUS_LABEL[status]}
  </span>
);
