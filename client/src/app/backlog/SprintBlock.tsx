"use client";

import { format } from "date-fns";
import { btnPrimary, btnSecondary, cardClass } from "@/lib/ui";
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
    <div className={`${cardClass} space-y-2`}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">{sprint.name}</h2>
        {sprint.state === "ACTIVE" && (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Đang chạy</span>
        )}
        <span className="text-sm text-gray-500">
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
      {sprint.goal && <p className="text-sm text-gray-600 dark:text-gray-300">Mục tiêu: {sprint.goal}</p>}
      <Lane tickets={sprint.tickets} sprintId={sprint.id} emptyText="Kéo ticket vào đây" onError={onError} />
    </div>
  );
};

export default SprintBlock;
