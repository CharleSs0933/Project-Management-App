"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Markdown from "@/components/Markdown";
import ProgressBar from "@/components/ProgressBar";
import TicketFormModal from "@/components/TicketFormModal";
import UserAvatar from "@/components/UserAvatar";
import { PriorityBadge, StatusBadge, TypeBadge } from "@/components/TicketBadges";
import { btnDanger, btnPrimary, btnSecondary, cardClass, errorMessage, inputClass } from "@/lib/ui";
import { SEVERITIES, SEVERITY_LABEL } from "@/lib/labels";
import {
  Severity,
  TicketDetail,
  TicketInput,
  useDeleteTicketMutation,
  useGetEpicsQuery,
  useGetTicketQuery,
  useGetTicketsQuery,
  useUpdateTicketMutation,
} from "@/state/ticketsApi";
import TicketFields, { ExtraField } from "./TicketFields";
import ActivityList from "./ActivityList";
import TicketAttachments from "./TicketAttachments";

/** Ô văn bản nhiều dòng: xem (Markdown hoặc văn bản thường), bấm Sửa để chỉnh. */
function EditableBlock({
  label,
  value,
  markdown,
  onSave,
}: {
  label: string;
  value: string | null;
  markdown?: boolean;
  onSave: (v: string | null) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  useEffect(() => setDraft(value ?? ""), [value]);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h3 className="font-semibold dark:text-white">{label}</h3>
        {!editing && (
          <button className="text-sm text-blue-primary hover:underline" onClick={() => setEditing(true)}>
            Sửa
          </button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea className={inputClass} rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="flex gap-2">
            <button
              className={btnPrimary}
              onClick={async () => {
                await onSave(draft.trim() ? draft : null);
                setEditing(false);
              }}
            >
              Lưu
            </button>
            <button className={btnSecondary} onClick={() => { setDraft(value ?? ""); setEditing(false); }}>
              Hủy
            </button>
          </div>
        </div>
      ) : value ? (
        markdown ? <Markdown>{value}</Markdown> : <p className="whitespace-pre-wrap text-sm dark:text-gray-200">{value}</p>
      ) : (
        <p className="text-sm text-gray-500">Chưa có</p>
      )}
    </div>
  );
}

function TitleEditor({ ticket, save }: { ticket: TicketDetail; save: (p: TicketInput) => Promise<void> }) {
  const [title, setTitle] = useState(ticket.title);
  useEffect(() => setTitle(ticket.title), [ticket.title]);
  return (
    <input
      className="w-full rounded border border-transparent bg-transparent p-1 text-2xl font-semibold hover:border-gray-300 focus:border-blue-500 focus:outline-none dark:text-white"
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => title.trim() && title !== ticket.title && save({ title })}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    />
  );
}

function TicketRows({ tickets }: { tickets: { key: string; title: string; type: TicketDetail["type"]; status: TicketDetail["status"]; priority: TicketDetail["priority"]; assignee: TicketDetail["assignee"] }[] }) {
  if (!tickets.length) return <p className="text-sm text-gray-500">Chưa có</p>;
  return (
    <ul className="divide-y divide-gray-200 dark:divide-dark-tertiary">
      {tickets.map((t) => (
        <li key={t.key} className="flex items-center gap-2 py-2 text-sm dark:text-gray-200">
          <TypeBadge type={t.type} />
          <Link href={`/tickets/${t.key}`} className="font-medium text-blue-primary hover:underline">
            {t.key}
          </Link>
          <span className="flex-1 truncate">{t.title}</span>
          <PriorityBadge priority={t.priority} />
          <StatusBadge status={t.status} />
          <UserAvatar user={t.assignee} size={22} />
        </li>
      ))}
    </ul>
  );
}

function EpicChildren({ epicId }: { epicId: number }) {
  const { data: children } = useGetTicketsQuery({ epicId });
  const { data: epics } = useGetEpicsQuery();
  const progress = epics?.find((e) => e.id === epicId)?.progress;
  return (
    <div className="space-y-3">
      <h3 className="font-semibold dark:text-white">Ticket trong epic</h3>
      {progress && (
        <div className="grid gap-3 md:grid-cols-2">
          <ProgressBar percent={progress.tickets.percent} label={`Ticket ${progress.tickets.done}/${progress.tickets.total}`} />
          <ProgressBar percent={progress.points.percent} label={`Point ${progress.points.done}/${progress.points.total}`} />
        </div>
      )}
      <TicketRows tickets={children ?? []} />
    </div>
  );
}

export type DetailSlots = {
  extraFields?: ExtraField[];
  comments?: (ticketKey: string) => React.ReactNode;
  related?: (ticketKey: string) => React.ReactNode;
};

const TicketDetailView = ({ ticketKey, slots }: { ticketKey: string; slots?: DetailSlots }) => {
  const router = useRouter();
  const { data: ticket, isLoading, error } = useGetTicketQuery(ticketKey);
  const [update] = useUpdateTicketMutation();
  const [del] = useDeleteTicketMutation();
  const [tab, setTab] = useState<"comments" | "history">("comments");
  const [subOpen, setSubOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (isLoading) return <div className="p-8">Đang tải...</div>;
  if (error || !ticket) return <div className="p-8 text-red-600">{errorMessage(error) || "Không tìm thấy ticket"}</div>;

  const save = async (patch: TicketInput) => {
    setMsg(null);
    try {
      await update({ key: ticket.key, patch }).unwrap();
    } catch (err) {
      setMsg(errorMessage(err));
    }
  };

  const remove = async () => {
    const extra = ticket.subtaskCount ? ` và ${ticket.subtaskCount} sub-task` : "";
    if (!window.confirm(`Xóa ${ticket.key}${extra}?`)) return;
    await del(ticket.key).unwrap();
    router.push("/tickets");
  };

  return (
    <div className="grid grid-cols-1 gap-6 p-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className={cardClass}>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <TypeBadge type={ticket.type} />
            <span className="font-medium">{ticket.key}</span>
            {ticket.parentKey && (
              <span>
                · thuộc{" "}
                <Link className="text-blue-primary hover:underline" href={`/tickets/${ticket.parentKey}`}>
                  {ticket.parentKey}
                </Link>
              </span>
            )}
            {ticket.epicKey && (
              <span>
                · epic{" "}
                <Link className="text-blue-primary hover:underline" href={`/tickets/${ticket.epicKey}`}>
                  {ticket.epicKey}
                </Link>
              </span>
            )}
          </div>
          <TitleEditor ticket={ticket} save={save} />
          {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
          <div className="mt-4">
            <EditableBlock label="Mô tả" value={ticket.description} markdown onSave={(v) => save({ description: v })} />
          </div>
          <div className="mt-4">
            <TicketAttachments ticketKey={ticket.key} items={ticket.attachments} />
          </div>
        </div>

        {ticket.type === "BUG" && (
          <div className={`${cardClass} space-y-4 border-l-4 border-red-400`}>
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">Mức độ nghiêm trọng</h3>
              <select
                className={`${inputClass} max-w-[180px] py-1`}
                value={ticket.severity ?? ""}
                onChange={(e) => save({ severity: (e.target.value || null) as Severity | null })}
              >
                <option value="">— Chưa chọn —</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {SEVERITY_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <EditableBlock label="Các bước tái hiện" value={ticket.stepsToReproduce} onSave={(v) => save({ stepsToReproduce: v })} />
            <EditableBlock label="Môi trường" value={ticket.environment} onSave={(v) => save({ environment: v })} />
          </div>
        )}

        {["STORY", "TASK", "BUG"].includes(ticket.type) && (
          <div className={cardClass}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold">Sub-task ({ticket.subtasks.length})</h3>
              <button className="text-sm text-blue-primary hover:underline" onClick={() => setSubOpen(true)}>
                + Thêm sub-task
              </button>
            </div>
            <TicketRows tickets={ticket.subtasks} />
          </div>
        )}

        {ticket.type === "EPIC" && (
          <div className={cardClass}>
            <EpicChildren epicId={ticket.id} />
          </div>
        )}

        {slots?.related && <div className={cardClass}>{slots.related(ticket.key)}</div>}

        <div className={cardClass}>
          <div className="mb-4 flex gap-4 border-b border-gray-200 dark:border-dark-tertiary">
            {(["comments", "history"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-1 pb-2 text-sm font-medium ${
                  tab === t ? "border-blue-primary text-blue-primary" : "border-transparent text-gray-500"
                }`}
              >
                {t === "comments" ? "Comments" : "Lịch sử"}
              </button>
            ))}
          </div>
          {tab === "history" ? (
            <ActivityList ticketKey={ticket.key} />
          ) : slots?.comments ? (
            slots.comments(ticket.key)
          ) : (
            <p className="text-sm text-gray-500">Sắp có</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className={cardClass}>
          <TicketFields key={ticket.updatedAt} ticket={ticket} extra={slots?.extraFields} />
        </div>
        <button className={`${btnDanger} w-full`} onClick={remove}>
          Xóa ticket
        </button>
      </div>

      <TicketFormModal
        isOpen={subOpen}
        onClose={() => setSubOpen(false)}
        defaults={{ type: "SUBTASK", parentId: ticket.id }}
      />
    </div>
  );
};

export default TicketDetailView;
