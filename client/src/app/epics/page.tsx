"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import Header from "@/components/Header";
import { Empty, LoadError } from "@/components/PageState";
import ProgressBar from "@/components/ProgressBar";
import StatusLozenge from "@/components/StatusLozenge";
import TicketFormModal from "@/components/TicketFormModal";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cardClass, pageClass } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { useGetEpicsQuery } from "@/state/ticketsApi";

const gridClass = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";

export default function EpicsPage() {
  const { data: epics, isLoading, isError, isFetching, refetch } = useGetEpicsQuery();
  const [open, setOpen] = useState(false);
  return (
    <div className={pageClass}>
      <Header
        section
        name="Epics"
        description="Nhóm các story / task lớn và theo dõi tiến độ của từng nhóm."
        buttonComponent={
          <Button onClick={() => setOpen(true)}>
            <Plus aria-hidden /> Tạo epic
          </Button>
        }
      />
      {isLoading && (
        <div className={gridClass} role="status" aria-label="Đang tải epic">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      )}
      {isError && !epics && (
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được danh sách epic.</LoadError>
      )}
      {epics?.length === 0 && (
        <Empty>
          <p>Chưa có epic nào.</p>
          <Button variant="outline" className="mt-3" onClick={() => setOpen(true)}>
            Tạo epic
          </Button>
        </Empty>
      )}
      {epics && epics.length > 0 && (
        <ul className={gridClass}>
          {epics.map((e) => (
            <li key={e.id}>
              <Link
                href={`/tickets/${e.key}`}
                className={cn(cardClass, "flex h-full flex-col gap-4 transition-colors hover:bg-accent")}
              >
                <div className="flex items-center gap-2">
                  <WorkItemTypeIcon type="EPIC" />
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">{e.key}</span>
                  <span className="ml-auto">
                    <StatusLozenge status={e.status} />
                  </span>
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold">{e.title}</h3>
                <div className="mt-auto space-y-3">
                  <ProgressBar percent={e.progress.tickets.percent} label={`Ticket ${e.progress.tickets.done}/${e.progress.tickets.total}`} />
                  <ProgressBar percent={e.progress.points.percent} label={`Point ${e.progress.points.done}/${e.progress.points.total}`} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TicketFormModal isOpen={open} onClose={() => setOpen(false)} defaults={{ type: "EPIC" }} />
    </div>
  );
}
