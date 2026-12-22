"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import Markdown from "@/components/Markdown";
import { Loading } from "@/components/PageState";
import ProgressBar from "@/components/ProgressBar";
import TicketFormModal from "@/components/TicketFormModal";
import UserAvatar from "@/components/UserAvatar";
import { PriorityBadge, StatusBadge, TypeBadge } from "@/components/TicketBadges";
import { btnDanger, btnLink, btnPrimary, btnSecondary, cardClass, errorMessage, errorText, inputClass, sectionTitle } from "@/lib/ui";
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
        <h3 className={sectionTitle}>{label}</h3>
        {!editing && (
          <button className={btnLink} onClick={() => setEditing(true)}>
            Sửa
          </button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea className={inputClass} rows={6} value={draft} aria-label={label} onChange={(e) => setDraft(e.target.value)} />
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
        markdown ? <Markdown>{value}</Markdown> : <p className="whitespace-pre-wrap text-sm">{value}</p>
      ) : (
        <p className="text-sm text-muted">Chưa có</p>
      )}
    </div>
  );
}

function TitleEditor({ ticket, save }: { ticket: TicketDetail; save: (p: TicketInput) => Promise<void> }) {
  const [title, setTitle] = useState(ticket.title);
  useEffect(() => setTitle(ticket.title), [ticket.title]);
  return (
    <input
      aria-label="Tiêu đề ticket"
      className="-mx-2 w-[calc(100%+1rem)] rounded-md border border-transparent bg-transparent px-2 py-1 text-2xl font-semibold tracking-tight text-ink transition-colors hover:border-line-strong focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30"
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => title.trim() && title !== ticket.title && save({ title })}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    />
  );
}

function TicketRows({ tickets }: { tickets: { key: string; title: string; type: TicketDetail["type"]; status: TicketDetail["status"]; priority: TicketDetail["priority"]; assignee: TicketDetail["assignee"] }[] }) {
  if (!tickets.length) return <p className="text-sm text-muted">Chưa có</p>;
  return (
    <ul className="divide-y divide-line">
      {tickets.map((t) => (
        <li key={t.key} className="flex items-center gap-2 py-2.5 text-sm">
          <TypeBadge type={t.type} />
          <Link href={`/tickets/${t.key}`} className="font-medium text-link hover:underline">
            {t.key}
          </Link>
          <span className="min-w-0 flex-1 truncate">{t.title}</span>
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
      <h3 className={sectionTitle}>Ticket trong epic</h3>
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

  if (isLoading) return <div className="p-4 sm:p-6 lg:p-8"><Loading /></div>;
  if (error || !ticket) return <div className="p-4 text-danger sm:p-6 lg:p-8">{errorMessage(error) || "Không tìm thấy ticket"}</div>;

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
    <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:p-8">
      <div className="space-y-6">
        <div className={cardClass}>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <TypeBadge type={ticket.type} />
            <span className="font-semibold text-ink-2">{ticket.key}</span>
            {ticket.parentKey && (
              <span>
                · thuộc{" "}
                <Link className="text-link hover:underline" href={`/tickets/${ticket.parentKey}`}>
                  {ticket.parentKey}
                </Link>
              </span>
            )}
            {ticket.epicKey && (
              <span>
                · epic{" "}
                <Link className="text-link hover:underline" href={`/tickets/${ticket.epicKey}`}>
                  {ticket.epicKey}
                </Link>
              </span>
            )}
          </div>
          <TitleEditor ticket={ticket} save={save} />
          {msg && <p role="alert" className={`${errorText} mt-2`}>{msg}</p>}
          <div className="mt-5">
            <EditableBlock label="Mô tả" value={ticket.description} markdown onSave={(v) => save({ description: v })} />
          </div>
          <div className="mt-6 border-t border-line pt-5">
            <TicketAttachments ticketKey={ticket.key} items={ticket.attachments} />
          </div>
        </div>

        {ticket.type === "BUG" && (
          <div className={`${cardClass} space-y-5 border-l-4 border-l-red-500`}>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className={sectionTitle}>Mức độ nghiêm trọng</h3>
              <select
                className={`${inputClass} max-w-[180px] py-1.5`}
                aria-label="Mức độ nghiêm trọng"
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
              <h3 className={sectionTitle}>Sub-task ({ticket.subtasks.length})</h3>
              <button className={btnLink} onClick={() => setSubOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden /> Thêm sub-task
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
          <div className="mb-5 flex gap-5 border-b border-line" role="tablist">
            {(["comments", "history"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-1 pb-2.5 text-sm font-medium transition-colors ${
                  tab === t ? "border-primary text-link" : "border-transparent text-muted hover:text-ink"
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
            <p className="text-sm text-muted">Sắp có</p>
          )}
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20">
        <div className={cardClass}>
          <h2 className={`${sectionTitle} mb-4`}>Chi tiết</h2>
          <TicketFields key={ticket.updatedAt} ticket={ticket} extra={slots?.extraFields} />
        </div>
        <button className={`${btnDanger} w-full`} onClick={remove}>
          Xóa ticket
        </button>
      </aside>

      <TicketFormModal
        isOpen={subOpen}
        onClose={() => setSubOpen(false)}
        defaults={{ type: "SUBTASK", parentId: ticket.id }}
      />
    </div>
  );
};

export default TicketDetailView;
