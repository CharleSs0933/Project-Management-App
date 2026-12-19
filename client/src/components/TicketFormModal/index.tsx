"use client";

import { useEffect, useRef, useState } from "react";
import Modal from "@/components/Modal";
import { btnPrimary, errorMessage, inputClass, labelClass } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER, SEVERITIES, SEVERITY_LABEL, TYPE_LABEL } from "@/lib/labels";
import { useGetUsersQuery } from "@/state/api";
import {
  Priority,
  Severity,
  TicketInput,
  TicketType,
  useCreateTicketMutation,
  useGetEpicsQuery,
  useGetTicketsQuery,
} from "@/state/ticketsApi";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  defaults?: TicketInput;
  onCreated?: (key: string) => void;
};

const CREATABLE: TicketType[] = ["STORY", "TASK", "BUG", "EPIC", "SUBTASK"];

const empty = (d?: TicketInput) => ({
  type: d?.type ?? ("STORY" as TicketType),
  title: "",
  description: "",
  priority: d?.priority ?? ("MEDIUM" as Priority),
  storyPoints: "",
  epicId: d?.epicId ? String(d.epicId) : "",
  parentId: d?.parentId ? String(d.parentId) : "",
  assigneeId: "",
  reviewerId: "",
  severity: "" as Severity | "",
  stepsToReproduce: "",
  environment: "",
  dueDate: "",
});

const TicketFormModal = ({ isOpen, onClose, defaults, onCreated }: Props) => {
  const [form, setForm] = useState(empty(defaults));
  const [error, setError] = useState<string | null>(null);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const { data: users } = useGetUsersQuery();
  const { data: epics } = useGetEpicsQuery();
  const { data: parents } = useGetTicketsQuery(
    { type: ["STORY", "TASK", "BUG"] },
    { skip: !isOpen || form.type !== "SUBTASK" },
  );

  // Chỉ đặt lại form khi modal vừa mở (defaults thường là object inline, đổi mỗi lần render).
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;
  useEffect(() => {
    if (isOpen) {
      setForm(empty(defaultsRef.current));
      setError(null);
    }
  }, [isOpen]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const body: TicketInput = {
      type: form.type,
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      storyPoints: form.storyPoints === "" ? null : Number(form.storyPoints),
      assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
      reviewerId: form.reviewerId ? Number(form.reviewerId) : null,
      dueDate: form.dueDate || null,
    };
    if (form.type === "SUBTASK") body.parentId = form.parentId ? Number(form.parentId) : null;
    if (["STORY", "TASK", "BUG"].includes(form.type)) body.epicId = form.epicId ? Number(form.epicId) : null;
    if (form.type === "BUG") {
      body.severity = form.severity || null;
      body.stepsToReproduce = form.stepsToReproduce || null;
      body.environment = form.environment || null;
    }
    try {
      const t = await createTicket(body).unwrap();
      onClose();
      onCreated?.(t.key);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const label = labelClass;

  return (
    <Modal isOpen={isOpen} onClose={onClose} name="Tạo ticket">
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={label}>
            Loại
            <select className={`${inputClass} mt-1`} value={form.type} onChange={set("type")}>
              {CREATABLE.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Độ ưu tiên
            <select className={`${inputClass} mt-1`} value={form.priority} onChange={set("priority")}>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={label}>
          Tiêu đề
          <input className={`${inputClass} mt-1`} value={form.title} onChange={set("title")} autoFocus />
        </label>
        <label className={label}>
          Mô tả (Markdown)
          <textarea className={`${inputClass} mt-1`} rows={4} value={form.description} onChange={set("description")} />
        </label>
        {form.type === "SUBTASK" && (
          <label className={label}>
            Ticket cha
            <select className={`${inputClass} mt-1`} value={form.parentId} onChange={set("parentId")}>
              <option value="">— Chọn —</option>
              {parents?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} · {p.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {["STORY", "TASK", "BUG"].includes(form.type) && (
          <label className={label}>
            Epic
            <select className={`${inputClass} mt-1`} value={form.epicId} onChange={set("epicId")}>
              <option value="">— Không —</option>
              {epics?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.key} · {e.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={label}>
            Người được giao
            <select className={`${inputClass} mt-1`} value={form.assigneeId} onChange={set("assigneeId")}>
              <option value="">— Chưa giao —</option>
              {users
                ?.filter((u) => u.isActive)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
            </select>
          </label>
          <label className={label}>
            Người review
            <select className={`${inputClass} mt-1`} value={form.reviewerId} onChange={set("reviewerId")}>
              <option value="">— Chưa chọn —</option>
              {users
                ?.filter((u) => u.isActive)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
            </select>
          </label>
          <label className={label}>
            Story point
            <input className={`${inputClass} mt-1`} type="number" min={0} value={form.storyPoints} onChange={set("storyPoints")} />
          </label>
          <label className={label}>
            Hạn
            <input className={`${inputClass} mt-1`} type="date" value={form.dueDate} onChange={set("dueDate")} />
          </label>
        </div>
        {form.type === "BUG" && (
          <fieldset className="space-y-3 rounded-lg border border-danger/30 bg-danger-soft/40 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-danger">Thông tin bug</legend>
            <label className={label}>
              Mức độ nghiêm trọng
              <select className={`${inputClass} mt-1`} value={form.severity} onChange={set("severity")}>
                <option value="">— Chọn —</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {SEVERITY_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Các bước tái hiện
              <textarea className={`${inputClass} mt-1`} rows={3} value={form.stepsToReproduce} onChange={set("stepsToReproduce")} />
            </label>
            <label className={label}>
              Môi trường
              <input className={`${inputClass} mt-1`} value={form.environment} onChange={set("environment")} />
            </label>
          </fieldset>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={isLoading || !form.title.trim()}>
          Tạo ticket
        </button>
      </form>
    </Modal>
  );
};

export default TicketFormModal;
