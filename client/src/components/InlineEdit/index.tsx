"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  label: string;
  /** Trả về false nếu chưa lưu được: ô giữ chữ đang gõ và báo lỗi. */
  onSave: (v: string) => void | Promise<boolean>;
  type?: "text" | "number" | "date";
  /** Cho phép xóa trắng để bỏ giá trị; mặc định để trống thì trả về giá trị cũ. */
  allowEmpty?: boolean;
  placeholder?: string;
  maxLength?: number;
  min?: number;
  step?: "any";
  className?: string;
};

/** Sửa tại chỗ một giá trị ngắn: Enter hoặc rời ô để lưu, Esc để hủy. */
const InlineEdit = ({ value, label, onSave, allowEmpty, className, ...input }: Props) => {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const cancelled = useRef(false);
  useEffect(() => setDraft(value), [value]);

  const commit = async (el: HTMLInputElement) => {
    const next = draft.trim();
    const cancel = cancelled.current;
    cancelled.current = false;
    if (cancel) {
      setDraft(value);
      // Ngày gõ dở có value rỗng nên React không tự trả về được.
      el.value = value;
      setInvalid(false);
    } else if (!el.reportValidity()) setInvalid(true);
    else if (!next && !allowEmpty) setDraft(value);
    else setInvalid(next !== value && (await onSave(next)) === false);
  };

  return (
    <input
      {...input}
      aria-label={label}
      aria-invalid={invalid || undefined}
      className={cn(
        "w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-foreground transition-colors hover:bg-accent focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring focus:outline-hidden aria-invalid:border-destructive",
        className,
      )}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commit(e.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
        if (e.key === "Escape") {
          // Esc ở đây chỉ hủy sửa, không đóng hộp thoại chứa ô này.
          e.stopPropagation();
          cancelled.current = true;
          e.currentTarget.blur();
        }
      }}
    />
  );
};

export default InlineEdit;
