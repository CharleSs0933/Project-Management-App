"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import TicketDetailView from "@/app/tickets/[key]/TicketDetailView";
import { closeUnlessInner } from "@/components/Modal";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { basePage, useBasePath } from "@/hooks/use-base-path";

/** Ghi lại trang nằm dưới dialog và số bước đã đi từ đó. Đặt trong khung app. */
export const BasePathTracker = () => {
  const pathname = usePathname();
  const base = useBasePath();
  const search = useSearchParams().toString();
  useEffect(() => {
    if (pathname === base) {
      basePage.href = search ? `${pathname}?${search}` : pathname;
      basePage.depth = 0;
    } else basePage.depth += 1;
  }, [pathname, base, search]);
  return null;
};

/** Chi tiết ticket mở đè lên trang hiện tại; URL là /tickets/[key] nên tải lại hay chia sẻ sẽ ra trang đầy đủ. */
const TicketDialog = ({ ticketKey }: { ticketKey: string }) => {
  const router = useRouter();
  const pathname = usePathname();
  const top = useRef<HTMLDivElement>(null);
  // Next giữ slot @modal khi chuyển sang trang khác, nên trạng thái mở phải theo URL.
  const open = decodeURIComponent(pathname) === `/tickets/${ticketKey}`;
  const close = () => (basePage.depth === 1 ? router.back() : router.push(basePage.href, { scroll: false }));

  return (
    <Dialog open={open} onOpenChange={closeUnlessInner(close)}>
      <DialogContent
        showCloseButton={false}
        initialFocus={top}
        className="flex h-svh max-w-none flex-col gap-0 rounded-none p-0 sm:max-w-none md:h-[90svh] md:w-[calc(100%-3rem)] md:max-w-[1200px] md:rounded-lg"
      >
        <DialogTitle className="sr-only">Chi tiết {ticketKey}</DialogTitle>
        <div ref={top} tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none focus-visible:ring-0">
          <TicketDetailView key={ticketKey} ticketKey={ticketKey} onClose={close} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TicketDialog;
