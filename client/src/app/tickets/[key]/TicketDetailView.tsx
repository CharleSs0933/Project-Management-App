"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import Markdown from "@/components/Markdown";
import { Empty, LoadError } from "@/components/PageState";
import ProgressBar from "@/components/ProgressBar";
import TicketFormModal from "@/components/TicketFormModal";
import InlineEdit from "@/components/InlineEdit";
import WorkItemRow from "@/components/WorkItemRow";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/hooks/use-confirm";
import { useIsMobile } from "@/hooks/use-mobile";
import { errorMessage, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/utils";
import {
  Ticket,
  TicketInput,
  useDeleteTicketMutation,
  useGetEpicsQuery,
  useGetTicketQuery,
  useGetTicketsQuery,
  useUpdateTicketMutation,
} from "@/state/ticketsApi";
import { useGetTicketWbsQuery } from "@/state/wbsApi";
import ActivityList from "./ActivityList";
import CommentList from "./CommentList";
import TicketAttachments from "./TicketAttachments";
import TicketFields, { StatusSelect } from "./TicketFields";

const None = () => <p className="text-sm text-muted-foreground">Không có</p>;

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
  onSave: (v: string | null) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  useEffect(() => setDraft(value ?? ""), [value]);
  return (
    <section>
      <div className="mb-1 flex h-7 items-center justify-between">
        <h3 className={sectionTitle}>{label}</h3>
        {!editing && (
          <Button variant="ghost" size="sm" aria-label={`Sửa ${label.toLowerCase()}`} onClick={() => setEditing(true)}>
            Sửa
          </Button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <Textarea className="min-h-36" value={draft} aria-label={label} autoFocus onChange={(e) => setDraft(e.target.value)} />
          <div className="flex gap-2">
            <Button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                // Lưu lỗi thì giữ nguyên ô soạn để không mất chữ đang viết.
                if (await onSave(draft.trim() ? draft : null)) setEditing(false);
                setSaving(false);
              }}
            >
              {saving ? "Đang lưu…" : "Lưu"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(value ?? "");
                setEditing(false);
              }}
            >
              Hủy
            </Button>
          </div>
        </div>
      ) : !value ? (
        <None />
      ) : markdown ? (
        <Markdown>{value}</Markdown>
      ) : (
        <p className="text-sm wrap-break-word whitespace-pre-wrap">{value}</p>
      )}
    </section>
  );
}

function TicketRows({ tickets }: { tickets: Ticket[] }) {
  if (!tickets.length) return <None />;
  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {tickets.map((t) => (
        <li key={t.key}>
          <WorkItemRow ticket={t} />
        </li>
      ))}
    </ul>
  );
}

function EpicChildren({ epicId }: { epicId: number }) {
  const { data: children, isError, isFetching, refetch } = useGetTicketsQuery({ epicId });
  const { data: epics } = useGetEpicsQuery();
  const progress = epics?.find((e) => e.id === epicId)?.progress;
  return (
    <section className="space-y-3">
      <h3 className={sectionTitle}>Ticket trong epic</h3>
      {progress && (
        <div className="grid gap-3 md:grid-cols-2">
          <ProgressBar percent={progress.tickets.percent} label={`Ticket ${progress.tickets.done}/${progress.tickets.total}`} />
          <ProgressBar percent={progress.points.percent} label={`Point ${progress.points.done}/${progress.points.total}`} />
        </div>
      )}
      {children ? (
        <TicketRows tickets={children} />
      ) : isError ? (
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được ticket trong epic.</LoadError>
      ) : (
        <Skeleton className="h-20" />
      )}
    </section>
  );
}

function RelatedWbs({ ticketKey }: { ticketKey: string }) {
  const { data, isError, isFetching, refetch } = useGetTicketWbsQuery(ticketKey);
  return (
    <section className="space-y-2">
      <h3 className={sectionTitle}>Tài liệu WBS liên quan</h3>
      {isError ? (
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được tài liệu WBS.</LoadError>
      ) : !data ? (
        <Skeleton className="h-5 w-56" />
      ) : data.length === 0 ? (
        <None />
      ) : (
        <ul className="space-y-1 text-sm">
          {data.map((n) => (
            <li key={n.id}>
              <Link href={`/wbs/${n.id}`} className="text-primary hover:underline">
                <span className="mr-2 text-muted-foreground tabular-nums">{n.code}</span>
                {n.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const DetailSkeleton = () => (
  <div role="status" aria-label="Đang tải ticket" className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
    <div className="space-y-4">
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-32" />
      <Skeleton className="h-24" />
    </div>
    <div className="space-y-3">
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-72" />
    </div>
  </div>
);

type Props = {
  ticketKey: string;
  /** Có khi đang nằm trong dialog: hiện nút đóng, mỗi cột tự cuộn. */
  onClose?: () => void;
};

const TicketDetailView = ({ ticketKey, onClose }: Props) => {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { data: ticket, isLoading, isFetching, error, refetch } = useGetTicketQuery(ticketKey);
  const [update] = useUpdateTicketMutation();
  const [del] = useDeleteTicketMutation();
  const [confirmDialog, confirm] = useConfirm();
  const [subOpen, setSubOpen] = useState(false);

  const closeButton = onClose && (
    <Button variant="ghost" size="icon" aria-label="Đóng" title="Đóng" onClick={onClose}>
      <X aria-hidden />
    </Button>
  );
  const pad = cn("p-4 md:p-6", !onClose && "max-w-[1400px]");

  if (!ticket) {
    const missing = error && "status" in error && error.status === 404;
    return (
      <div className={pad}>
        {closeButton && <div className="mb-4 flex justify-end">{closeButton}</div>}
        {isLoading ? (
          <DetailSkeleton />
        ) : missing ? (
          <Empty>
            Không tìm thấy {ticketKey}. Có thể ticket đã bị xóa.{" "}
            <Link href="/tickets" className="font-medium text-primary hover:underline">
              Xem danh sách ticket
            </Link>
          </Empty>
        ) : (
          <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được {ticketKey}.</LoadError>
        )}
      </div>
    );
  }

  const save = async (patch: TicketInput) => {
    try {
      await update({ key: ticket.key, patch }).unwrap();
      return true;
    } catch (err) {
      toast.error(`Chưa lưu được ${ticket.key}`, { description: errorMessage(err) });
      return false;
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Xóa ${ticket.key}?`,
      description: ticket.subtaskCount
        ? `Ticket này và ${ticket.subtaskCount} sub-task sẽ bị xóa.`
        : `“${ticket.title}” sẽ bị xóa.`,
      action: "Xóa ticket",
    });
    if (!ok) return;
    try {
      await del(ticket.key).unwrap();
      toast.success(`Đã xóa ${ticket.key}`);
      if (onClose) onClose();
      else router.push("/tickets");
    } catch (err) {
      toast.error(`Chưa xóa được ${ticket.key}`, { description: errorMessage(err) });
    }
  };

  const crumbs = [ticket.epicKey, ticket.parentKey].filter((k): k is string => !!k);
  const column = onClose && "lg:min-h-0 lg:overflow-y-auto lg:px-1 lg:pb-6";

  return (
    <div className={cn(pad, "space-y-4", onClose && "flex min-h-0 flex-1 flex-col pb-0 md:pb-0 max-lg:overflow-y-auto")}>
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <nav aria-label="Vị trí ticket" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-xs font-medium text-muted-foreground tabular-nums">
            {crumbs.map((k) => (
              <span key={k} className="flex items-center gap-2">
                <Link className="hover:text-foreground hover:underline" href={`/tickets/${k}`}>
                  {k}
                </Link>
                <span aria-hidden>/</span>
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <WorkItemTypeIcon type={ticket.type} /> {ticket.key}
            </span>
          </nav>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Thao tác khác" title="Thao tác khác" />}>
              <MoreHorizontal aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem variant="destructive" onClick={remove}>
                <Trash2 aria-hidden /> Xóa ticket
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {closeButton}
        </div>
        <InlineEdit
          label="Tiêu đề ticket"
          className="-mx-2 w-[calc(100%+1rem)] text-2xl font-semibold"
          value={ticket.title}
          maxLength={200}
          onSave={(title) => save({ title })}
        />
      </header>

      <div
        className={cn(
          "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]",
          onClose && "max-lg:pb-6 lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:items-stretch",
        )}
      >
        {/* Màn hẹp: trạng thái và trường nằm trên mô tả. */}
        <aside className={cn("space-y-3 lg:order-last", column)}>
          <StatusSelect ticket={ticket} save={save} />
          <details open={!isMobile} className="rounded-lg border border-border px-3 py-2">
            <summary className={cn(sectionTitle, "cursor-pointer rounded-sm py-1")}>Chi tiết</summary>
            <div className="pt-2">
              <TicketFields ticket={ticket} save={save} />
            </div>
          </details>
        </aside>

        <div className={cn("min-w-0 space-y-6", column)}>
          <EditableBlock label="Mô tả" value={ticket.description} markdown onSave={(description) => save({ description })} />
          {ticket.type === "BUG" && (
            <>
              <EditableBlock label="Các bước tái hiện" value={ticket.stepsToReproduce} onSave={(stepsToReproduce) => save({ stepsToReproduce })} />
              <EditableBlock label="Môi trường" value={ticket.environment} onSave={(environment) => save({ environment })} />
            </>
          )}
          <TicketAttachments ticketKey={ticket.key} items={ticket.attachments} />
          {["STORY", "TASK", "BUG"].includes(ticket.type) && (
            <section>
              <div className="mb-1 flex h-7 items-center justify-between">
                <h3 className={sectionTitle}>Sub-task ({ticket.subtasks.length})</h3>
                <Button variant="ghost" size="sm" onClick={() => setSubOpen(true)}>
                  <Plus aria-hidden /> Thêm sub-task
                </Button>
              </div>
              <TicketRows tickets={ticket.subtasks} />
            </section>
          )}
          {ticket.type === "EPIC" && <EpicChildren epicId={ticket.id} />}
          <RelatedWbs ticketKey={ticket.key} />
          <Tabs defaultValue="comments" className="gap-4">
            <TabsList variant="line" aria-label="Hoạt động">
              <TabsTrigger value="comments">Comments</TabsTrigger>
              <TabsTrigger value="history">Lịch sử</TabsTrigger>
            </TabsList>
            {/* keepMounted: đổi tab không làm mất comment đang viết dở. */}
            <TabsContent value="comments" keepMounted>
              <CommentList ticketKey={ticket.key} />
            </TabsContent>
            <TabsContent value="history">
              <ActivityList ticketKey={ticket.key} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <TicketFormModal isOpen={subOpen} onClose={() => setSubOpen(false)} defaults={{ type: "SUBTASK", parentId: ticket.id }} />
      {confirmDialog}
    </div>
  );
};

export default TicketDetailView;
