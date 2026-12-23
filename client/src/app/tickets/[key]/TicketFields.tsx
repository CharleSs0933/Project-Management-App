"use client";

import FieldRow from "@/components/FieldRow";
import FieldSelect from "@/components/FieldSelect";
import InlineEdit from "@/components/InlineEdit";
import TimeAgo from "@/components/TimeAgo";
import UserAvatar from "@/components/UserAvatar";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { epicOptions, personOptions, priorityOptions, severityOptions, statusOptions, typeOptions } from "@/lib/ticket-options";
import { STATUS_TONE } from "@/lib/work-item-meta";
import { useGetUsersQuery } from "@/state/api";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import { TicketDetail, TicketInput, TicketType, useGetEpicsQuery } from "@/state/ticketsApi";

type Props = { ticket: TicketDetail; save: (patch: TicketInput) => Promise<boolean> };

/** Đổi trạng thái: nút là chính lozenge trạng thái. */
export const StatusSelect = ({ ticket, save }: Props) => (
  <FieldSelect
    label="Trạng thái"
    value={ticket.status}
    options={statusOptions}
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

  const types: TicketType[] =
    ticket.type === "SUBTASK" ? ["SUBTASK"] : ticket.type === "EPIC" ? ["EPIC", "STORY", "TASK", "BUG"] : ["STORY", "TASK", "BUG", "EPIC"];

  return (
    <dl className="space-y-1">
      <FieldRow label="Người được giao">
        <FieldSelect
          label="Người được giao"
          value={ticket.assignee?.id ?? null}
          valueLabel={ticket.assignee?.displayName}
          options={personOptions(users, "Chưa giao", ticket.assignee?.id)}
          onChange={(assigneeId) => save({ assigneeId })}
        />
      </FieldRow>
      <FieldRow label="Người review">
        <FieldSelect
          label="Người review"
          value={ticket.reviewer?.id ?? null}
          valueLabel={ticket.reviewer?.displayName}
          options={personOptions(users, "Không có", ticket.reviewer?.id)}
          onChange={(reviewerId) => save({ reviewerId })}
        />
      </FieldRow>
      <FieldRow label="Loại">
        <FieldSelect
          label="Loại"
          value={ticket.type}
          options={typeOptions(types)}
          onChange={(type) => save({ type })}
        />
      </FieldRow>
      <FieldRow label="Độ ưu tiên">
        <FieldSelect
          label="Độ ưu tiên"
          value={ticket.priority}
          options={priorityOptions}
          onChange={(priority) => save({ priority })}
        />
      </FieldRow>
      {ticket.type === "BUG" && (
        <FieldRow label="Mức nghiêm trọng">
          <FieldSelect
            label="Mức độ nghiêm trọng"
            value={ticket.severity}
            options={severityOptions}
            onChange={(severity) => save({ severity })}
          />
        </FieldRow>
      )}
      {["STORY", "TASK", "BUG"].includes(ticket.type) && (
        <FieldRow label="Epic">
          <FieldSelect
            label="Epic"
            value={ticket.epicId}
            valueLabel={ticket.epicKey}
            options={epicOptions(epics)}
            onChange={(epicId) => save({ epicId })}
          />
        </FieldRow>
      )}
      <FieldRow label="Sprint">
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
      </FieldRow>
      <FieldRow label="Story point">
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
      </FieldRow>
      <FieldRow label="Hạn">
        <InlineEdit
          label="Hạn"
          className={cn("h-8 text-sm", !ticket.dueDate && "text-muted-foreground")}
          type="date"
          allowEmpty
          value={ticket.dueDate?.slice(0, 10) ?? ""}
          onSave={(v) => save({ dueDate: v || null })}
        />
      </FieldRow>
      <FieldRow label="Người tạo">
        <span className="flex items-center gap-2 px-2 text-sm">
          <UserAvatar user={ticket.reporter} size={20} /> <span className="truncate">{ticket.reporter.displayName}</span>
        </span>
      </FieldRow>
      <FieldRow label="Ngày tạo">
        <TimeAgo date={ticket.createdAt} className="px-2 text-sm" />
      </FieldRow>
      <FieldRow label="Cập nhật">
        <TimeAgo date={ticket.updatedAt} className="px-2 text-sm" />
      </FieldRow>
    </dl>
  );
};

export default TicketFields;
