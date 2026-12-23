"use client";

import Link from "next/link";
import ProgressBar from "@/components/ProgressBar";
import UserAvatar from "@/components/UserAvatar";
import { LoadError } from "@/components/PageState";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cardClass, sectionTitle } from "@/lib/ui";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import { useGetSprintProgressQuery } from "@/state/sprintsApi";

const SprintProgressCard = () => {
  const { data, isLoading, isError, isFetching, refetch } = useGetSprintProgressQuery();
  if (isLoading) {
    return (
      <div className={cn(cardClass, "space-y-5")} role="status" aria-label="Đang tải tiến độ sprint">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-8" />
        <Skeleton className="h-3" />
        <Skeleton className="h-32" />
      </div>
    );
  }
  if (isError && !data) {
    return <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được tiến độ sprint.</LoadError>;
  }
  if (!data) {
    return (
      <div className={cardClass}>
        <h2 className={cn(sectionTitle, "mb-1")}>Tiến độ sprint</h2>
        <p className="text-sm text-muted-foreground">
          Chưa có sprint đang chạy.{" "}
          <Link href="/backlog" className="text-primary hover:underline">
            Vào Backlog
          </Link>
        </p>
      </div>
    );
  }
  const total = STATUS_ORDER.reduce((s, k) => s + data.byStatus[k], 0);
  return (
    <section className={cn(cardClass, "space-y-5")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={sectionTitle}>Tiến độ {data.sprint.name}</h2>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Còn {data.daysLeft} ngày</span>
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
        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={STATUS_ORDER.map((s) => `${STATUS_LABEL[s]}: ${data.byStatus[s]}`).join(", ")}>
          {total > 0 &&
            STATUS_ORDER.map((s) =>
              data.byStatus[s] ? (
                <div
                  key={s}
                  title={`${STATUS_LABEL[s]}: ${data.byStatus[s]}`}
                  className={STATUS_DOT[s]}
                  style={{ width: `${(data.byStatus[s] * 100) / total}%` }}
                />
              ) : null,
            )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
          {STATUS_ORDER.map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", STATUS_DOT[s])} aria-hidden />
              {STATUS_LABEL[s]}: {data.byStatus[s]}
            </span>
          ))}
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-8 text-xs text-muted-foreground">Người</TableHead>
            <TableHead className="h-8 text-right text-xs text-muted-foreground">Xong / Được giao</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.byAssignee.map((r) => (
            <TableRow key={r.user?.id ?? "none"} className="h-10 hover:bg-transparent">
              <TableCell className="py-1">
                <span className="flex items-center gap-2">
                  <UserAvatar user={r.user} size={24} />
                  {r.user?.displayName ?? "Chưa giao"}
                </span>
              </TableCell>
              <TableCell className="py-1 text-right tabular-nums">
                {r.done}/{r.total}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
};

export default SprintProgressCard;
