"use client";

import { useEffect, useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { btnPrimary, errorMessage, inputClass } from "@/lib/ui";
import { Sprint, SprintWithTickets, useCompleteSprintMutation } from "@/state/sprintsApi";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  sprint: SprintWithTickets | null;
  /** Ticket của sprint, gồm cả sub-task (từ /sprints/active). */
  allTickets: SprintWithTickets["tickets"];
  planned: Sprint[];
};

const CompleteSprintModal = ({ isOpen, onClose, sprint, allTickets, planned }: Props) => {
  const [complete, { isLoading }] = useCompleteSprintMutation();
  const [moveTo, setMoveTo] = useState<string>("backlog");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMoveTo("backlog");
      setError(null);
    }
  }, [isOpen]);

  const { moving, warnings } = useMemo(() => {
    const parents = allTickets.filter((t) => t.type !== "SUBTASK" && t.type !== "EPIC");
    const subsOf = (id: number) => allTickets.filter((t) => t.parentId === id);
    return {
      moving: parents.filter((t) => t.status !== "DONE"),
      warnings: parents.filter((t) => t.status === "DONE" && subsOf(t.id).some((s) => s.status !== "DONE")),
    };
  }, [allTickets]);

  if (!sprint) return null;

  const submit = async () => {
    try {
      await complete({ id: sprint.id, moveTo: moveTo === "backlog" || moveTo === "new" ? moveTo : Number(moveTo) }).unwrap();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} name={`Hoàn thành ${sprint.name}`}>
      <div className="space-y-4 text-sm">
        {moving.length === 0 ? (
          <p>Mọi ticket trong sprint đã Done.</p>
        ) : (
          <>
            <p>
              <strong>{moving.length}</strong> ticket chưa Done sẽ được chuyển (kèm sub-task):
            </p>
            <ul className="max-h-40 list-disc overflow-y-auto rounded-lg border border-border bg-background py-2 pl-8 pr-3">
              {moving.map((t) => (
                <li key={t.id}>
                  {t.key} · {t.title}
                </li>
              ))}
            </ul>
            <label className="block font-medium text-muted-foreground">
              Chuyển tới
              <select className={`${inputClass} mt-1`} value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                <option value="backlog">Backlog</option>
                {planned.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="new">Tạo sprint mới</option>
              </select>
            </label>
          </>
        )}
        {warnings.length > 0 && (
          <div className="rounded-lg border border-warning-bold/30 bg-warning px-3 py-2 text-warning-foreground">
            Các ticket đã Done nhưng còn sub-task chưa xong sẽ ở lại sprint này:{" "}
            {warnings.map((t) => t.key).join(", ")}
          </div>
        )}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <button className={`${btnPrimary} w-full`} onClick={submit} disabled={isLoading}>
          Hoàn thành sprint
        </button>
      </div>
    </Modal>
  );
};

export default CompleteSprintModal;
