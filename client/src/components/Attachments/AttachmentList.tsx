"use client";

import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import { iconBtn } from "@/lib/ui";
import { Attachment, attachmentUrl, formatBytes, isImage } from "@/state/attachmentsApi";
import FileIcon from "./FileIcon";

type Props = {
  items: Attachment[];
  canDelete: (a: Attachment) => boolean;
  onDelete: (a: Attachment) => void;
};

/** Ảnh: hàng thumbnail, bấm để xem cỡ lớn. File khác: danh sách có biểu tượng, dung lượng, nút tải. */
export default function AttachmentList({ items, canDelete, onDelete }: Props) {
  const [open, setOpen] = useState<Attachment | null>(null);
  if (items.length === 0) return null;

  const images = items.filter(isImage);
  const files = items.filter((a) => !isImage(a));

  const remove = (a: Attachment) => {
    if (!confirm(`Xóa "${a.fileName}"?`)) return;
    onDelete(a);
    setOpen(null);
  };

  return (
    <div className="space-y-2">
      {images.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {images.map((a) => (
            <li key={a.id} className="group relative">
              <button
                type="button"
                title={a.fileName}
                onClick={() => setOpen(a)}
                className="block h-24 w-24 overflow-hidden rounded-lg border border-border transition-opacity hover:opacity-90"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={attachmentUrl(a.id)} alt={a.fileName} loading="lazy" className="h-full w-full object-cover" />
              </button>
              {canDelete(a) && (
                <button
                  type="button"
                  aria-label={`Xóa ${a.fileName}`}
                  onClick={() => remove(a)}
                  className="absolute right-1 top-1 hidden rounded-md bg-card/90 p-1 text-destructive shadow-sm group-focus-within:block group-hover:block"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {files.map((a) => {
            const pdf = a.mimeType === "application/pdf";
            return (
              <li key={a.id} className="flex items-center gap-3 bg-card px-3 py-2">
                <FileIcon name={a.fileName} />
                <div className="min-w-0 flex-1">
                  <a
                    href={attachmentUrl(a.id)}
                    // PDF mở tab mới để xem; file khác server trả về dạng tải xuống.
                    {...(pdf ? { target: "_blank", rel: "noreferrer" } : { download: a.fileName })}
                    className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                    title={a.fileName}
                  >
                    {a.fileName}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(a.size)} · {a.uploader.displayName ?? a.uploader.username}
                  </p>
                </div>
                <a href={attachmentUrl(a.id)} download={a.fileName} aria-label={`Tải ${a.fileName}`} className={iconBtn}>
                  <Download size={16} />
                </a>
                {canDelete(a) && (
                  <button
                    type="button"
                    aria-label={`Xóa ${a.fileName}`}
                    onClick={() => remove(a)}
                    className={`${iconBtn} hover:text-destructive`}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Modal isOpen={open !== null} onClose={() => setOpen(null)} name={open?.fileName ?? ""}>
        {open && (
          <div className="space-y-3">
            <a href={attachmentUrl(open.id)} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={attachmentUrl(open.id)} alt={open.fileName} className="mx-auto max-h-[70vh] max-w-full" />
            </a>
            <div className="flex justify-end gap-4">
              <a
                href={attachmentUrl(open.id)}
                download={open.fileName}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <Download size={14} /> Tải về
              </a>
              {canDelete(open) && (
                <button
                  type="button"
                  onClick={() => remove(open)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-destructive hover:underline"
                >
                  <Trash2 size={14} /> Xóa
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
