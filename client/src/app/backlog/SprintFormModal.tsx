"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { btnPrimary, errorMessage, inputClass } from "@/lib/ui";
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
    <Modal isOpen={isOpen} onClose={onClose} name={sprint ? "Sửa sprint" : "Tạo sprint"}>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-sm dark:text-gray-200">
          Tên sprint
          <input className={`${inputClass} mt-1`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label className="block text-sm dark:text-gray-200">
          Mục tiêu
          <textarea className={`${inputClass} mt-1`} rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm dark:text-gray-200">
            Ngày bắt đầu
            <input className={`${inputClass} mt-1`} type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="block text-sm dark:text-gray-200">
            Ngày kết thúc
            <input className={`${inputClass} mt-1`} type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className={`${btnPrimary} w-full`} disabled={cState.isLoading || uState.isLoading || !name.trim()}>
          {sprint ? "Lưu" : "Tạo sprint"}
        </button>
      </form>
    </Modal>
  );
};

export default SprintFormModal;
