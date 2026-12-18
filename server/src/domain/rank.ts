const D = "0123456789abcdefghijklmnopqrstuvwxyz";

/**
 * Sinh chuỗi thứ tự nằm giữa a và b (so sánh chuỗi thuần), null = không giới hạn.
 * Kết quả không bao giờ kết thúc bằng "0" nên luôn còn chỗ để chèn phía trước.
 */
export function rankBetween(a: string | null, b: string | null): string {
  let out = "";
  let i = 0;
  for (;;) {
    const da = a !== null && i < a.length ? D.indexOf(a[i]) : 0;
    const db = b !== null && i < b.length ? D.indexOf(b[i]) : 36;
    if (da === db) {
      out += D[da];
      i++;
      continue;
    }
    // Nối đuôi tăng 1 bậc để chuỗi dài chậm; chèn giữa lấy điểm giữa.
    const mid = b === null ? da + 1 : Math.floor((da + db) / 2);
    if (mid > da && mid < db) return out + D[mid];
    out += D[da];
    b = null;
    i++;
  }
}

/** So sánh theo mã ký tự. Luôn sắp rank trong JS, không dựa vào collation của DB. */
export function compareRank(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
