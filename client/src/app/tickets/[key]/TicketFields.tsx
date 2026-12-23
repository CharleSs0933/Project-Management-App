"use client";

import FieldSelect, { FieldOption } from "@/components/FieldSelect";
import InlineEdit from "@/components/InlineEdit";
import TimeAgo from "@/components/TimeAgo";
import UserAvatar from "@/components/UserAvatar";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PRIORITY_ICON,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  SEVERITIES,
  SEVERITY_LABEL,
  STATUS_DOT,
  STATUS_LABEL,
  STATUS_ORDER,
  STATUS_TONE,
  TYPE_ICON,
  TYPE_LABEL,
} from "@/lib/work-item-meta";
import { useGetUsersQuery, UserRef } from "@/state/api";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import { Severity, TicketDetail, TicketInput, TicketType, useGetEpicsQuery } from "@/state/ticketsApi";

type Props = { ticket: TicketDetail; save: (patch: TicketInput) => Promise<boolean> };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid min-h-8 grid-cols-[8rem_minmax(0,1fr)] items-center gap-2">
    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

/** Đổi trạng thái: nút là chính lozenge trạng thái. */
export const StatusSelect = ({ ticket, save }: Props) => (
  <FieldSelect
    label="Trạng thái"
    value={ticket.status}
    options={STATUS_ORDER.map((s) => ({
      value: s,
      label: STATUS_LABEL[s],
      icon: <span className={cn("size-2 rounded-full", STATUS_DOT[s])} aria-hidden />,
    }))}
    onChange={(status) => save({ status })}
    trigger={
      <button
        type="button"
        className={cn(badgeVariants({ variant: STATUS_TONE[ticket.status] }), "h-8 gap-2 rounded-md px-2.5 text-sm hover:opacity-90")}
      />
    }
  />
);

const TicketFields = ({ ticket, save }: Props) => {
  const { data: users } = useGetUsersQuery();
  const { data: epics } = useGetEpicsQuery();
  const { data: sprints } = useGetSprintsQuery(["PLANNED", "ACTIVE"]);

  const people = (selected: UserRef | null, none: string): FieldOption<number | null>[] => [
    { value: null, label: none, icon: <UserAvatar user={null} size={20} /> },
    ...(users ?? [])
      .filter((u) => u.isActive || u.id === selected?.id)
      .map((u) => ({ value: u.id, label: u.displayName, icon: <UserAvatar user={u} size={20} /> })),
  ];
  const types: TicketType[] =
    ticket.type === "SUBTASK" ? ["SUBTASK"] : ticket.type === "EPIC" ? ["EPIC", "STORY", "TASK", "BUG"] : ["STORY", "TASK", "BUG", "EPIC"];

  return (
    <dl className="space-y-1">
      <Row label="Người được giao">
        <FieldSelect
          label="Người được giao"
          value={ticket.assignee?.id ?? null}
          valueLabel={ticket.assignee?.displayName}
          options={people(ticket.assignee, "Chưa giao")}
          onChange={(assigneeId) => save({ assigneeId })}
        />
      </Row>
      <Row label="Người review">
        <FieldSelect
          label="Người review"
          value={ticket.reviewer?.id ?? null}
          valueLabel={ticket.reviewer?.displayName}
          options={people(ticket.reviewer, "Không có")}
          onChange={(reviewerId) => save({ reviewerId })}
        />
      </Row>
      <Row label="Loại">
        <FieldSelect
          label="Loại"
          value={ticket.type}
          options={types.map((t) => {
            const { Icon, color } = TYPE_ICON[t];
            return { value: t, label: TYPE_LABEL[t], icon: <Icon className={color} aria-hidden /> };
          })}
          onChange={(type) => save({ type })}
        />
      </Row>
      <Row label="Độ ưu tiên">
        <FieldSelect
          label="Độ ưu tiên"
          value={ticket.priority}
          options={PRIORITY_ORDER.map((p) => {
            const { Icon, color } = PRIORITY_ICON[p];
            return { value: p, label: PRIORITY_LABEL[p], icon: <Icon className={color} aria-hidden /> };
          })}
          onChange={(priority) => save({ priority })}
        />
      </Row>
      {ticket.type === "BUG" && (
        <Row label="Mức nghiêm trọng">
          <FieldSelect<Severity | null>
            label="Mức độ nghiêm trọng"
            value={ticket.severity}
            options={[{ value: null, label: "Không có" }, ...SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABEL[s] }))]}
            onChange={(severity) => save({ severity })}
          />
        </Row>
      )}
      {["STORY", "TASK", "BUG"].includes(ticket.type) && (
        <Row label="Epic">
          <FieldSelect<number | null>
            label="Epic"
            value={ticket.epicId}
            valueLabel={ticket.epicKey}
            options={[
              { value: null, label: "Không có" },
              ...(epics ?? []).map((e) => ({ value: e.id, label: `${e.key} · ${e.title}` })),
            ]}
            onChange={(epicId) => save({ epicId })}
          />
        </Row>
      )}
      <Row label="Sprint">
        {ticket.type === "EPIC" ? (
          <span className="px-2 text-sm text-muted-foreground">Không có</span>
        ) : ticket.type === "SUBTASK" ? (
          <span className="px-2 text-sm">{ticket.sprintName ?? "Backlog"} (theo ticket cha)</span>
        ) : (
          <FieldSelect<number | null>
            label="Sprint"
            value={ticket.sprintId}
            valueLabel={ticket.sprintName}
            options={[
              { value: null, label: "Backlog" },
              ...(sprints ?? []).map((s) => ({ value: s.id, label: s.state === "ACTIVE" ? `${s.name} (đang chạy)` : s.name })),
            ]}
            onChange={(sprintId) => save({ sprintId })}
          />
        )}
      </Row>
      <Row label="Story point">
        <InlineEdit
          label="Story point"
          className="h-8 text-sm"
          type="number"
          min={0}
          allowEmpty
          placeholder="Không có"
          value={ticket.storyPoints?.toString() ?? ""}
          onSave={(v) => save({ storyPoints: v === "" ? null : Number(v) })}
        />
      </Row>
      <Row label="Hạn">
        <InlineEdit
          label="Hạn"
          className={cn("h-8 text-sm", !ticket.dueDate && "text-muted-foreground")}
          type="date"
          allowEmpty
          value={ticket.dueDate?.slice(0, 10) ?? ""}
          onSave={(v) => save({ dueDate: v || null })}
        />
      </Row>
      <Row label="Người tạo">
        <span className="flex items-center gap-2 px-2 text-sm">
          <UserAvatar user={ticket.reporter} size={20} /> <span className="truncate">{ticket.reporter.displayName}</span>
        </span>
      </Row>
      <Row label="Ngày tạo">
        <TimeAgo date={ticket.createdAt} className="px-2 text-sm" />
      </Row>
      <Row label="Cập nhật">
        <TimeAgo date={ticket.updatedAt} className="px-2 text-sm" />
      </Row>
    </dl>
  );
};

export default TicketFields;
