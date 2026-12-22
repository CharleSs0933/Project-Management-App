"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { inputClass, sectionTitle } from "@/lib/ui";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import TicketDetailView, { DetailSlots } from "./TicketDetailView";
import CommentList from "./CommentList";
import { useGetTicketWbsQuery } from "@/state/wbsApi";

function RelatedWbs({ ticketKey }: { ticketKey: string }) {
  const { data } = useGetTicketWbsQuery(ticketKey);
  return (
    <div className="space-y-2">
      <h3 className={sectionTitle}>Tài liệu WBS liên quan</h3>
      {!data || data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có node WBS nào liên kết tới ticket này.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {data.map((n) => (
            <li key={n.id}>
              <Link href={`/wbs/${n.id}`} className="text-primary hover:underline">
                <span className="mr-2 font-mono text-muted-foreground">{n.code}</span>
                {n.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SprintSelect({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const { data: sprints } = useGetSprintsQuery(["PLANNED", "ACTIVE"]);
  return (
    <select className={`${inputClass} py-1.5`} aria-label="Sprint" value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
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
  related: (key) => <RelatedWbs ticketKey={key} />,
  extraFields: [
    {
      label: "Sprint",
      render: (t, save) =>
        t.type === "EPIC" ? (
          <span className="text-muted-foreground">—</span>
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
