export const inputClass =
  "w-full rounded border border-gray-300 p-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-dark-tertiary dark:bg-dark-tertiary dark:text-white";

export const btnPrimary =
  "rounded-md bg-blue-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50";

export const btnSecondary =
  "rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-dark-tertiary dark:bg-dark-secondary dark:text-gray-200";

export const btnDanger =
  "rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50";

export const cardClass = "rounded-lg bg-white p-4 shadow dark:bg-dark-secondary dark:text-white";

/** Lấy message lỗi từ kết quả RTK Query. */
export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; error?: string } | undefined;
  return e?.data?.message ?? e?.error ?? "Đã có lỗi xảy ra";
}
