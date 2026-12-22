"use client";

import { format } from "date-fns";
import UserAvatar from "@/components/UserAvatar";
import { Activity, useGetActivitiesQuery } from "@/state/ticketsApi";

const FIELD_LABEL: Record<string, string> = {
  status: "Trạng thái",
  priority: "Độ ưu tiên",
  assignee: "Người được giao",
  reviewer: "Người review",
  epic: "Epic",
  parent: "Ticket cha",
  sprint: "Sprint",
  type: "Loại",
  title: "Tiêu đề",
  storyPoints: "Story point",
  severity: "Mức độ nghiêm trọng",
  dueDate: "Hạn",
  description: "mô tả",
  stepsToReproduce: "các bước tái hiện",
  environment: "môi trường",
};

export function describeActivity(a: Activity): string {
  switch (a.kind) {
    case "CREATED":
      return "đã tạo ticket";
    case "DELETED":
      return "đã xóa ticket";
    case "COMMENT_ADDED":
      return "đã thêm một comment";
    case "COMMENT_EDITED":
      return "đã sửa một comment";
    case "COMMENT_DELETED":
      return "đã xóa một comment";
    case "ATTACHMENT_ADDED":
      return `đã đính kèm file: ${a.newValue ?? ""}`;
    case "ATTACHMENT_DELETED":
      return `đã xóa file: ${a.oldValue ?? ""}`;
    default: {
      const name = FIELD_LABEL[a.field ?? ""] ?? a.field ?? "";
      if (a.oldValue === null && a.newValue === null) return `đã sửa ${name}`;
      return `đổi ${name}: ${a.oldValue ?? "—"} → ${a.newValue ?? "—"}`;
    }
  }
}

const ActivityList = ({ ticketKey }: { ticketKey: string }) => {
  const { data, isLoading } = useGetActivitiesQuery(ticketKey);
  if (isLoading) return <p className="text-sm text-muted-foreground">Đang tải...</p>;
  if (!data?.length) return <p className="text-sm text-muted-foreground">Chưa có lịch sử</p>;
  return (
    <ul className="space-y-3.5">
      {data.map((a) => (
        <li key={a.id} className="flex items-start gap-2 text-sm">
          <UserAvatar user={a.actor} size={24} />
          <div className="min-w-0 leading-relaxed text-muted-foreground">
            <strong className="font-semibold text-foreground">{a.actor.displayName}</strong> {describeActivity(a)}
            <span className="ml-2 text-xs text-muted-foreground">{format(new Date(a.createdAt), "HH:mm dd/MM/yyyy")}</span>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ActivityList;
