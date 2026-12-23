import type { FieldOption } from "@/components/FieldSelect";
import UserAvatar from "@/components/UserAvatar";
import {
  PRIORITY_ICON,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  SEVERITIES,
  SEVERITY_LABEL,
  STATUS_DOT,
  STATUS_LABEL,
  STATUS_ORDER,
  TYPE_ICON,
  TYPE_LABEL,
} from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { User } from "@/state/api";
import type { Epic, Priority, Severity, TicketStatus, TicketType } from "@/state/ticketsApi";

/* Danh sách lựa chọn cho FieldSelect, dùng chung ở chi tiết, form tạo và bộ lọc. */

export const typeOptions = (types: TicketType[]): FieldOption<TicketType>[] =>
  types.map((t) => {
    const { Icon, color } = TYPE_ICON[t];
    return { value: t, label: TYPE_LABEL[t], icon: <Icon className={color} aria-hidden /> };
  });

export const statusOptions: FieldOption<TicketStatus>[] = STATUS_ORDER.map((s) => ({
  value: s,
  label: STATUS_LABEL[s],
  icon: <span className={cn("size-2 rounded-full", STATUS_DOT[s])} aria-hidden />,
}));

export const priorityOptions: FieldOption<Priority>[] = PRIORITY_ORDER.map((p) => {
  const { Icon, color } = PRIORITY_ICON[p];
  return { value: p, label: PRIORITY_LABEL[p], icon: <Icon className={color} aria-hidden /> };
});

export const severityOptions: FieldOption<Severity | null>[] = [
  { value: null, label: "Không có" },
  ...SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABEL[s] })),
];

export const epicOptions = (epics: Epic[] | undefined): FieldOption<number | null>[] => [
  { value: null, label: "Không có" },
  ...(epics ?? []).map((e) => ({ value: e.id, label: `${e.key} · ${e.title}` })),
];

/** Người đang hoạt động, cộng người đang được chọn (có thể đã bị vô hiệu hóa). */
export const personOptions = (users: User[] | undefined, none: string, selectedId?: number): FieldOption<number | null>[] => [
  { value: null, label: none, icon: <UserAvatar user={null} size={20} /> },
  ...(users ?? [])
    .filter((u) => u.isActive || u.id === selectedId)
    .map((u) => ({ value: u.id, label: u.displayName, icon: <UserAvatar user={u} size={20} /> })),
];
