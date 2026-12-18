const MENTION_RE = /@\[[^\]]+\]\((\d+)\)/g;

/** Id user được mention dạng @[Tên](id), không trùng, theo thứ tự xuất hiện. */
export function parseMentions(body: string): number[] {
  const ids: number[] = [];
  for (const m of body.matchAll(MENTION_RE)) {
    const id = Number(m[1]);
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}
