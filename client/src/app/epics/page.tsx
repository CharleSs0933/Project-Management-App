"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import TicketFormModal from "@/components/TicketFormModal";
import { StatusBadge } from "@/components/TicketBadges";
import { btnPrimary, cardClass } from "@/lib/ui";
import { useGetEpicsQuery } from "@/state/ticketsApi";

export default function EpicsPage() {
  const { data: epics, isLoading } = useGetEpicsQuery();
  const [open, setOpen] = useState(false);
  return (
    <div className="p-8">
      <Header
        name="Epics"
        buttonComponent={
          <button className={btnPrimary} onClick={() => setOpen(true)}>
            Tạo epic
          </button>
        }
      />
      {isLoading && <p>Đang tải...</p>}
      {epics && epics.length === 0 && <p className="text-gray-500">Chưa có epic nào</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {epics?.map((e) => (
          <Link key={e.id} href={`/tickets/${e.key}`} className={`${cardClass} block space-y-3 hover:shadow-md`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-purple-700 dark:text-purple-300">{e.key}</span>
              <StatusBadge status={e.status} />
            </div>
            <h3 className="text-lg font-semibold">{e.title}</h3>
            <ProgressBar percent={e.progress.tickets.percent} label={`Ticket ${e.progress.tickets.done}/${e.progress.tickets.total}`} />
            <ProgressBar percent={e.progress.points.percent} label={`Point ${e.progress.points.done}/${e.progress.points.total}`} />
          </Link>
        ))}
      </div>
      <TicketFormModal isOpen={open} onClose={() => setOpen(false)} defaults={{ type: "EPIC" }} />
    </div>
  );
}
