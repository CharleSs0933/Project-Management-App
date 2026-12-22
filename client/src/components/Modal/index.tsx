import { useEffect } from "react";
import ReactDOM from "react-dom";
import { X } from "lucide-react";
import { iconBtn } from "@/lib/ui";

type Props = {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  name: string;
};

const Modal = ({ children, isOpen, name, onClose }: Props) => {
  // Esc để đóng, khóa cuộn trang nền khi mở.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Esc trong trình soạn thảo (vd. đóng slash menu của BlockNote) không được đóng luôn hộp thoại.
      if ((e.target as HTMLElement | null)?.closest?.("[contenteditable=true], .bn-root")) return;
      onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={name}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="my-8 w-full max-w-2xl rounded-xl border border-border bg-card text-foreground shadow-overlay">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <h2 className="truncate text-base font-semibold">{name}</h2>
          <button className={iconBtn} onClick={onClose} aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
