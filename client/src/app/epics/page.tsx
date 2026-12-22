"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import TicketFormModal from "@/components/TicketFormModal";
import { Empty, Loading } from "@/components/PageState";
import StatusLozenge from "@/components/StatusLozenge";
import { btnPrimary, cardClass, pageClass } from "@/lib/ui";
import { useGetEpicsQuery } from "@/state/ticketsApi";

export default function EpicsPage() {
  const { data: epics, isLoading } = useGetEpicsQuery();
  const [open, setOpen] = useState(false);
  return (
    <div className={pageClass}>
      <Header section
        name="Epics"
        description="Nhóm các story / task lớn và theo dõi tiến độ của từng nhóm."
        buttonComponent={
          <button className={btnPrimary} onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Tạo epic
          </button>
        }
      />
      {isLoading && <Loading />}
      {epics && epics.length === 0 && <Empty>Chưa có epic nào.</Empty>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {epics?.map((e) => (
          <Link
            key={e.id}
            href={`/tickets/${e.key}`}
            className={`${cardClass} block space-y-4 transition-[border-color,box-shadow] duration-150 hover:border-input hover:shadow-overlay`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-discovery-foreground">{e.key}</span>
              <StatusLozenge status={e.status} />
            </div>
            <h3 className="line-clamp-2 text-base font-semibold text-foreground">{e.title}</h3>
            <div className="space-y-3">
              <ProgressBar percent={e.progress.tickets.percent} label={`Ticket ${e.progress.tickets.done}/${e.progress.tickets.total}`} />
              <ProgressBar percent={e.progress.points.percent} label={`Point ${e.progress.points.done}/${e.progress.points.total}`} />
            </div>
          </Link>
        ))}
      </div>
      <TicketFormModal isOpen={open} onClose={() => setOpen(false)} defaults={{ type: "EPIC" }} />
    </div>
  );
}
