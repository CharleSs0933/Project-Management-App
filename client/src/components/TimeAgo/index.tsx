import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

const WEEK = 7 * 86_400_000;

/** Dưới 7 ngày ghi tương đối, tooltip luôn có ngày giờ đầy đủ. */
const TimeAgo = ({ date, className }: { date: string; className?: string }) => {
  const d = new Date(date);
  const full = format(d, "HH:mm dd/MM/yyyy");
  return (
    <time dateTime={date} title={full} className={className}>
      {Date.now() - d.getTime() < WEEK ? formatDistanceToNow(d, { addSuffix: true, locale: vi }) : full}
    </time>
  );
};

export default TimeAgo;
