"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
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
  const { data: unread } = useGetUnreadCountQuery(undefined, { pollingInterval: 30_000 });
  const { data: list, refetch } = useGetNotificationsQuery(undefined, { skip: !open });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();
  const count = unread?.count ?? 0;

  useEffect(() => {
    if (open) refetch();
  }, [open, refetch]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            title="Thông báo"
            aria-label={count > 0 ? `Thông báo, ${count} chưa đọc` : "Thông báo"}
          />
        }
      >
        <Bell aria-hidden />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-bold px-1 text-xs leading-none font-semibold text-primary-foreground">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] gap-0 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <PopoverTitle className="font-semibold">Thông báo</PopoverTitle>
          <button className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" onClick={() => markAll()} disabled={count === 0}>
            Đánh dấu đã đọc tất cả
          </button>
        </div>
        <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
          {list?.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">Không có thông báo</li>}
          {list?.map((n) => (
            <li key={n.id}>
              <button
              type="button"
              onClick={async () => {
                setOpen(false);
                if (!n.readAt) markRead(n.id);
                router.push(`/tickets/${n.ticket.key}`);
              }}
              className={`relative flex w-full gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-accent ${
                n.readAt ? "" : "bg-selected/60"
              }`}
            >
              {!n.readAt && <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-primary" aria-label="Chưa đọc" />}
              <UserAvatar user={n.actor} size={28} />
              <div className="min-w-0">
                <p>
                  <strong>{n.actor.displayName}</strong> {NOTIF_TEXT[n.kind][0]} <strong>{n.ticket.key}</strong>
                  {NOTIF_TEXT[n.kind][1]}
                </p>
                <p className="truncate text-muted-foreground">{n.ticket.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: vi })}</p>
              </div>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
