"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import OptionList, { type Option, type OptionValue } from "@/components/OptionList";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type FieldOption<V extends OptionValue> = Option<V>;

type Props<V extends OptionValue> = {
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

/** Bấm vào giá trị để chọn giá trị khác, có tìm không dấu. */
function FieldSelect<V extends OptionValue>({ label, value, options, onChange, valueLabel, trigger, bordered, ...aria }: Props<V>) {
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
        <OptionList
          label={label}
          options={options}
          selected={[value]}
          onSelect={(v) => {
            setOpen(false);
            if (v !== value) onChange(v);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export default FieldSelect;
