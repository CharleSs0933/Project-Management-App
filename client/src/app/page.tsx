"use client";

import Link from "next/link";
import Header from "@/components/Header";
import { Empty, Loading } from "@/components/PageState";
import { PriorityBadge, TypeBadge } from "@/components/TicketBadges";
import { cardClass, pageClass, sectionTitle } from "@/lib/ui";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { useGetMyTicketsQuery } from "@/state/sprintsApi";
import SprintProgressCard from "./home/SprintProgressCard";

export default function Home() {
  const { data: mine, isLoading } = useGetMyTicketsQuery();
  return (
    <div className={pageClass}>
      <Header name="Việc của tôi" description="Tiến độ sprint hiện tại và các ticket đang mở được giao cho bạn." />
      <SprintProgressCard />
      <section className={cardClass}>
        <h2 className={`${sectionTitle} mb-4`}>
          Ticket được giao cho tôi
          {mine && <span className="ml-2 text-sm font-normal text-muted">({mine.length})</span>}
        </h2>
        {isLoading && <Loading />}
        {mine && mine.length === 0 && <Empty>Không có việc nào đang mở.</Empty>}
        <div className="space-y-5">
          {STATUS_ORDER.filter((s) => s !== "DONE").map((s) => {
            const group = mine?.filter((t) => t.status === s) ?? [];
            if (!group.length) return null;
            return (
              <div key={s}>
                <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLOR[s] }} aria-hidden />
                  {STATUS_LABEL[s]} · {group.length}
                </h3>
                <ul className="divide-y divide-line">
                  {group.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/tickets/${t.key}`}
                        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-subtle"
                      >
                        <TypeBadge type={t.type} />
                        <span className="w-20 shrink-0 font-medium text-link">{t.key}</span>
                        <span className="min-w-0 flex-1 truncate text-ink">{t.title}</span>
                        {t.sprintName && <span className="hidden text-xs text-muted sm:inline">{t.sprintName}</span>}
                        <PriorityBadge priority={t.priority} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
