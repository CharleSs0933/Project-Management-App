import { differenceInCalendarDays, parseISO } from "date-fns";
import {
  Bookmark,
  Bug,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  Equal,
  ListTree,
  LucideIcon,
  SquareCheck,
  Zap,
} from "lucide-react";
import type { Priority, Severity, TicketStatus, TicketType } from "@/state/ticketsApi";

/* Ánh xạ nghiệp vụ → nhãn, icon, sắc thái. Nguồn: DESIGN_SYSTEM.md mục 3. */

export const TICKET_TYPES: TicketType[] = ["EPIC", "STORY", "TASK", "BUG", "SUBTASK"];
export const TYPE_LABEL: Record<TicketType, string> = {
  EPIC: "Epic",
  STORY: "Story",
  TASK: "Task",
  BUG: "Bug",
  SUBTASK: "Sub-task",
};
export const TYPE_ICON: Record<TicketType, { Icon: LucideIcon; color: string }> = {
  EPIC: { Icon: Zap, color: "text-discovery-bold" },
  STORY: { Icon: Bookmark, color: "text-success-bold" },
  TASK: { Icon: SquareCheck, color: "text-info-bold" },
  BUG: { Icon: Bug, color: "text-danger-bold" },
  SUBTASK: { Icon: ListTree, color: "text-info-bold" },
};

export const STATUS_ORDER: TicketStatus[] = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
export const STATUS_LABEL: Record<TicketStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};
/** Màu theo nhóm (cần làm / đang làm / hoàn thành), không theo từng trạng thái. */
export const STATUS_TONE: Record<TicketStatus, "neutral" | "info" | "success"> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  IN_REVIEW: "info",
  DONE: "success",
};
/** Nền cho chấm chỉ báo và thanh tiến độ. */
export const STATUS_DOT: Record<TicketStatus, string> = {
  TODO: "bg-neutral-bold",
  IN_PROGRESS: "bg-info-bold",
  IN_REVIEW: "bg-info-bold",
  DONE: "bg-success-bold",
};

export const PRIORITY_ORDER: Priority[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];
export const PRIORITY_LABEL: Record<Priority, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};
export const PRIORITY_ICON: Record<Priority, { Icon: LucideIcon; color: string }> = {
  URGENT: { Icon: ChevronsUp, color: "text-danger-bold" },
  HIGH: { Icon: ChevronUp, color: "text-danger-bold" },
  MEDIUM: { Icon: Equal, color: "text-warning-bold" },
  LOW: { Icon: ChevronDown, color: "text-info-bold" },
};

export const SEVERITIES: Severity[] = ["CRITICAL", "MAJOR", "MINOR", "TRIVIAL"];
export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: "Critical",
  MAJOR: "Major",
  MINOR: "Minor",
  TRIVIAL: "Trivial",
};

/** Hạn chót: quá hạn → danger; còn 0–2 ngày → warning; còn lại hoặc đã xong → null. */
export function dueTone(dueDate: string, status: TicketStatus, now = new Date()): "danger" | "warning" | null {
  if (status === "DONE") return null;
  // Hạn là ngày thuần: bỏ phần giờ UTC để không lệch ngày theo múi giờ.
  const days = differenceInCalendarDays(parseISO(dueDate.slice(0, 10)), now);
  return days < 0 ? "danger" : days <= 2 ? "warning" : null;
}
