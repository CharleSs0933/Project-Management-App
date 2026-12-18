"use client";

import Link from "next/link";
import ProgressBar from "@/components/ProgressBar";
import UserAvatar from "@/components/UserAvatar";
import { cardClass } from "@/lib/ui";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/labels";
import { useGetSprintProgressQuery } from "@/state/sprintsApi";

const SprintProgressCard = () => {
  const { data, isLoading } = useGetSprintProgressQuery();
  if (isLoading) return <div className={cardClass}>Đang tải...</div>;
  if (!data) {
    return (
      <div className={cardClass}>
        <h2 className="mb-1 text-lg font-semibold">Tiến độ sprint</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Chưa có sprint đang chạy.{" "}
          <Link href="/backlog" className="text-blue-primary hover:underline">
            Vào Backlog
          </Link>
        </p>
      </div>
    );
  }
  const total = STATUS_ORDER.reduce((s, k) => s + data.byStatus[k], 0);
  return (
    <div className={`${cardClass} space-y-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Tiến độ {data.sprint.name}</h2>
        <span className="text-sm text-gray-500">Còn {data.daysLeft} ngày</span>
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
        <div className="flex h-4 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-dark-tertiary">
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
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">
          {STATUS_ORDER.map((s) => (
            <span key={s} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLOR[s] }} />
              {STATUS_LABEL[s]}: {data.byStatus[s]}
            </span>
          ))}
        </div>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-1 font-medium">Người</th>
            <th className="py-1 text-right font-medium">Xong / Được giao</th>
          </tr>
        </thead>
        <tbody>
          {data.byAssignee.map((r) => (
            <tr key={r.user?.id ?? "none"} className="border-t border-gray-100 dark:border-dark-tertiary">
              <td className="flex items-center gap-2 py-1.5">
                <UserAvatar user={r.user} size={22} />
                {r.user?.displayName ?? "Chưa giao"}
              </td>
              <td className="py-1.5 text-right">
                {r.done}/{r.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SprintProgressCard;
