import { Fragment, ReactNode } from "react";

const MENTION_RE = /@\[([^\]]+)\]\((\d+)\)/g;

/** Thay @[Tên](id) bằng tên tô đậm; giữ xuống dòng. */
export function renderMentions(body: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of body.matchAll(MENTION_RE)) {
    const start = m.index ?? 0;
    if (start > last) out.push(<Fragment key={k++}>{body.slice(last, start)}</Fragment>);
    out.push(
      <strong key={k++} className="text-blue-600 dark:text-blue-400">
        @{m[1]}
      </strong>,
    );
    last = start + m[0].length;
  }
  if (last < body.length) out.push(<Fragment key={k++}>{body.slice(last)}</Fragment>);
  return out;
}

/** Bỏ dấu tiếng Việt để so khớp gợi ý. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
