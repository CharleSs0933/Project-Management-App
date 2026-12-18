export type TicketTypeValue = "EPIC" | "STORY" | "TASK" | "BUG" | "SUBTASK";
export type TicketStatusValue = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
export type PriorityValue = "URGENT" | "HIGH" | "MEDIUM" | "LOW";
export type SeverityValue = "CRITICAL" | "MAJOR" | "MINOR" | "TRIVIAL";

export const TICKET_TYPES: readonly TicketTypeValue[] = ["EPIC", "STORY", "TASK", "BUG", "SUBTASK"];
export const STATUS_ORDER: readonly TicketStatusValue[] = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
export const PRIORITY_ORDER: readonly PriorityValue[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];
export const SEVERITIES: readonly SeverityValue[] = ["CRITICAL", "MAJOR", "MINOR", "TRIVIAL"];

export const TYPE_LABEL: Record<TicketTypeValue, string> = {
  EPIC: "Epic",
  STORY: "Story",
  TASK: "Task",
  BUG: "Bug",
  SUBTASK: "Sub-task",
};

export const STATUS_LABEL: Record<TicketStatusValue, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};

export const PRIORITY_LABEL: Record<PriorityValue, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const SEVERITY_LABEL: Record<SeverityValue, string> = {
  CRITICAL: "Critical",
  MAJOR: "Major",
  MINOR: "Minor",
  TRIVIAL: "Trivial",
};
