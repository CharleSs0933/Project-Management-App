"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import FieldSelect from "@/components/FieldSelect";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { errorMessage, errorText } from "@/lib/ui";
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
  const [moveTo, setMoveTo] = useState<number | "backlog" | "new">("backlog");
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
      await complete({ id: sprint.id, moveTo }).unwrap();
      onClose();
      toast.success(`Đã hoàn thành ${sprint.name}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      name={`Hoàn thành ${sprint.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? "Đang hoàn thành…" : "Hoàn thành sprint"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        {moving.length === 0 ? (
          <p>Mọi ticket trong sprint đã Done.</p>
        ) : (
          <>
            <p>
              <strong>{moving.length}</strong> ticket chưa Done sẽ được chuyển (kèm sub-task):
            </p>
            <ul className="max-h-40 list-disc overflow-y-auto rounded-md border border-border py-2 pr-3 pl-8">
              {moving.map((t) => (
                <li key={t.id}>
                  {t.key} · {t.title}
                </li>
              ))}
            </ul>
            <FormField label="Chuyển tới">
              {(c) => (
                <FieldSelect<number | "backlog" | "new">
                  {...c}
                  bordered
                  label="Chuyển tới"
                  value={moveTo}
                  options={[
                    { value: "backlog", label: "Backlog" },
                    ...planned.map((p) => ({ value: p.id, label: p.name })),
                    { value: "new", label: "Tạo sprint mới" },
                  ]}
                  onChange={setMoveTo}
                />
              )}
            </FormField>
          </>
        )}
        {warnings.length > 0 && (
          <div className="rounded-md bg-warning px-3 py-2 text-warning-foreground">
            Các ticket đã Done nhưng còn sub-task chưa xong sẽ ở lại sprint này:{" "}
            {warnings.map((t) => t.key).join(", ")}
          </div>
        )}
        {error && <p role="alert" className={errorText}>{error}</p>}
      </div>
    </Modal>
  );
};

export default CompleteSprintModal;
