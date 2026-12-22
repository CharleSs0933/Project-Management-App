"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  label: string;
  onSave: (v: string) => void;
  maxLength?: number;
  className?: string;
};

/** Sửa tại chỗ một dòng chữ: Enter hoặc rời ô để lưu, Esc để hủy. Để trống thì trả về giá trị cũ. */
const InlineEdit = ({ value, label, onSave, maxLength, className }: Props) => {
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);
  useEffect(() => setDraft(value), [value]);

  return (
    <input
      aria-label={label}
      className={cn(
        "w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-foreground transition-colors hover:bg-accent focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring focus:outline-hidden",
        className,
      )}
      value={draft}
      maxLength={maxLength}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = draft.trim();
        if (cancelled.current || !next) setDraft(value);
        else if (next !== value) onSave(next);
        cancelled.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
        if (e.key === "Escape") {
          cancelled.current = true;
          e.currentTarget.blur();
        }
      }}
    />
  );
};

export default InlineEdit;
