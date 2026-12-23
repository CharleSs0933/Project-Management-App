import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Trạng thái rỗng: một dòng giải thích + (tuỳ chọn) hành động. */
export const Empty = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div
    className={cn("rounded-lg border border-dashed border-input px-4 py-8 text-center text-sm text-muted-foreground", className)}
  >
    {children}
  </div>
);

/** Trạng thái lỗi khi tải dữ liệu: nói điều gì hỏng + nút thử lại. */
export const LoadError = ({
  children,
  onRetry,
  retrying,
}: {
  children: React.ReactNode;
  onRetry: () => void;
  retrying?: boolean;
}) => (
  <div role="alert" className="rounded-lg border border-border px-4 py-8 text-center text-sm">
    <p>{children} Kiểm tra kết nối rồi thử lại.</p>
    <Button variant="outline" className="mt-3" onClick={onRetry} disabled={retrying}>
      {retrying && <Loader2 className="animate-spin" aria-hidden />}
      Thử lại
    </Button>
  </div>
);
