"use client";

import { Search } from "lucide-react";
import { cardClass, chipClass, inputClass } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL, STATUS_ORDER, TICKET_TYPES, TYPE_LABEL } from "@/lib/work-item-meta";
import { useGetUsersQuery } from "@/state/api";
import { TicketFilter, useGetEpicsQuery } from "@/state/ticketsApi";

type Props = {
  value: TicketFilter;
  onChange: (f: TicketFilter) => void;
  sprintOptions?: { value: string; label: string }[];
};

function Multi<T extends string>({
  label,
  options,
  labels,
  selected,
  onChange,
}: {
  label: string;
  options: T[];
  labels: Record<T, string>;
  selected: T[] | undefined;
  onChange: (v: T[]) => void;
}) {
  const sel = selected ?? [];
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm" role="group" aria-label={label}>
      <span className="w-24 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      {options.map((o) => {
        const on = sel.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onChange(on ? sel.filter((x) => x !== o) : [...sel, o])}
            className={chipClass(on)}
            aria-pressed={on}
          >
            {labels[o]}
          </button>
        );
      })}
    </div>
  );
}

const TicketFilters = ({ value, onChange, sprintOptions }: Props) => {
  const { data: users } = useGetUsersQuery();
  const { data: epics } = useGetEpicsQuery();
  const set = (patch: Partial<TicketFilter>) => onChange({ ...value, ...patch });

  return (
    <div className={`${cardClass} space-y-3`}>
      <div className="flex flex-wrap gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Tìm theo mã hoặc tiêu đề…"
            aria-label="Tìm ticket"
            type="search"
            value={value.q ?? ""}
            onChange={(e) => set({ q: e.target.value || undefined })}
          />
        </div>
        <select
          className={`${inputClass} max-w-[200px]`}
          aria-label="Người được giao"
          value={value.assigneeId === undefined ? "" : String(value.assigneeId)}
          onChange={(e) =>
            set({ assigneeId: e.target.value === "" ? undefined : e.target.value === "none" ? "none" : Number(e.target.value) })
          }
        >
          <option value="">Mọi người được giao</option>
          <option value="none">Chưa giao</option>
          {users?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName}
            </option>
          ))}
        </select>
        <select
          className={`${inputClass} max-w-[200px]`}
          aria-label="Người review"
          value={value.reviewerId === undefined ? "" : String(value.reviewerId)}
          onChange={(e) =>
            set({ reviewerId: e.target.value === "" ? undefined : e.target.value === "none" ? "none" : Number(e.target.value) })
          }
        >
          <option value="">Mọi người review</option>
          <option value="none">Chưa có người review</option>
          {users?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName}
            </option>
          ))}
        </select>
        <select
          className={`${inputClass} max-w-[240px]`}
          aria-label="Epic"
          value={value.epicId ?? ""}
          onChange={(e) => set({ epicId: e.target.value ? Number(e.target.value) : undefined })}
        >
          <option value="">Mọi epic</option>
          {epics?.map((e) => (
            <option key={e.id} value={e.id}>
              {e.key} · {e.title}
            </option>
          ))}
        </select>
        {sprintOptions && (
          <select
            className={`${inputClass} max-w-[200px]`}
            aria-label="Sprint"
            value={value.sprint === undefined ? "" : String(value.sprint)}
            onChange={(e) =>
              set({ sprint: e.target.value === "" ? undefined : e.target.value === "backlog" ? "backlog" : Number(e.target.value) })
            }
          >
            <option value="">Mọi sprint</option>
            {sprintOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <Multi label="Loại" options={TICKET_TYPES} labels={TYPE_LABEL} selected={value.type} onChange={(type) => set({ type })} />
      <Multi label="Trạng thái" options={STATUS_ORDER} labels={STATUS_LABEL} selected={value.status} onChange={(status) => set({ status })} />
      <Multi label="Độ ưu tiên" options={PRIORITY_ORDER} labels={PRIORITY_LABEL} selected={value.priority} onChange={(priority) => set({ priority })} />
    </div>
  );
};

export default TicketFilters;
