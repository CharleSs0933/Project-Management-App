"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import DataTable from "@/components/DataTable";
import Header from "@/components/Header";
import { Empty, LoadError } from "@/components/PageState";
import PriorityIcon from "@/components/PriorityIcon";
import StatusLozenge from "@/components/StatusLozenge";
import TicketFormModal from "@/components/TicketFormModal";
import TimeAgo from "@/components/TimeAgo";
import UserAvatar from "@/components/UserAvatar";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pageClass } from "@/lib/ui";
import { PRIORITY_ORDER, STATUS_ORDER, TICKET_TYPES } from "@/lib/work-item-meta";
import type { UserRef } from "@/state/api";
import { filterToQuery, Ticket, TicketFilter, useGetTicketsQuery } from "@/state/ticketsApi";
import TicketFilters from "./TicketFilters";

function parseFilter(sp: URLSearchParams): TicketFilter {
  const arr = (k: string) => (sp.get(k) ? (sp.get(k)!.split(",") as never) : undefined);
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  const assignee = sp.get("assigneeId");
  const reviewer = sp.get("reviewerId");
  const sprint = sp.get("sprint");
  return {
    type: arr("type"),
    status: arr("status"),
    priority: arr("priority"),
    assigneeId: assignee === "none" ? "none" : assignee ? Number(assignee) : undefined,
    reviewerId: reviewer === "none" ? "none" : reviewer ? Number(reviewer) : undefined,
    epicId: num("epicId"),
    sprint: sprint === "backlog" ? "backlog" : sprint ? Number(sprint) : undefined,
    q: sp.get("q") ?? undefined,
  };
}

const Person = ({ user, none }: { user: UserRef | null; none: string }) =>
  user ? (
    <span className="flex items-center gap-2">
      <UserAvatar user={user} size={24} />
      {user.displayName}
    </span>
  ) : (
    <span className="text-muted-foreground">{none}</span>
  );

/* Loại, trạng thái, độ ưu tiên sắp theo thứ tự nghiệp vụ, không theo bảng chữ cái. */
const columns: ColumnDef<Ticket>[] = [
  {
    accessorKey: "key",
    header: "Mã",
    cell: ({ row: { original: t } }) => (
      <Link href={`/tickets/${t.key}`} className="text-xs font-medium text-muted-foreground tabular-nums hover:underline">
        {t.key}
      </Link>
    ),
  },
  {
    id: "type",
    accessorFn: (t) => TICKET_TYPES.indexOf(t.type),
    header: "Loại",
    cell: ({ row }) => <WorkItemTypeIcon type={row.original.type} showLabel />,
  },
  {
    accessorKey: "title",
    header: "Tiêu đề",
    // max-w-0 + w-full: cột này nhận phần rộng còn lại và cắt chữ dài.
    meta: { className: "w-full max-w-0" },
    cell: ({ row: { original: t } }) => (
      <Link href={`/tickets/${t.key}`} title={t.title} className="block truncate hover:underline">
        {t.title}
      </Link>
    ),
  },
  {
    id: "status",
    accessorFn: (t) => STATUS_ORDER.indexOf(t.status),
    header: "Trạng thái",
    cell: ({ row }) => <StatusLozenge status={row.original.status} />,
  },
  {
    id: "priority",
    accessorFn: (t) => PRIORITY_ORDER.indexOf(t.priority),
    header: "Độ ưu tiên",
    cell: ({ row }) => <PriorityIcon priority={row.original.priority} showLabel />,
  },
  {
    id: "assignee",
    header: "Người được giao",
    cell: ({ row }) => <Person user={row.original.assignee} none="Chưa giao" />,
  },
  {
    id: "reviewer",
    header: "Người review",
    cell: ({ row }) => <Person user={row.original.reviewer} none="—" />,
  },
  {
    id: "epicKey",
    accessorFn: (t) => t.epicKey ?? undefined,
    header: "Epic",
    cell: ({ row }) => row.original.epicKey && <Badge variant="discovery">{row.original.epicKey}</Badge>,
  },
  {
    id: "storyPoints",
    accessorFn: (t) => t.storyPoints ?? undefined,
    header: "Point",
    meta: { className: "text-right tabular-nums" },
  },
  {
    accessorKey: "updatedAt",
    header: "Cập nhật",
    cell: ({ row }) => <TimeAgo date={row.original.updatedAt} className="text-muted-foreground" />,
  },
  { id: "sprintName", accessorFn: (t) => t.sprintName ?? "Backlog", header: "Sprint" },
];

function Tickets() {
  const router = useRouter();
  const sp = useSearchParams();
  const [filter, setFilter] = useState<TicketFilter>(() => parseFilter(new URLSearchParams(sp.toString())));
  const [debounced, setDebounced] = useState(filter);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(filter), 250);
    return () => clearTimeout(t);
  }, [filter]);

  const query = filterToQuery(debounced);
  useEffect(() => {
    router.replace(query ? `/tickets?${query}` : "/tickets", { scroll: false });
  }, [query, router]);

  const { data, currentData, isError, isFetching, refetch } = useGetTicketsQuery(debounced);

  return (
    <div className={pageClass}>
      <Header
        section
        name="Tickets"
        description="Tìm và lọc mọi ticket trong dự án. Bộ lọc được lưu trên URL để chia sẻ."
        buttonComponent={
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus aria-hidden /> Tạo ticket
          </Button>
        }
      />
      <TicketFilters value={filter} onChange={setFilter} />
      {isError && !currentData ? (
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được danh sách ticket.</LoadError>
      ) : currentData?.length === 0 ? (
        query ? (
          <Empty>
            <p>Không có ticket nào khớp bộ lọc.</p>
            <Button variant="outline" className="mt-3" onClick={() => setFilter({})}>
              Xóa bộ lọc
            </Button>
          </Empty>
        ) : (
          <Empty>
            <p>Dự án chưa có ticket nào.</p>
            <Button variant="outline" className="mt-3" onClick={() => setIsModalOpen(true)}>
              Tạo ticket
            </Button>
          </Empty>
        )
      ) : (
        <DataTable
          label="Danh sách ticket"
          columns={columns}
          data={data}
          getRowId={(t) => String(t.id)}
          resetPageOn={query}
          stale={!currentData}
          className="min-w-[1180px]"
        />
      )}
      <TicketFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

export default function TicketsPage() {
  return (
    <Suspense>
      <Tickets />
    </Suspense>
  );
}
