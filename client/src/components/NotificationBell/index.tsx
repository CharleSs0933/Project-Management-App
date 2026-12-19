"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import UserAvatar from "@/components/UserAvatar";
import { iconBtn, popoverClass } from "@/lib/ui";
import {
  type Notification,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/state/commentsApi";

/** Câu thông báo: phần trước và sau mã ticket. */
const NOTIF_TEXT: Record<Notification["kind"], [string, string]> = {
  MENTION: ["đã nhắc đến bạn trong", ""],
  ASSIGNED: ["đã giao", " cho bạn"],
  REVIEW_REQUESTED: ["nhờ bạn review", ""],
  READY_FOR_REVIEW: ["đã chuyển", " sang In Review, chờ bạn review"],
};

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
        className={`${iconBtn} relative`}
        onClick={() => setOpen((o) => !o)}
        title="Thông báo"
        aria-label={count > 0 ? `Thông báo, ${count} chưa đọc` : "Thông báo"}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-surface">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className={`${popoverClass} absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="font-semibold">Thông báo</span>
            <button className="text-xs font-medium text-link hover:underline disabled:text-muted disabled:no-underline" onClick={() => markAll()} disabled={count === 0}>
              Đánh dấu đã đọc tất cả
            </button>
          </div>
          <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
            {list?.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">Không có thông báo</li>}
            {list?.map((n) => (
              <li key={n.id}>
                <button
                type="button"
                onClick={async () => {
                  setOpen(false);
                  if (!n.readAt) markRead(n.id);
                  router.push(`/tickets/${n.ticket.key}`);
                }}
                className={`relative flex w-full gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-subtle ${
                  n.readAt ? "" : "bg-primary-soft/60"
                }`}
              >
                {!n.readAt && <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-primary" aria-label="Chưa đọc" />}
                <UserAvatar user={n.actor} size={28} />
                <div className="min-w-0">
                  <p>
                    <strong>{n.actor.displayName}</strong> {NOTIF_TEXT[n.kind][0]} <strong>{n.ticket.key}</strong>
                    {NOTIF_TEXT[n.kind][1]}
                  </p>
                  <p className="truncate text-muted">{n.ticket.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: vi })}</p>
                </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
