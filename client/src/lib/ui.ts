import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Class dùng chung cho mọi màn hình. Màu lấy từ token (globals.css),
 * nên không cần viết thêm biến thể dark: ở từng chỗ dùng.
 */

export const btnPrimary = cn(buttonVariants());
export const btnSecondary = cn(buttonVariants({ variant: "outline" }));
export const btnDanger = cn(buttonVariants({ variant: "destructive" }));

/** Nút chữ nhỏ (Sửa, Xóa, + Thêm…). */
export const btnLink =
  "inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline disabled:opacity-50";
export const btnLinkDanger =
  "inline-flex items-center gap-1 rounded-sm text-sm font-medium text-destructive hover:underline disabled:opacity-50";

/** Nút chỉ có icon: luôn kèm aria-label ở chỗ dùng. */
export const iconBtn = cn(buttonVariants({ variant: "ghost", size: "icon", className: "text-muted-foreground" }));

export const inputClass =
  "block w-full rounded-md border border-input bg-transparent px-2.5 py-1.5 text-base text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:opacity-50 md:text-sm";

export const labelClass = "block text-sm font-medium text-muted-foreground";

export const cardClass = "rounded-lg border border-border bg-card p-5";

export const pageClass = "w-full max-w-[1400px] space-y-6 p-4 md:p-6";

export const sectionTitle = "text-base font-semibold text-foreground";

/** Lớp phủ cho dropdown / popover. */
export const popoverClass = "rounded-lg border border-border bg-card shadow-overlay";

export const errorText = "text-sm text-destructive";

/** Nút lọc dạng chip. */
export const chipClass = (on: boolean) =>
  `inline-flex h-8 items-center rounded-md border px-3 text-sm transition-colors duration-150 ${
    on
      ? "border-primary bg-selected font-medium text-selected-foreground"
      : "border-input bg-card text-muted-foreground hover:bg-accent"
  }`;

/** Lấy message lỗi từ kết quả RTK Query. */
export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; error?: string } | undefined;
  return e?.data?.message ?? e?.error ?? "Đã có lỗi xảy ra";
}
