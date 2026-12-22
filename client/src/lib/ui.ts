/*
 * Class dùng chung cho mọi màn hình. Màu lấy từ token (tailwind.config.ts + globals.css),
 * nên không cần viết thêm biến thể dark: ở từng chỗ dùng.
 */

const btnBase =
  "inline-flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";

export const btnPrimary = `${btnBase} bg-primary text-white shadow-xs hover:bg-primary-hover`;

export const btnSecondary = `${btnBase} border border-line-strong bg-surface text-ink-2 shadow-xs hover:bg-subtle`;

export const btnDanger = `${btnBase} bg-red-600 text-white shadow-xs hover:bg-red-700`;

/** Nút chữ nhỏ (Sửa, Xóa, + Thêm…). */
export const btnLink =
  "inline-flex items-center gap-1 rounded-sm text-sm font-medium text-link hover:underline disabled:opacity-50";
export const btnLinkDanger =
  "inline-flex items-center gap-1 rounded-sm text-sm font-medium text-danger hover:underline disabled:opacity-50";

/** Nút chỉ có icon: luôn kèm aria-label ở chỗ dùng. */
export const iconBtn =
  "inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-2 transition-colors duration-150 hover:bg-subtle hover:text-ink disabled:opacity-50";

export const inputClass =
  "block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink shadow-xs transition-colors placeholder:text-muted focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

export const labelClass = "block text-sm font-medium text-ink-2";

export const cardClass = "rounded-xl border border-line bg-surface p-5 shadow-card";

export const pageClass = "mx-auto w-full max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8";

export const sectionTitle = "text-base font-semibold text-ink";

/** Lớp phủ cho dropdown / popover. */
export const popoverClass = "rounded-lg border border-line bg-surface shadow-pop";

export const errorText = "text-sm text-danger";

/** Nút lọc dạng chip. */
export const chipClass = (on: boolean) =>
  `inline-flex min-h-[28px] items-center rounded-full border px-3 py-0.5 text-sm transition-colors duration-150 ${
    on
      ? "border-primary bg-primary text-white"
      : "border-line-strong bg-surface text-ink-2 hover:bg-subtle"
  }`;

/** Lấy message lỗi từ kết quả RTK Query. */
export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; error?: string } | undefined;
  return e?.data?.message ?? e?.error ?? "Đã có lỗi xảy ra";
}
