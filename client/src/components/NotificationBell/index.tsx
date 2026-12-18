"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import UserAvatar from "@/components/UserAvatar";
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/state/commentsApi";

const NotificationBell = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const { data: unread } = useGetUnreadCountQuery(undefined, { pollingInterval: 30_000 });
  const { data: list, refetch } = useGetNotificationsQuery(undefined, { skip: !open });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();
  const count = unread?.count ?? 0;

  useEffect(() => {
    if (open) refetch();
  }, [open, refetch]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={boxRef}>
      <button
        className="relative rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
        onClick={() => setOpen((o) => !o)}
        title="Thông báo"
      >
        <Bell className="h-6 w-6 dark:text-white" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-96 rounded-lg border border-gray-200 bg-white shadow-xl dark:border-dark-tertiary dark:bg-dark-secondary">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 dark:border-dark-tertiary">
            <span className="font-semibold dark:text-white">Thông báo</span>
            <button className="text-xs text-blue-primary hover:underline" onClick={() => markAll()} disabled={count === 0}>
              Đánh dấu đã đọc tất cả
            </button>
          </div>
          <ul className="max-h-[420px] overflow-y-auto">
            {list?.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">Không có thông báo</li>}
            {list?.map((n) => (
              <li
                key={n.id}
                onClick={async () => {
                  setOpen(false);
                  if (!n.readAt) markRead(n.id);
                  router.push(`/tickets/${n.ticket.key}`);
                }}
                className={`flex cursor-pointer gap-3 px-4 py-3 text-sm hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-dark-tertiary ${
                  n.readAt ? "" : "bg-blue-50 dark:bg-black"
                }`}
              >
                <UserAvatar user={n.actor} size={28} />
                <div className="min-w-0">
                  <p>
                    <strong>{n.actor.displayName}</strong>{" "}
                    {n.kind === "MENTION" ? "đã nhắc đến bạn trong" : "đã giao"} <strong>{n.ticket.key}</strong>
                    {n.kind === "ASSIGNED" ? " cho bạn" : ""}
                  </p>
                  <p className="truncate text-gray-500">{n.ticket.title}</p>
                  <p className="text-xs text-gray-400">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: vi })}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
