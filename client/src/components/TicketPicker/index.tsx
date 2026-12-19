"use client";

import { useEffect, useState } from "react";
import { inputClass, popoverClass } from "@/lib/ui";
import { TypeBadge } from "@/components/TicketBadges";
import { Ticket, useGetTicketsQuery } from "@/state/ticketsApi";

type Props = { onPick: (t: Ticket) => void; excludeKeys?: string[]; placeholder?: string };

/** Ô tìm ticket theo mã hoặc tiêu đề, hiện tối đa 10 kết quả. */
const TicketPicker = ({ onPick, excludeKeys = [], placeholder = "Tìm ticket theo mã hoặc tiêu đề…" }: Props) => {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const { data, isFetching } = useGetTicketsQuery({ q }, { skip: q === "" });
  const results = (data ?? []).filter((t) => !excludeKeys.includes(t.key)).slice(0, 10);

  return (
    <div className="relative">
      <input
        className={inputClass}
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
        <ul className={`${popoverClass} absolute z-20 mt-1 max-h-72 w-full overflow-auto py-1`}>
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted">{isFetching ? "Đang tìm…" : "Không có ticket phù hợp"}</li>
          )}
          {results.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-subtle"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(t);
                  setText("");
                  setQ("");
                  setOpen(false);
                }}
              >
                <TypeBadge type={t.type} />
                <span className="font-medium text-link">{t.key}</span>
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
