import { Badge } from "@/components/ui/badge";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/work-item-meta";
import type { TicketStatus } from "@/state/ticketsApi";

const StatusLozenge = ({ status }: { status: TicketStatus }) => (
  <Badge variant={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
);

export default StatusLozenge;
