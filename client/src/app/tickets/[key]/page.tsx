"use client";

import { useParams } from "next/navigation";
import { inputClass } from "@/lib/ui";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import TicketDetailView, { DetailSlots } from "./TicketDetailView";
import CommentList from "./CommentList";

function SprintSelect({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const { data: sprints } = useGetSprintsQuery(["PLANNED", "ACTIVE"]);
  return (
    <select className={`${inputClass} py-1`} value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">Backlog</option>
      {sprints?.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
          {s.state === "ACTIVE" ? " (đang chạy)" : ""}
        </option>
      ))}
    </select>
  );
}

const slots: DetailSlots = {
  comments: (key) => <CommentList ticketKey={key} />,
  extraFields: [
    {
      label: "Sprint",
      render: (t, save) =>
        t.type === "EPIC" ? (
          <span className="text-gray-500">—</span>
        ) : t.type === "SUBTASK" ? (
          <span>{t.sprintName ?? "Backlog"} (theo ticket cha)</span>
        ) : (
          <SprintSelect value={t.sprintId} onChange={(sprintId) => save({ sprintId })} />
        ),
    },
  ],
};

export default function TicketPage() {
  const { key } = useParams<{ key: string }>();
  return <TicketDetailView ticketKey={decodeURIComponent(key)} slots={slots} />;
}
