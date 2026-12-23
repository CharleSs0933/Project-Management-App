"use client";

import { useEffect, useState } from "react";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, errorText } from "@/lib/ui";
import { Sprint, useCreateSprintMutation, useUpdateSprintMutation } from "@/state/sprintsApi";

const toDay = (d: Date) => d.toISOString().slice(0, 10);

const SprintFormModal = ({ isOpen, onClose, sprint }: { isOpen: boolean; onClose: () => void; sprint?: Sprint | null }) => {
  const [create, cState] = useCreateSprintMutation();
  const [update, uState] = useUpdateSprintMutation();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const now = new Date();
    setName(sprint?.name ?? "");
    setGoal(sprint?.goal ?? "");
    setStart(sprint ? sprint.startDate.slice(0, 10) : toDay(now));
    setEnd(sprint ? sprint.endDate.slice(0, 10) : toDay(new Date(now.getTime() + 13 * 86_400_000)));
    setError(null);
  }, [isOpen, sprint]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = { name, goal: goal || null, startDate, endDate };
      if (sprint) await update({ id: sprint.id, ...body }).unwrap();
      else await create(body).unwrap();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      name={sprint ? "Sửa sprint" : "Tạo sprint"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="sprint-form" disabled={cState.isLoading || uState.isLoading || !name.trim()}>
            {sprint ? "Lưu sprint" : "Tạo sprint"}
          </Button>
        </>
      }
    >
      <form id="sprint-form" className="space-y-4" onSubmit={submit}>
        <FormField label="Tên sprint" required>
          {(c) => <Input {...c} aria-required value={name} onChange={(e) => setName(e.target.value)} autoFocus />}
        </FormField>
        <FormField label="Mục tiêu">
          {(c) => <Textarea {...c} value={goal} onChange={(e) => setGoal(e.target.value)} />}
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Ngày bắt đầu">
            {(c) => <Input {...c} type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />}
          </FormField>
          <FormField label="Ngày kết thúc">
            {(c) => <Input {...c} type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} />}
          </FormField>
        </div>
        {error && <p role="alert" className={errorText}>{error}</p>}
      </form>
    </Modal>
  );
};

export default SprintFormModal;
