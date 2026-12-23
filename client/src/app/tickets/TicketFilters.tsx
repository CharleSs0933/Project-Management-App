"use client";

import { ChevronDown, Search, X } from "lucide-react";
import OptionList, { type Option, type OptionValue } from "@/components/OptionList";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { priorityOptions, statusOptions, typeOptions } from "@/lib/ticket-options";
import { cn } from "@/lib/utils";
import { TICKET_TYPES } from "@/lib/work-item-meta";
import { useGetUsersQuery } from "@/state/api";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import { filterToQuery, TicketFilter, useGetEpicsQuery } from "@/state/ticketsApi";

type FilterSelectProps<V extends OptionValue> = {
  label: string;
  options: Option<V>[];
  selected: V[];
  onChange: (v: V[]) => void;
  /** Chọn được nhiều giá trị; mặc định chọn cái mới thì bỏ cái cũ. */
  multiple?: boolean;
};

function FilterSelect<V extends OptionValue>({ label, options, selected, onChange, multiple }: FilterSelectProps<V>) {
  const on = selected.length > 0;
  const names = selected.map((v) => options.find((o) => o.value === v)?.label ?? "…");
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Lọc ${label}: ${on ? names.join(", ") : "tất cả"}`}
        render={
          <Button
            variant="outline"
            className={cn(
              "max-w-60 font-normal",
              on && "border-primary bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground",
            )}
          />
        }
      >
        <span className="truncate">{on ? `${label}: ${names[0]}` : label}</span>
        {names.length > 1 && <span className="tabular-nums">+{names.length - 1}</span>}
        <ChevronDown className="size-4 opacity-60" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-0 p-0">
        <OptionList
          label={label}
          options={options}
          selected={selected}
          onSelect={(v) =>
            onChange(selected.includes(v) ? selected.filter((x) => x !== v) : multiple ? [...selected, v] : [v])
          }
        />
        {on && (
          <div className="border-t border-border p-1">
            <Button variant="ghost" className="w-full justify-start px-2 font-normal" onClick={() => onChange([])}>
              Bỏ lọc {label.toLowerCase()}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

const one = <V,>(v: V | undefined) => (v === undefined ? [] : [v]);

type Props = { value: TicketFilter; onChange: (f: TicketFilter) => void };

const TicketFilters = ({ value, onChange }: Props) => {
  const { data: users } = useGetUsersQuery();
  const { data: epics } = useGetEpicsQuery();
  const { data: sprints } = useGetSprintsQuery();
  const set = (patch: Partial<TicketFilter>) => onChange({ ...value, ...patch });
  const people = (none: string): Option<number | "none">[] => [
    { value: "none", label: none, icon: <UserAvatar user={null} size={20} /> },
    ...(users ?? []).map((u) => ({ value: u.id, label: u.displayName, icon: <UserAvatar user={u} size={20} /> })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Bộ lọc">
      <div className="relative w-full sm:w-60">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          className="pl-8"
          placeholder="Tìm theo mã hoặc tiêu đề…"
          aria-label="Lọc theo mã hoặc tiêu đề"
          type="search"
          value={value.q ?? ""}
          onChange={(e) => set({ q: e.target.value || undefined })}
        />
      </div>
      <FilterSelect label="Loại" multiple options={typeOptions(TICKET_TYPES)} selected={value.type ?? []} onChange={(type) => set({ type })} />
      <FilterSelect label="Trạng thái" multiple options={statusOptions} selected={value.status ?? []} onChange={(status) => set({ status })} />
      <FilterSelect label="Độ ưu tiên" multiple options={priorityOptions} selected={value.priority ?? []} onChange={(priority) => set({ priority })} />
      <FilterSelect label="Người được giao" options={people("Chưa giao")} selected={one(value.assigneeId)} onChange={([assigneeId]) => set({ assigneeId })} />
      <FilterSelect label="Người review" options={people("Chưa có người review")} selected={one(value.reviewerId)} onChange={([reviewerId]) => set({ reviewerId })} />
      <FilterSelect
        label="Epic"
        options={(epics ?? []).map((e) => ({ value: e.id, label: `${e.key} · ${e.title}` }))}
        selected={one(value.epicId)}
        onChange={([epicId]) => set({ epicId })}
      />
      <FilterSelect
        label="Sprint"
        options={[{ value: "backlog" as const, label: "Backlog" }, ...(sprints ?? []).map((s) => ({ value: s.id, label: s.name }))]}
        selected={one(value.sprint)}
        onChange={([sprint]) => set({ sprint })}
      />
      {filterToQuery(value) && (
        <Button variant="ghost" onClick={() => onChange({})}>
          <X aria-hidden /> Xóa bộ lọc
        </Button>
      )}
    </div>
  );
};

export default TicketFilters;
