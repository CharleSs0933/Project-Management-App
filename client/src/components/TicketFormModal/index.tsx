"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import FieldSelect from "@/components/FieldSelect";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/hooks/use-confirm";
import { epicOptions, personOptions, priorityOptions, severityOptions, typeOptions } from "@/lib/ticket-options";
import { errorMessage, errorText } from "@/lib/ui";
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
};

const CREATABLE: TicketType[] = ["STORY", "TASK", "BUG", "EPIC", "SUBTASK"];

const empty = (d?: TicketInput) => ({
  type: d?.type ?? ("STORY" as TicketType),
  title: "",
  description: "",
  priority: d?.priority ?? ("MEDIUM" as Priority),
  storyPoints: "",
  epicId: d?.epicId ?? null,
  parentId: d?.parentId ?? null,
  assigneeId: null as number | null,
  reviewerId: null as number | null,
  severity: null as Severity | null,
  stepsToReproduce: "",
  environment: "",
  dueDate: "",
});

const TicketFormModal = ({ isOpen, onClose, defaults }: Props) => {
  const router = useRouter();
  const [form, setForm] = useState(empty(defaults));
  const [initial, setInitial] = useState(form);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [confirmDialog, confirm] = useConfirm();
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
    if (!isOpen) return;
    const blank = empty(defaultsRef.current);
    setForm(blank);
    setInitial(blank);
    setTitleError(null);
    setError(null);
  }, [isOpen]);

  const patch = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));

  const close = async () => {
    const dirty = JSON.stringify(form) !== JSON.stringify(initial);
    const discard = {
      title: "Bỏ ticket đang tạo?",
      description: "Nội dung bạn đã nhập sẽ mất.",
      action: "Bỏ nội dung",
      cancel: "Viết tiếp",
    };
    if (dirty && !(await confirm(discard))) return;
    onClose();
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Form nằm trong portal nhưng sự kiện submit của React vẫn nổi lên form cha (nếu có).
    e.stopPropagation();
    setError(null);
    if (!form.title.trim()) {
      setTitleError("Nhập tiêu đề ticket.");
      (e.currentTarget.elements.namedItem("title") as HTMLInputElement).focus();
      return;
    }
    const body: TicketInput = {
      type: form.type,
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      storyPoints: form.storyPoints === "" ? null : Number(form.storyPoints),
      assigneeId: form.assigneeId,
      reviewerId: form.reviewerId,
      dueDate: form.dueDate || null,
    };
    if (form.type === "SUBTASK") body.parentId = form.parentId;
    if (["STORY", "TASK", "BUG"].includes(form.type)) body.epicId = form.epicId;
    if (form.type === "BUG") {
      body.severity = form.severity;
      body.stepsToReproduce = form.stepsToReproduce || null;
      body.environment = form.environment || null;
    }
    try {
      const t = await createTicket(body).unwrap();
      onClose();
      toast.success(`Đã tạo ${t.key}`, { action: { label: "Xem", onClick: () => router.push(`/tickets/${t.key}`) } });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      name="Tạo ticket"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Hủy
          </Button>
          <Button type="submit" form="ticket-form" disabled={isLoading}>
            {isLoading ? "Đang tạo…" : "Tạo ticket"}
          </Button>
        </>
      }
    >
      <form id="ticket-form" className="space-y-4" onSubmit={submit}>
        <FormField label="Loại">
          {(c) => <FieldSelect {...c} bordered label="Loại" value={form.type} options={typeOptions(CREATABLE)} onChange={(type) => patch({ type })} />}
        </FormField>
        <FormField label="Tiêu đề" required error={titleError}>
          {(c) => (
            <Input
              {...c}
              name="title"
              value={form.title}
              maxLength={200}
              autoFocus
              aria-required
              onChange={(e) => {
                patch({ title: e.target.value });
                setTitleError(null);
              }}
            />
          )}
        </FormField>
        <FormField label="Mô tả" hint="Viết được Markdown.">
          {(c) => <Textarea {...c} className="min-h-24" value={form.description} onChange={(e) => patch({ description: e.target.value })} />}
        </FormField>
        {form.type === "BUG" && (
          <>
            <FormField label="Mức độ nghiêm trọng">
              {(c) => (
                <FieldSelect {...c} bordered label="Mức độ nghiêm trọng" value={form.severity} options={severityOptions} onChange={(severity) => patch({ severity })} />
              )}
            </FormField>
            <FormField label="Các bước tái hiện">
              {(c) => <Textarea {...c} value={form.stepsToReproduce} onChange={(e) => patch({ stepsToReproduce: e.target.value })} />}
            </FormField>
            <FormField label="Môi trường">
              {(c) => <Input {...c} value={form.environment} onChange={(e) => patch({ environment: e.target.value })} />}
            </FormField>
          </>
        )}
        {form.type === "SUBTASK" && (
          <FormField label="Ticket cha">
            {(c) => (
              <FieldSelect<number | null>
                {...c}
                bordered
                label="Ticket cha"
                value={form.parentId}
                valueLabel={parents ? null : "Đang tải…"}
                options={[{ value: null, label: "Chưa chọn" }, ...(parents ?? []).map((p) => ({ value: p.id, label: `${p.key} · ${p.title}` }))]}
                onChange={(parentId) => patch({ parentId })}
              />
            )}
          </FormField>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Người được giao">
            {(c) => (
              <FieldSelect {...c} bordered label="Người được giao" value={form.assigneeId} options={personOptions(users, "Chưa giao")} onChange={(assigneeId) => patch({ assigneeId })} />
            )}
          </FormField>
          <FormField label="Người review">
            {(c) => (
              <FieldSelect {...c} bordered label="Người review" value={form.reviewerId} options={personOptions(users, "Không có")} onChange={(reviewerId) => patch({ reviewerId })} />
            )}
          </FormField>
          <FormField label="Độ ưu tiên">
            {(c) => <FieldSelect {...c} bordered label="Độ ưu tiên" value={form.priority} options={priorityOptions} onChange={(priority) => patch({ priority })} />}
          </FormField>
          {["STORY", "TASK", "BUG"].includes(form.type) && (
            <FormField label="Epic">
              {(c) => <FieldSelect {...c} bordered label="Epic" value={form.epicId} options={epicOptions(epics)} onChange={(epicId) => patch({ epicId })} />}
            </FormField>
          )}
          <FormField label="Story point">
            {(c) => <Input {...c} type="number" min={0} value={form.storyPoints} onChange={(e) => patch({ storyPoints: e.target.value })} />}
          </FormField>
          <FormField label="Hạn">
            {(c) => <Input {...c} type="date" value={form.dueDate} onChange={(e) => patch({ dueDate: e.target.value })} />}
          </FormField>
        </div>
        {error && (
          <p role="alert" className={errorText}>
            {error}
          </p>
        )}
      </form>
      {confirmDialog}
    </Modal>
  );
};

export default TicketFormModal;
