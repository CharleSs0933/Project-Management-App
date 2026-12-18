"use client";

import { useCallback, useState } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Header from "@/components/Header";
import TicketFormModal from "@/components/TicketFormModal";
import { btnPrimary, btnSecondary, cardClass, errorMessage } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER } from "@/lib/labels";
import {
  Sprint,
  useDeleteSprintMutation,
  useGetActiveSprintQuery,
  useGetBacklogQuery,
  useStartSprintMutation,
} from "@/state/sprintsApi";
import Lane from "./Lane";
import SprintBlock from "./SprintBlock";
import SprintFormModal from "./SprintFormModal";
import CompleteSprintModal from "./CompleteSprintModal";

export default function BacklogPage() {
  const { data, isLoading } = useGetBacklogQuery();
  const { data: active } = useGetActiveSprintQuery();
  const [startSprint] = useStartSprintMutation();
  const [deleteSprint] = useDeleteSprintMutation();
  const [error, setError] = useState<string | null>(null);
  const [sprintForm, setSprintForm] = useState<{ open: boolean; sprint: Sprint | null }>({ open: false, sprint: null });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const onError = useCallback((m: string) => setError(m), []);

  if (isLoading || !data) return <div className="p-8">Đang tải...</div>;

  const hasActive = data.sprints.some((s) => s.state === "ACTIVE");
  const planned = data.sprints.filter((s) => s.state === "PLANNED");

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="space-y-4 p-8">
        <Header
          name="Backlog"
          buttonComponent={
            <div className="flex gap-2">
              <button className={btnSecondary} onClick={() => setSprintForm({ open: true, sprint: null })}>
                Tạo sprint
              </button>
              <button className={btnPrimary} onClick={() => setTicketOpen(true)}>
                Tạo ticket
              </button>
            </div>
          }
        />
        {error && (
          <div className="flex items-center justify-between rounded bg-red-50 p-3 text-sm text-red-700">
            {error}
            <button onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {data.sprints.map((s) => (
          <SprintBlock
            key={s.id}
            sprint={s}
            hasActive={hasActive}
            onStart={() => run(() => startSprint(s.id).unwrap())}
            onComplete={() => setCompleteOpen(true)}
            onEdit={() => setSprintForm({ open: true, sprint: s })}
            onDelete={() => {
              if (window.confirm(`Xóa ${s.name}? Ticket trong sprint sẽ về backlog.`)) {
                run(() => deleteSprint(s.id).unwrap());
              }
            }}
            onError={onError}
          />
        ))}

        <div className={`${cardClass} space-y-4`}>
          <h2 className="text-lg font-semibold">
            Backlog <span className="text-sm font-normal text-gray-500">({data.backlog.length} ticket)</span>
          </h2>
          {PRIORITY_ORDER.map((p) => {
            const group = data.backlog.filter((t) => t.priority === p);
            return (
              <div key={p}>
                <h3 className="mb-1 text-sm font-semibold text-gray-600 dark:text-gray-300">
                  {PRIORITY_LABEL[p]} ({group.length})
                </h3>
                <Lane tickets={group} sprintId={null} priority={p} emptyText="Không có ticket" onError={onError} />
              </div>
            );
          })}
        </div>
      </div>

      <SprintFormModal
        isOpen={sprintForm.open}
        sprint={sprintForm.sprint}
        onClose={() => setSprintForm({ open: false, sprint: null })}
      />
      <CompleteSprintModal
        isOpen={completeOpen}
        onClose={() => setCompleteOpen(false)}
        sprint={active ?? null}
        allTickets={active?.tickets ?? []}
        planned={planned}
      />
      <TicketFormModal isOpen={ticketOpen} onClose={() => setTicketOpen(false)} />
    </DndProvider>
  );
}
