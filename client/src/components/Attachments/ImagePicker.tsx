"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, MSG_BAD_TYPE } from "@/state/attachmentsApi";

type Props = {
  onFiles: (files: File[]) => void;
  /** "window": nhận Ctrl+V ở cả trang (trừ khi đang gõ chữ); "self": chỉ khi focus nằm trong vùng này. */
  pasteTarget?: "window" | "self";
  disabled?: boolean;
  children?: React.ReactNode;
};

function isTyping(el: EventTarget | null): boolean {
  const t = el as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
}

/** Nút "Thêm ảnh" + kéo thả + dán ảnh. `children` (nếu có) nằm trong vùng nhận kéo thả / dán. */
export default function ImagePicker({ onFiles, pasteTarget = "self", disabled, children }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = (list: FileList | File[] | null | undefined) => {
    const all = Array.from(list ?? []);
    if (all.length === 0 || disabled) return;
    const ok = all.filter((f) => ACCEPTED_IMAGE_TYPES.includes(f.type));
    setError(ok.length < all.length ? MSG_BAD_TYPE : null);
    if (ok.length > 0) onFiles(ok);
  };
  const acceptRef = useRef(accept);
  acceptRef.current = accept;

  const filesFromClipboard = (e: ClipboardEvent | React.ClipboardEvent) =>
    Array.from(e.clipboardData?.items ?? [])
      .filter((i) => i.kind === "file")
      .map((i) => i.getAsFile())
      .filter((f): f is File => f !== null);

  useEffect(() => {
    if (pasteTarget !== "window") return;
    const onPaste = (e: ClipboardEvent) => {
      // Đã có picker khác (vd. ô comment) xử lý, hoặc đang ở trong modal: bỏ qua.
      if (e.defaultPrevented || isTyping(e.target)) return;
      if ((e.target as HTMLElement | null)?.closest?.("[role=dialog]")) return;
      const files = filesFromClipboard(e);
      if (files.length === 0) return;
      e.preventDefault();
      acceptRef.current(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pasteTarget]);

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        if (e.dataTransfer.files.length === 0) return;
        e.preventDefault();
        setDragging(false);
        accept(e.dataTransfer.files);
      }}
      onPaste={
        pasteTarget === "self"
          ? (e) => {
              const files = filesFromClipboard(e);
              if (files.length === 0) return;
              e.preventDefault();
              accept(files);
            }
          : undefined
      }
      className={`rounded-md ${dragging ? "bg-primary-soft outline-dashed outline-2 outline-offset-2 outline-primary" : ""}`}
    >
      {children}
      <div className="mt-1 flex items-center gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => input.current?.click()}
          className="inline-flex items-center gap-1 text-sm font-medium text-link hover:underline disabled:opacity-50"
        >
          <ImagePlus size={16} /> Thêm ảnh
        </button>
        <span className="text-xs text-muted">hoặc kéo thả / dán ảnh (Ctrl+V)</span>
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={(e) => {
          accept(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
