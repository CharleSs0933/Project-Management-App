"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { format } from "date-fns";
import Header from "@/components/Header";
import UserAvatar from "@/components/UserAvatar";
import TicketFormModal from "@/components/TicketFormModal";
import PriorityIcon from "@/components/PriorityIcon";
import StatusLozenge from "@/components/StatusLozenge";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Plus } from "lucide-react";
import { dataGridClassNames, dataGridSx } from "@/lib/dataGrid";
import { btnPrimary, pageClass } from "@/lib/ui";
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

export const ticketColumns: GridColDef<Ticket>[] = [
  {
    field: "key",
    headerName: "Mã",
    width: 100,
    renderCell: (p) => (
      <Link href={`/tickets/${p.row.key}`} className="font-medium text-primary hover:underline">
        {p.row.key}
      </Link>
    ),
  },
  { field: "type", headerName: "Loại", width: 100, renderCell: (p) => <WorkItemTypeIcon type={p.row.type} showLabel /> },
  {
    field: "title",
    headerName: "Tiêu đề",
    flex: 1,
    minWidth: 220,
    renderCell: (p) => (
      <Link href={`/tickets/${p.row.key}`} className="truncate text-foreground hover:text-primary">
        {p.row.title}
      </Link>
    ),
  },
  { field: "status", headerName: "Trạng thái", width: 120, renderCell: (p) => <StatusLozenge status={p.row.status} /> },
  { field: "priority", headerName: "Độ ưu tiên", width: 110, renderCell: (p) => <PriorityIcon priority={p.row.priority} showLabel /> },
  {
    field: "assignee",
    headerName: "Người được giao",
    width: 170,
    sortable: false,
    renderCell: (p) =>
      p.row.assignee ? (
        <div className="flex h-full items-center gap-2">
          <UserAvatar user={p.row.assignee} size={24} />
          <span>{p.row.assignee.displayName}</span>
        </div>
      ) : (
        <span className="text-muted-foreground">Chưa giao</span>
      ),
  },
  {
    field: "reviewer",
    headerName: "Người review",
    width: 170,
    sortable: false,
    renderCell: (p) =>
      p.row.reviewer ? (
        <div className="flex h-full items-center gap-2">
          <UserAvatar user={p.row.reviewer} size={24} />
          <span>{p.row.reviewer.displayName}</span>
        </div>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  { field: "epicKey", headerName: "Epic", width: 90 },
  { field: "storyPoints", headerName: "Point", width: 70 },
  {
    field: "updatedAt",
    headerName: "Cập nhật",
    width: 130,
    valueFormatter: (v: string) => format(new Date(v), "HH:mm dd/MM"),
  },
];

function TicketsInner({ extraColumns, sprintOptions }: { extraColumns?: GridColDef<Ticket>[]; sprintOptions?: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [filter, setFilter] = useState<TicketFilter>(() => parseFilter(new URLSearchParams(sp.toString())));
  const [debounced, setDebounced] = useState(filter);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(filter), 250);
    return () => clearTimeout(t);
  }, [filter]);

  useEffect(() => {
    const qs = filterToQuery(debounced);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [debounced, pathname, router]);

  const { data, isFetching } = useGetTicketsQuery(debounced);
  const columns = useMemo(() => [...ticketColumns, ...(extraColumns ?? [])], [extraColumns]);

  return (
    <div className={pageClass}>
      <Header section
        name="Tickets"
        description="Tìm và lọc mọi ticket trong dự án. Bộ lọc được lưu trên URL để chia sẻ."
        buttonComponent={
          <button className={btnPrimary} onClick={() => setIsModalOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Tạo ticket
          </button>
        }
      />
      <TicketFilters value={filter} onChange={setFilter} sprintOptions={sprintOptions} />
      <div style={{ height: 640, width: "100%" }}>
        <DataGrid
          rows={data ?? []}
          columns={columns}
          loading={isFetching}
          getRowId={(r) => r.id}
          className={dataGridClassNames}
          sx={dataGridSx}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          pageSizeOptions={[25, 50, 100]}
        />
      </div>
      <TicketFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

export function TicketsPageBody(props: { extraColumns?: GridColDef<Ticket>[]; sprintOptions?: { value: string; label: string }[] }) {
  return (
    <Suspense>
      <TicketsInner {...props} />
    </Suspense>
  );
}

