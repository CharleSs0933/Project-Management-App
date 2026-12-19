import type { TicketWithRefs } from "../dto/ticket";
import { formatTicketKey } from "./ticketKey";
import { PRIORITY_LABEL, SEVERITY_LABEL, STATUS_LABEL, TYPE_LABEL } from "./labels";

export type FieldChange = { field: string; oldValue: string | null; newValue: string | null };

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/** Các thay đổi cần ghi lịch sử, với giá trị đã chuyển sang dạng hiển thị. */
export function diffTicket(before: TicketWithRefs, after: TicketWithRefs, projectKey: string): FieldChange[] {
  const out: FieldChange[] = [];
  const push = (field: string, a: string | null, b: string | null) => {
    if (a !== b) out.push({ field, oldValue: a, newValue: b });
  };
  const edited = (field: string, a: string | null, b: string | null) => {
    if (a !== b) out.push({ field, oldValue: null, newValue: null });
  };
  const key = (t: { number: number } | null) => (t ? formatTicketKey(projectKey, t.number) : null);

  push("type", TYPE_LABEL[before.type], TYPE_LABEL[after.type]);
  push("title", before.title, after.title);
  push("status", STATUS_LABEL[before.status], STATUS_LABEL[after.status]);
  push("priority", PRIORITY_LABEL[before.priority], PRIORITY_LABEL[after.priority]);
  push("assignee", before.assignee?.displayName ?? null, after.assignee?.displayName ?? null);
  push("reviewer", before.reviewer?.displayName ?? null, after.reviewer?.displayName ?? null);
  push("epic", key(before.epic), key(after.epic));
  push("parent", key(before.parent), key(after.parent));
  push("sprint", before.sprint?.name ?? "Backlog", after.sprint?.name ?? "Backlog");
  push(
    "storyPoints",
    before.storyPoints === null ? null : String(before.storyPoints),
    after.storyPoints === null ? null : String(after.storyPoints),
  );
  push(
    "severity",
    before.severity ? SEVERITY_LABEL[before.severity] : null,
    after.severity ? SEVERITY_LABEL[after.severity] : null,
  );
  push("dueDate", day(before.dueDate), day(after.dueDate));
  edited("description", before.description, after.description);
  edited("stepsToReproduce", before.stepsToReproduce, after.stepsToReproduce);
  edited("environment", before.environment, after.environment);
  return out;
}
