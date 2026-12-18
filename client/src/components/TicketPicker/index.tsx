"use client";

import { useEffect, useState } from "react";
import { inputClass } from "@/lib/ui";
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
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && q !== "" && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded border border-gray-200 bg-white shadow-lg dark:border-dark-tertiary dark:bg-dark-secondary">
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-gray-500">{isFetching ? "Đang tìm…" : "Không có ticket phù hợp"}</li>
          )}
          {results.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-dark-tertiary"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(t);
                  setText("");
                  setQ("");
                  setOpen(false);
                }}
              >
                <TypeBadge type={t.type} />
                <span className="font-medium text-blue-primary">{t.key}</span>
                <span className="truncate">{t.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TicketPicker;
