"use client";

import { inputClass } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL, STATUS_ORDER, TICKET_TYPES, TYPE_LABEL } from "@/lib/labels";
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
    <div className="flex flex-wrap items-center gap-1 text-sm">
      <span className="mr-1 text-gray-500">{label}:</span>
      {options.map((o) => {
        const on = sel.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onChange(on ? sel.filter((x) => x !== o) : [...sel, o])}
            className={`rounded-full border px-2 py-0.5 ${
              on
                ? "border-blue-primary bg-blue-primary text-white"
                : "border-gray-300 bg-white text-gray-700 dark:border-dark-tertiary dark:bg-dark-secondary dark:text-gray-200"
            }`}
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
    <div className="space-y-2 rounded-lg bg-white p-4 shadow dark:bg-dark-secondary">
      <div className="flex flex-wrap gap-3">
        <input
          className={`${inputClass} max-w-xs`}
          placeholder="Tìm theo mã hoặc tiêu đề..."
          value={value.q ?? ""}
          onChange={(e) => set({ q: e.target.value || undefined })}
        />
        <select
          className={`${inputClass} max-w-[200px]`}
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
          className={`${inputClass} max-w-[240px]`}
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
