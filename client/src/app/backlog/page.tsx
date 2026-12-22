"use client";

import { useCallback, useState } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Plus, X } from "lucide-react";
import Header from "@/components/Header";
import { Loading } from "@/components/PageState";
import TicketFormModal from "@/components/TicketFormModal";
import { btnPrimary, btnSecondary, cardClass, errorMessage, iconBtn, pageClass, sectionTitle } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER } from "@/lib/work-item-meta";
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

  if (isLoading || !data) return <div className={pageClass}><Loading /></div>;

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
      <div className={pageClass}>
        <Header section
          name="Backlog"
          description="Kéo thả ticket giữa các sprint và nhóm ưu tiên để lên kế hoạch."
          buttonComponent={
            <>
              <button className={btnSecondary} onClick={() => setSprintForm({ open: true, sprint: null })}>
                <Plus className="h-4 w-4" aria-hidden /> Tạo sprint
              </button>
              <button className={btnPrimary} onClick={() => setTicketOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden /> Tạo ticket
              </button>
            </>
          }
        />
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-danger-bold/30 bg-danger py-1.5 pl-4 pr-1.5 text-sm text-destructive">
            {error}
            <button className={`${iconBtn} h-8 w-8 text-destructive hover:bg-transparent hover:text-destructive`} onClick={() => setError(null)} aria-label="Đóng thông báo lỗi">
              <X className="h-4 w-4" />
            </button>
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
          <h2 className={sectionTitle}>
            Backlog <span className="text-sm font-normal text-muted-foreground">({data.backlog.length} ticket)</span>
          </h2>
          {PRIORITY_ORDER.map((p) => {
            const group = data.backlog.filter((t) => t.priority === p);
            return (
              <div key={p}>
                <h3 className="mb-1 text-xs font-medium text-muted-foreground">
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
