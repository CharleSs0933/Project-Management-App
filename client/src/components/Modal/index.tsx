"use client";

import { type ComponentProps, useRef } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type Props = {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  name: string;
  /** Hàng nút dính ở chân hộp thoại. */
  footer?: React.ReactNode;
};

/**
 * Đóng hộp thoại, trừ khi cú bấm hoặc phím Esc thuộc về lớp nằm trong / trên nó: toast, trình soạn thảo
 * BlockNote (menu của nó nằm ngoài hộp thoại, Esc dùng để đóng menu đó), và ô nhiều dòng (Esc đóng gợi ý @, không
 * được làm mất chữ đang viết).
 */
export const closeUnlessInner =
  (onClose: () => void): NonNullable<ComponentProps<typeof Dialog>["onOpenChange"]> =>
  (open, details) => {
    if (open) return;
    const target = details.event.target;
    if (target instanceof Element && target.closest("[data-sonner-toaster], .bn-root, [contenteditable=true], textarea")) {
      details.cancel();
      // Để Esc đi tiếp tới BlockNote, nếu không menu "/" không đóng được.
      details.allowPropagation();
      return;
    }
    onClose();
  };

/** Phần tử đang có focus. Mở từ một mục menu thì lấy nút của menu, vì mục đó biến mất khi menu đóng. */
const findOpener = () => {
  const active = document.activeElement;
  const triggerId = active?.closest("[role=menu]")?.getAttribute("aria-labelledby");
  return (triggerId && document.getElementById(triggerId)) || active;
};

const Modal = ({ children, isOpen, name, footer, onClose }: Props) => {
  // Ghi lại nơi đã mở ngay lúc render: ô autoFocus bên trong lấy focus trước khi Base UI kịp nhớ.
  const opener = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  if (isOpen && !wasOpen.current) opener.current = findOpener();
  wasOpen.current = isOpen;

  return (
    <Dialog open={isOpen} onOpenChange={closeUnlessInner(onClose)}>
      <DialogContent
        finalFocus={() => (opener.current?.isConnected ? (opener.current as HTMLElement) : true)}
        className="flex max-h-[calc(100svh-2rem)] flex-col gap-0 p-0 sm:max-w-[640px]"
      >
        <DialogTitle className="truncate border-b border-border py-3 pr-12 pl-5 leading-6 font-semibold">{name}</DialogTitle>
        <div className="min-h-0 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
};

export default Modal;
