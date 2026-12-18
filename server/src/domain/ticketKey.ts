const KEY_RE = /^[A-Za-z][A-Za-z0-9]*-(\d+)$/;

export function formatTicketKey(projectKey: string, n: number): string {
  return `${projectKey}-${n}`;
}

/** Chỉ đọc phần số: prefix có thể đã đổi (đổi mã dự án) hoặc viết thường. */
export function parseTicketKey(key: string): number | null {
  const m = KEY_RE.exec(key.trim());
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
