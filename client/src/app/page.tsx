"use client";

import Header from "@/components/Header";
import { Empty, Loading } from "@/components/PageState";
import WorkItemRow from "@/components/WorkItemRow";
import { cardClass, pageClass, sectionTitle } from "@/lib/ui";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/work-item-meta";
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
          {mine && <span className="ml-2 text-sm font-normal text-muted-foreground">({mine.length})</span>}
        </h2>
        {isLoading && <Loading />}
        {mine && mine.length === 0 && <Empty>Không có việc nào đang mở.</Empty>}
        <div className="space-y-5">
          {STATUS_ORDER.filter((s) => s !== "DONE").map((s) => {
            const group = mine?.filter((t) => t.status === s) ?? [];
            if (!group.length) return null;
            return (
              <div key={s}>
                <h3 className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className={`size-2 rounded-full ${STATUS_DOT[s]}`} aria-hidden />
                  {STATUS_LABEL[s]} · {group.length}
                </h3>
                <ul className="divide-y divide-border">
                  {group.map((t) => (
                    <li key={t.id}>
                      <WorkItemRow ticket={t} showSprint />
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
