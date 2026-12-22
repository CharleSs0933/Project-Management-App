import Link from "next/link";
import PriorityIcon from "@/components/PriorityIcon";
import StatusLozenge from "@/components/StatusLozenge";
import UserAvatar from "@/components/UserAvatar";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Badge } from "@/components/ui/badge";
import type { Ticket } from "@/state/ticketsApi";

type Props = {
  ticket: Ticket;
  /** Hiện tên sprint (danh sách gom nhiều sprint). */
  showSprint?: boolean;
  /** Hành động ở cuối dòng. */
  children?: React.ReactNode;
};

/** Một dòng ticket 40px, dùng chung cho mọi danh sách. */
const WorkItemRow = ({ ticket, showSprint, children }: Props) => (
  <div className="flex h-10 items-center gap-2 px-2 text-sm transition-colors hover:bg-accent sm:gap-3">
    <WorkItemTypeIcon type={ticket.type} />
    <Link
      href={`/tickets/${ticket.key}`}
      draggable={false}
      className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums hover:underline sm:w-16"
    >
      {ticket.key}
    </Link>
    <Link href={`/tickets/${ticket.key}`} draggable={false} className="min-w-0 flex-1 truncate hover:underline">
      {ticket.title}
    </Link>
    {ticket.subtaskCount > 0 && (
      <span className="hidden shrink-0 text-xs text-muted-foreground md:inline">{ticket.subtaskCount} sub-task</span>
    )}
    {showSprint && ticket.sprintName && (
      <span className="hidden shrink-0 text-xs text-muted-foreground md:inline">{ticket.sprintName}</span>
    )}
    {ticket.epicKey && (
      <Badge variant="discovery" className="hidden md:inline-flex">
        {ticket.epicKey}
      </Badge>
    )}
    <StatusLozenge status={ticket.status} />
    <span className="hidden w-6 text-right text-xs text-muted-foreground tabular-nums sm:inline" title="Story point">
      {ticket.storyPoints ?? "–"}
    </span>
    <PriorityIcon priority={ticket.priority} />
    <UserAvatar user={ticket.assignee} size={24} />
    {children}
  </div>
);

export default WorkItemRow;
