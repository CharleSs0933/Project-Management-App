"use client";

import Link from "next/link";
import ProgressBar from "@/components/ProgressBar";
import UserAvatar from "@/components/UserAvatar";
import { Loading } from "@/components/PageState";
import { cardClass, sectionTitle } from "@/lib/ui";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { useGetSprintProgressQuery } from "@/state/sprintsApi";

const SprintProgressCard = () => {
  const { data, isLoading } = useGetSprintProgressQuery();
  if (isLoading) return <div className={cardClass}><Loading /></div>;
  if (!data) {
    return (
      <div className={cardClass}>
        <h2 className={`${sectionTitle} mb-1`}>Tiến độ sprint</h2>
        <p className="text-sm text-ink-2">
          Chưa có sprint đang chạy.{" "}
          <Link href="/backlog" className="text-link hover:underline">
            Vào Backlog
          </Link>
        </p>
      </div>
    );
  }
  const total = STATUS_ORDER.reduce((s, k) => s + data.byStatus[k], 0);
  return (
    <section className={`${cardClass} space-y-5`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={sectionTitle}>Tiến độ {data.sprint.name}</h2>
        <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-2">Còn {data.daysLeft} ngày</span>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ProgressBar
          percent={data.progress.tickets.percent}
          label={`${data.progress.tickets.done}/${data.progress.tickets.total} ticket xong`}
        />
        <ProgressBar
          percent={data.progress.points.percent}
          label={`${data.progress.points.done}/${data.progress.points.total} point xong`}
        />
      </div>
      <div>
        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-subtle" role="img" aria-label={STATUS_ORDER.map((s) => `${STATUS_LABEL[s]}: ${data.byStatus[s]}`).join(", ")}>
          {total > 0 &&
            STATUS_ORDER.map((s) =>
              data.byStatus[s] ? (
                <div
                  key={s}
                  title={`${STATUS_LABEL[s]}: ${data.byStatus[s]}`}
                  style={{ width: `${(data.byStatus[s] * 100) / total}%`, backgroundColor: STATUS_COLOR[s] }}
                />
              ) : null,
            )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-2">
          {STATUS_ORDER.map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLOR[s] }} />
              {STATUS_LABEL[s]}: {data.byStatus[s]}
            </span>
          ))}
        </div>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-muted">
            <th className="py-2 font-semibold">Người</th>
            <th className="py-2 text-right font-semibold">Xong / Được giao</th>
          </tr>
        </thead>
        <tbody>
          {data.byAssignee.map((r) => (
            <tr key={r.user?.id ?? "none"} className="border-t border-line">
              <td className="flex items-center gap-2 py-2">
                <UserAvatar user={r.user} size={22} />
                {r.user?.displayName ?? "Chưa giao"}
              </td>
              <td className="py-2 text-right tabular-nums">
                {r.done}/{r.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default SprintProgressCard;
