"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fold } from "@/lib/mentions";
import { cn } from "@/lib/utils";

type Value = string | number | null;
export type FieldOption<V extends Value> = { value: V; label: string; icon?: React.ReactNode };

type Props<V extends Value> = {
  label: string;
  value: V;
  options: FieldOption<V>[];
  onChange: (v: V) => void;
  /** Chữ hiện ở nút khi giá trị không nằm trong danh sách (đang tải, sprint đã đóng…). */
  valueLabel?: string | null;
  /** Thay nút mặc định, vd. lozenge trạng thái. */
  trigger?: React.ReactElement;
  /** Có viền như ô nhập, dùng trong form. */
  bordered?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

/** Danh sách ngắn không cần thấy ô tìm, nhưng ô vẫn nhận focus để dùng mũi tên và gõ để lọc. */
const SHOW_SEARCH_FROM = 7;

/** Bấm vào giá trị để chọn giá trị khác, có tìm không dấu. */
function FieldSelect<V extends Value>({ label, value, options, onChange, valueLabel, trigger, bordered, ...aria }: Props<V>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const text = current?.label ?? valueLabel ?? "Không có";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        {...aria}
        aria-label={`${label}: ${text}`}
        render={
          trigger ?? (
            <Button variant="ghost" className={cn("w-full justify-start px-2 font-normal", bordered && "border-input px-2.5")} />
          )
        }
      >
        {current?.icon}
        <span className={cn("truncate", value === null && !trigger && "text-muted-foreground")}>{text}</span>
        <ChevronDown className="ml-auto size-4 opacity-60" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        <Command
          label={label}
          defaultValue={String(value)}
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
                data-checked={o.value === value}
                onSelect={() => {
                  setOpen(false);
                  if (o.value !== value) onChange(o.value);
                }}
              >
                {o.icon}
                <span className="truncate">{o.label}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default FieldSelect;
