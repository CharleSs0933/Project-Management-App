"use client";

import { useMemo, useRef, useState } from "react";
import UserAvatar from "@/components/UserAvatar";
import { inputClass, popoverClass } from "@/lib/ui";
import { fold } from "@/lib/mentions";
import { cn } from "@/lib/utils";
import type { User } from "@/state/api";

type Props = {
  value: string;
  onChange: (v: string) => void;
  users: User[];
  placeholder?: string;
  rows?: number;
};

/** Textarea có gợi ý @mention: chèn dạng @[Tên](id). */
const MentionInput = ({ value, onChange, users, placeholder, rows = 3 }: Props) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    if (query === null) return [];
    const q = fold(query);
    return users
      .filter((u) => u.isActive && (fold(u.displayName).includes(q) || u.username.includes(q)))
      .slice(0, 6);
  }, [query, users]);

  const detect = (text: string, caret: number) => {
    const m = /@([^\s@[\]()]*)$/.exec(text.slice(0, caret));
    setQuery(m ? m[1] : null);
    setActive(0);
  };

  const pick = (u: User) => {
    const el = ref.current;
    if (!el) return;
    const caret = el.selectionStart;
    const before = value.slice(0, caret).replace(/@([^\s@[\]()]*)$/, "");
    const insert = `@[${u.displayName}](${u.id}) `;
    const next = before + insert + value.slice(caret);
    onChange(next);
    setQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + insert.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="relative">
      <textarea
        ref={ref}
        className={inputClass}
        rows={rows}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder ?? "Nội dung"}
        onChange={(e) => {
          onChange(e.target.value);
          detect(e.target.value, e.target.selectionStart);
        }}
        onKeyDown={(e) => {
          if (!matches.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % matches.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a - 1 + matches.length) % matches.length);
          } else if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            pick(matches[active]);
          } else if (e.key === "Escape") {
            setQuery(null);
          }
        }}
        onBlur={() => setTimeout(() => setQuery(null), 150)}
      />
      {matches.length > 0 && (
        <ul className={cn(popoverClass, "absolute z-20 mt-1 w-64 overflow-hidden py-1")} role="listbox">
          {matches.map((u, i) => (
            <li
              key={u.id}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(u);
              }}
              role="option"
              aria-selected={i === active}
              className={cn("flex cursor-pointer items-center gap-2 px-3 py-2 text-sm", i === active && "bg-muted")}
            >
              <UserAvatar user={u} size={22} />
              {u.displayName}
              <span className="text-xs text-muted-foreground">@{u.username}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MentionInput;
