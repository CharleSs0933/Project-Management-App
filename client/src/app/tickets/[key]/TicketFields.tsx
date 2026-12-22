"use client";

import { useState } from "react";
import { format } from "date-fns";
import UserAvatar from "@/components/UserAvatar";
import { errorMessage, inputClass } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL, STATUS_ORDER, TYPE_LABEL } from "@/lib/work-item-meta";
import { useGetUsersQuery } from "@/state/api";
import { TicketDetail, TicketInput, TicketType, useGetEpicsQuery, useUpdateTicketMutation } from "@/state/ticketsApi";

export type ExtraField = { label: string; render: (t: TicketDetail, save: (p: TicketInput) => void) => React.ReactNode };

/** Dùng <label> bao ngoài để trình đọc màn hình gắn nhãn cho ô chọn bên trong. */
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <div>{children}</div>
  </label>
);

const TicketFields = ({ ticket, extra }: { ticket: TicketDetail; extra?: ExtraField[] }) => {
  const [update] = useUpdateTicketMutation();
  const { data: users } = useGetUsersQuery();
  const { data: epics } = useGetEpicsQuery();
  const [error, setError] = useState<string | null>(null);
  const [points, setPoints] = useState<string>(ticket.storyPoints?.toString() ?? "");

  const save = async (patch: TicketInput) => {
    setError(null);
    try {
      await update({ key: ticket.key, patch }).unwrap();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const typeOptions: TicketType[] =
    ticket.type === "SUBTASK" ? ["SUBTASK"] : ticket.type === "EPIC" ? ["EPIC", "STORY", "TASK", "BUG"] : ["STORY", "TASK", "BUG", "EPIC"];
  const sel = `${inputClass} py-1.5`;

  return (
    <div className="space-y-3">
      <Row label="Loại">
        <select className={sel} value={ticket.type} onChange={(e) => save({ type: e.target.value as TicketType })}>
          {typeOptions.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Trạng thái">
        <select className={sel} value={ticket.status} onChange={(e) => save({ status: e.target.value as TicketDetail["status"] })}>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Độ ưu tiên">
        <select className={sel} value={ticket.priority} onChange={(e) => save({ priority: e.target.value as TicketDetail["priority"] })}>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABEL[p]}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Người được giao">
        <select
          className={sel}
          value={ticket.assignee?.id ?? ""}
          onChange={(e) => save({ assigneeId: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">— Chưa giao —</option>
          {users
            ?.filter((u) => u.isActive || u.id === ticket.assignee?.id)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName}
              </option>
            ))}
        </select>
      </Row>
      <Row label="Người review">
        <select
          className={sel}
          value={ticket.reviewer?.id ?? ""}
          onChange={(e) => save({ reviewerId: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">— Chưa chọn —</option>
          {users
            ?.filter((u) => u.isActive || u.id === ticket.reviewer?.id)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName}
              </option>
            ))}
        </select>
      </Row>
      {["STORY", "TASK", "BUG"].includes(ticket.type) && (
        <Row label="Epic">
          <select
            className={sel}
            value={ticket.epicId ?? ""}
            onChange={(e) => save({ epicId: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">— Không —</option>
            {epics?.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.key} · {ep.title}
              </option>
            ))}
          </select>
        </Row>
      )}
      {extra?.map((f) => (
        <Row key={f.label} label={f.label}>
          {f.render(ticket, save)}
        </Row>
      ))}
      <Row label="Story point">
        <input
          className={sel}
          type="number"
          min={0}
          value={points}
          onChange={(e) => setPoints(e.target.value)}
          onBlur={() => {
            const v = points === "" ? null : Number(points);
            if (v !== ticket.storyPoints) save({ storyPoints: v });
          }}
        />
      </Row>
      <Row label="Hạn">
        <input
          className={sel}
          type="date"
          value={ticket.dueDate ? ticket.dueDate.slice(0, 10) : ""}
          onChange={(e) => save({ dueDate: e.target.value || null })}
        />
      </Row>
      <Row label="Người tạo">
        <span className="flex items-center gap-2">
          <UserAvatar user={ticket.reporter} size={22} /> {ticket.reporter.displayName}
        </span>
      </Row>
      <Row label="Ngày tạo">{format(new Date(ticket.createdAt), "HH:mm dd/MM/yyyy")}</Row>
      <Row label="Cập nhật">{format(new Date(ticket.updatedAt), "HH:mm dd/MM/yyyy")}</Row>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
};

export default TicketFields;
