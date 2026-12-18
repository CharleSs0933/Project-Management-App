"use client";

import Link from "next/link";
import Header from "@/components/Header";
import { PriorityBadge, TypeBadge } from "@/components/TicketBadges";
import { cardClass } from "@/lib/ui";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { useGetMyTicketsQuery } from "@/state/sprintsApi";
import SprintProgressCard from "./home/SprintProgressCard";

export default function Home() {
  const { data: mine, isLoading } = useGetMyTicketsQuery();
  return (
    <div className="space-y-6 p-8">
      <Header name="Việc của tôi" />
      <SprintProgressCard />
      <div className={cardClass}>
        <h2 className="mb-3 text-lg font-semibold">Ticket được giao cho tôi</h2>
        {isLoading && <p className="text-sm">Đang tải...</p>}
        {mine && mine.length === 0 && <p className="text-sm text-gray-500">Không có việc nào đang mở 🎉</p>}
        {STATUS_ORDER.filter((s) => s !== "DONE").map((s) => {
          const group = mine?.filter((t) => t.status === s) ?? [];
          if (!group.length) return null;
          return (
            <div key={s} className="mb-4">
              <h3 className="mb-1 text-sm font-semibold text-gray-600 dark:text-gray-300">
                {STATUS_LABEL[s]} ({group.length})
              </h3>
              <ul className="divide-y divide-gray-100 dark:divide-dark-tertiary">
                {group.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                    <TypeBadge type={t.type} />
                    <Link href={`/tickets/${t.key}`} className="w-16 font-medium text-blue-primary hover:underline">
                      {t.key}
                    </Link>
                    <span className="flex-1 truncate">{t.title}</span>
                    {t.sprintName && <span className="text-xs text-gray-500">{t.sprintName}</span>}
                    <PriorityBadge priority={t.priority} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
