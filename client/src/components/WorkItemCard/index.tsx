import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { format, parseISO } from "date-fns";
import PriorityIcon from "@/components/PriorityIcon";
import UserAvatar from "@/components/UserAvatar";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Badge } from "@/components/ui/badge";
import { dueTone } from "@/lib/work-item-meta";
import type { Ticket } from "@/state/ticketsApi";

/** Thẻ ticket trên board: tiêu đề → epic / ticket cha → hạn → loại, mã, ưu tiên, điểm, người. */
const WorkItemCard = ({ ticket, action }: { ticket: Ticket; action?: React.ReactNode }) => {
  const tone = ticket.dueDate && dueTone(ticket.dueDate, ticket.status);
  const inReview = ticket.status === "IN_REVIEW" && ticket.reviewer;
  return (
    <div className="space-y-2 rounded-md bg-card p-3 text-card-foreground shadow-raised transition-colors hover:bg-accent">
      <div className="flex items-start justify-between gap-1">
        <Link href={`/tickets/${ticket.key}`} draggable={false} className="line-clamp-3 text-sm hover:underline">
          {ticket.title}
        </Link>
        {action}
      </div>
      {(ticket.epicKey || ticket.parentKey) && (
        <div className="flex flex-wrap gap-1">
          {ticket.epicKey && <Badge variant="discovery">{ticket.epicKey}</Badge>}
          {ticket.parentKey && <Badge variant="outline">Thuộc {ticket.parentKey}</Badge>}
        </div>
      )}
      {ticket.dueDate && (
        <Badge variant={tone || "ghost"} className={tone ? "" : "px-0 font-normal text-muted-foreground"}>
          <CalendarClock aria-hidden />
          <span className="sr-only">{tone === "danger" ? "Quá hạn" : "Hạn"}</span>
          {format(parseISO(ticket.dueDate.slice(0, 10)), "dd/MM")}
        </Badge>
      )}
      <div className="flex items-center gap-2">
        <WorkItemTypeIcon type={ticket.type} />
        <span className="text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">{ticket.key}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <PriorityIcon priority={ticket.priority} />
          <span
            className="min-w-5 rounded-full bg-neutral px-1.5 text-center text-xs font-medium text-neutral-foreground tabular-nums"
            title="Story point"
          >
            {ticket.storyPoints ?? "–"}
          </span>
          {inReview && (
            <span
              className="flex items-center gap-1 text-xs text-muted-foreground"
              title={`Người review: ${ticket.reviewer!.displayName}`}
            >
              Review <UserAvatar user={ticket.reviewer} size={24} />
            </span>
          )}
          <UserAvatar user={ticket.assignee} size={24} />
        </div>
      </div>
    </div>
  );
};

export default WorkItemCard;
