import { Loader2 } from "lucide-react";

/** Trạng thái đang tải, dùng chung cho mọi trang / khối. */
export const Loading = ({ text = "Đang tải…", className = "" }: { text?: string; className?: string }) => (
  <div role="status" className={`flex items-center gap-2 py-6 text-sm text-muted-foreground ${className}`}>
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
    {text}
  </div>
);

/** Trạng thái rỗng: một dòng giải thích + (tuỳ chọn) hành động. */
export const Empty = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div
    className={`rounded-lg border border-dashed border-input px-4 py-8 text-center text-sm text-muted-foreground ${className}`}
  >
    {children}
  </div>
);
