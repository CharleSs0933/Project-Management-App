"use client";

import { format } from "date-fns";
import { btnPrimary, btnSecondary, cardClass, sectionTitle } from "@/lib/ui";
import type { SprintWithTickets } from "@/state/sprintsApi";
import Lane from "./Lane";

type Props = {
  sprint: SprintWithTickets;
  hasActive: boolean;
  onStart: () => void;
  onComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onError: (msg: string) => void;
};

const SprintBlock = ({ sprint, hasActive, onStart, onComplete, onEdit, onDelete, onError }: Props) => {
  const points = sprint.tickets.reduce((s, t) => s + (t.storyPoints ?? 0), 0);
  return (
    <section className={`${cardClass} space-y-3 ${sprint.state === "ACTIVE" ? "border-l-4 border-l-primary" : ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className={sectionTitle}>{sprint.name}</h2>
        {sprint.state === "ACTIVE" && (
          <span className="rounded-md bg-success px-1.5 py-0.5 text-xs font-medium text-success-foreground ring-1 ring-inset ring-success-bold/25">Đang chạy</span>
        )}
        <span className="text-sm text-muted-foreground">
          {format(new Date(sprint.startDate), "dd/MM")} – {format(new Date(sprint.endDate), "dd/MM/yyyy")} ·{" "}
          {sprint.tickets.length} ticket · {points} point
        </span>
        <div className="ml-auto flex gap-2">
          {sprint.state === "PLANNED" && (
            <button
              className={btnPrimary}
              onClick={onStart}
              disabled={hasActive}
              title={hasActive ? "Đã có sprint đang chạy" : undefined}
            >
              Start
            </button>
          )}
          {sprint.state === "ACTIVE" && (
            <button className={btnPrimary} onClick={onComplete}>
              Complete
            </button>
          )}
          <button className={btnSecondary} onClick={onEdit}>
            Sửa
          </button>
          {sprint.state === "PLANNED" && (
            <button className={btnSecondary} onClick={onDelete}>
              Xóa
            </button>
          )}
        </div>
      </div>
      {sprint.goal && <p className="text-sm text-muted-foreground">Mục tiêu: {sprint.goal}</p>}
      <Lane tickets={sprint.tickets} sprintId={sprint.id} emptyText="Kéo ticket vào đây" onError={onError} />
    </section>
  );
};

export default SprintBlock;
