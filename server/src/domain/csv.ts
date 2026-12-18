export type CsvCell = string | number | null;

function cell(v: CsvCell): string {
  if (v === null) return "";
  if (typeof v === "number") return String(v);
  // Chặn CSV injection: Excel coi ô bắt đầu bằng = + - @ là công thức.
  const s = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: CsvCell[][]): string {
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
