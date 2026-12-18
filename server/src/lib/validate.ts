import { AppError } from "./errors";

export function bad(message: string): never {
  throw new AppError(400, message);
}

export function reqString(v: unknown, label: string, max = 200): string {
  if (typeof v !== "string" || v.trim() === "") bad(`${label} không được để trống`);
  const s = (v as string).trim();
  if (s.length > max) bad(`${label} tối đa ${max} ký tự`);
  return s;
}

/** undefined = không đổi; null hoặc "" = xóa giá trị. */
export function optString(v: unknown, label: string, max = 20000): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") bad(`${label} không hợp lệ`);
  const s = (v as string).trim();
  if (s.length > max) bad(`${label} tối đa ${max} ký tự`);
  return s === "" ? null : s;
}

export function enumValue<T extends string>(v: unknown, values: readonly T[], label: string): T {
  if (typeof v !== "string" || !values.includes(v as T)) bad(`${label} không hợp lệ`);
  return v as T;
}

export function optEnum<T extends string>(v: unknown, values: readonly T[], label: string): T | undefined {
  return v === undefined ? undefined : enumValue(v, values, label);
}

export function idParam(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(404, "Không tìm thấy");
  return n;
}

/** undefined = không đổi; null = xóa; số nguyên dương = id. */
export function optId(v: unknown, label: string): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) bad(`${label} không hợp lệ`);
  return n;
}
