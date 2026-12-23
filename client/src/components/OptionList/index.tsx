"use client";

import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { fold } from "@/lib/mentions";

export type OptionValue = string | number | null;
export type Option<V extends OptionValue> = { value: V; label: string; icon?: React.ReactNode; /** Độ thụt lề khi danh sách là cây. */ depth?: number };

type Props<V extends OptionValue> = {
  label: string;
  options: Option<V>[];
  selected: V[];
  onSelect: (v: V) => void;
};

/** Danh sách ngắn không cần thấy ô tìm, nhưng ô vẫn nhận focus để dùng mũi tên và gõ để lọc. */
const SHOW_SEARCH_FROM = 7;

/** Nội dung popover chọn giá trị, có tìm không dấu. Dùng chung cho trường và bộ lọc. */
function OptionList<V extends OptionValue>({ label, options, selected, onSelect }: Props<V>) {
  return (
    <Command
      label={label}
      defaultValue={selected.length ? String(selected[0]) : undefined}
      filter={(_v, search, keywords) => (fold(keywords?.join(" ") ?? "").includes(fold(search)) ? 1 : 0)}
    >
      <div className={options.length < SHOW_SEARCH_FROM ? "sr-only" : undefined}>
        <CommandInput placeholder="Tìm…" />
      </div>
      <CommandList className="p-1">
        {options.map((o) => (
          <CommandItem
            key={String(o.value)}
            value={String(o.value)}
            keywords={[o.label]}
            data-checked={selected.includes(o.value)}
            aria-checked={selected.includes(o.value)}
            onSelect={() => onSelect(o.value)}
            style={o.depth ? { paddingLeft: 8 + o.depth * 16 } : undefined}
          >
            {o.icon}
            <span className="truncate">{o.label}</span>
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

export default OptionList;
