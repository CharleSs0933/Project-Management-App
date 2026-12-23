"use client";

import { useState } from "react";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Input } from "@/components/ui/input";
import { popoverClass } from "@/lib/ui";
import { useTicketSearch } from "@/hooks/use-ticket-search";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/state/ticketsApi";

type Props = { onPick: (t: Ticket) => void; excludeKeys?: string[]; placeholder?: string };

/** Ô tìm ticket theo mã hoặc tiêu đề, hiện tối đa 10 kết quả. */
const TicketPicker = ({ onPick, excludeKeys = [], placeholder = "Tìm ticket theo mã hoặc tiêu đề…" }: Props) => {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const { q, results: found, isFetching } = useTicketSearch(text);
  const results = found.filter((t) => !excludeKeys.includes(t.key)).slice(0, 10);

  return (
    <div className="relative">
      <Input
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && q !== "" && (
        <ul className={cn(popoverClass, "absolute z-20 mt-1 max-h-72 w-full overflow-auto py-1")}>
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">{isFetching ? "Đang tìm…" : "Không có ticket phù hợp"}</li>
          )}
          {results.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(t);
                  setText("");
                  setOpen(false);
                }}
              >
                <WorkItemTypeIcon type={t.type} />
                <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{t.key}</span>
                <span className="min-w-0 truncate">{t.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TicketPicker;
