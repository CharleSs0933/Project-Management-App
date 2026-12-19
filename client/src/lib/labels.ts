import type { Priority, Severity, TicketStatus, TicketType } from "@/state/ticketsApi";

export const TYPE_LABEL: Record<TicketType, string> = {
  EPIC: "Epic",
  STORY: "Story",
  TASK: "Task",
  BUG: "Bug",
  SUBTASK: "Sub-task",
};
/** Màu pill theo loại (nền nhạt + viền, có biến thể dark). */
export const TYPE_COLOR: Record<TicketType, string> = {
  EPIC: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/30",
  STORY: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
  TASK: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30",
  BUG: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/30",
  SUBTASK: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/30",
};

export const STATUS_ORDER: TicketStatus[] = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
export const STATUS_LABEL: Record<TicketStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};
/** Màu chấm / thanh tiến độ theo trạng thái. */
export const STATUS_COLOR: Record<TicketStatus, string> = {
  TODO: "#64748B",
  IN_PROGRESS: "#2563EB",
  IN_REVIEW: "#D97706",
  DONE: "#16A34A",
};
export const STATUS_BADGE: Record<TicketStatus, string> = {
  TODO: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/30",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/30",
  IN_REVIEW: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
  DONE: "bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-500/15 dark:text-green-300 dark:ring-green-400/30",
};

export const PRIORITY_ORDER: Priority[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];
export const PRIORITY_LABEL: Record<Priority, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};
/** Màu chữ + icon cho độ ưu tiên (badge dùng nền trung tính, icon mang màu). */
export const PRIORITY_COLOR: Record<Priority, string> = {
  URGENT: "text-red-600 dark:text-red-400",
  HIGH: "text-orange-600 dark:text-orange-400",
  MEDIUM: "text-amber-600 dark:text-amber-400",
  LOW: "text-sky-600 dark:text-sky-400",
};

export const SEVERITIES: Severity[] = ["CRITICAL", "MAJOR", "MINOR", "TRIVIAL"];
export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: "Critical",
  MAJOR: "Major",
  MINOR: "Minor",
  TRIVIAL: "Trivial",
};

export const TICKET_TYPES: TicketType[] = ["EPIC", "STORY", "TASK", "BUG", "SUBTASK"];
