"use client";

import type { ComponentProps } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type Props = {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  name: string;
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
      return;
    }
    onClose();
  };

const Modal = ({ children, isOpen, name, onClose }: Props) => (
  <Dialog open={isOpen} onOpenChange={closeUnlessInner(onClose)}>
    <DialogContent className="flex max-h-[calc(100svh-2rem)] flex-col gap-0 p-0 sm:max-w-[640px]">
      <DialogTitle className="truncate border-b border-border py-3 pr-12 pl-5 leading-6 font-semibold">{name}</DialogTitle>
      <div className="min-h-0 overflow-y-auto p-5">{children}</div>
    </DialogContent>
  </Dialog>
);

export default Modal;
