import { TYPE_ICON, TYPE_LABEL } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { TicketType } from "@/state/ticketsApi";

const WorkItemTypeIcon = ({ type, showLabel }: { type: TicketType; showLabel?: boolean }) => {
  const { Icon, color } = TYPE_ICON[type];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 align-middle whitespace-nowrap" title={TYPE_LABEL[type]}>
      <Icon className={cn("size-4 shrink-0", color)} aria-hidden />
      <span className={showLabel ? undefined : "sr-only"}>{TYPE_LABEL[type]}</span>
    </span>
  );
};

export default WorkItemTypeIcon;
