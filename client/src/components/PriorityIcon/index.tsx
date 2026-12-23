import { PRIORITY_ICON, PRIORITY_LABEL } from "@/lib/work-item-meta";
import { cn } from "@/lib/utils";
import type { Priority } from "@/state/ticketsApi";

const PriorityIcon = ({ priority, showLabel }: { priority: Priority; showLabel?: boolean }) => {
  const { Icon, color } = PRIORITY_ICON[priority];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 align-middle whitespace-nowrap" title={PRIORITY_LABEL[priority]}>
      <Icon className={cn("size-4 shrink-0", color)} aria-hidden />
      <span className={showLabel ? undefined : "sr-only"}>{PRIORITY_LABEL[priority]}</span>
    </span>
  );
};

export default PriorityIcon;
