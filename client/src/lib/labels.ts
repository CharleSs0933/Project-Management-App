import type { Priority, Severity, TicketStatus, TicketType } from "@/state/ticketsApi";

export const TYPE_LABEL: Record<TicketType, string> = {
  EPIC: "Epic",
  STORY: "Story",
  TASK: "Task",
  BUG: "Bug",
  SUBTASK: "Sub-task",
};
export const TYPE_COLOR: Record<TicketType, string> = {
  EPIC: "bg-purple-100 text-purple-800",
  STORY: "bg-green-100 text-green-800",
  TASK: "bg-sky-100 text-sky-800",
  BUG: "bg-red-100 text-red-800",
  SUBTASK: "bg-gray-200 text-gray-700",
};

export const STATUS_ORDER: TicketStatus[] = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
export const STATUS_LABEL: Record<TicketStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};
export const STATUS_COLOR: Record<TicketStatus, string> = {
  TODO: "#2563EB",
  IN_PROGRESS: "#059669",
  IN_REVIEW: "#D97706",
  DONE: "#374151",
};

export const PRIORITY_ORDER: Priority[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];
export const PRIORITY_LABEL: Record<Priority, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};
export const PRIORITY_COLOR: Record<Priority, string> = {
  URGENT: "bg-red-200 text-red-800",
  HIGH: "bg-yellow-200 text-yellow-800",
  MEDIUM: "bg-green-200 text-green-800",
  LOW: "bg-blue-200 text-blue-800",
};

export const SEVERITIES: Severity[] = ["CRITICAL", "MAJOR", "MINOR", "TRIVIAL"];
export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: "Critical",
  MAJOR: "Major",
  MINOR: "Minor",
  TRIVIAL: "Trivial",
};

export const TICKET_TYPES: TicketType[] = ["EPIC", "STORY", "TASK", "BUG", "SUBTASK"];
