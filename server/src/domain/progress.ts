import type { TicketStatusValue, TicketTypeValue } from "./labels";

export type Ratio = { done: number; total: number; percent: number };
export type Progress = { tickets: Ratio; points: Ratio };

const ratio = (done: number, total: number): Ratio => ({
  done,
  total,
  percent: total ? Math.round((done * 100) / total) : 0,
});

/** Chỉ đếm Story/Task/Bug; story point trống = 0. */
export function computeProgress(
  items: { type: TicketTypeValue; status: TicketStatusValue; storyPoints: number | null }[],
): Progress {
  let done = 0;
  let total = 0;
  let donePts = 0;
  let totalPts = 0;
  for (const t of items) {
    if (t.type === "EPIC" || t.type === "SUBTASK") continue;
    const pts = t.storyPoints ?? 0;
    total++;
    totalPts += pts;
    if (t.status === "DONE") {
      done++;
      donePts += pts;
    }
  }
  return { tickets: ratio(done, total), points: ratio(donePts, totalPts) };
}
