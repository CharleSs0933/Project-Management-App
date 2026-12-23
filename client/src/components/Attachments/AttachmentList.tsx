"use client";

import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";
import { btnSecondary, iconBtn } from "@/lib/ui";
import { cn } from "@/lib/utils";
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
  const [confirmDialog, confirm] = useConfirm();
  if (items.length === 0) return null;

  const images = items.filter(isImage);
  const files = items.filter((a) => !isImage(a));

  const remove = async (a: Attachment) => {
    if (!(await confirm({ title: "Xóa file đính kèm?", description: `“${a.fileName}” sẽ bị xóa.`, action: "Xóa file" }))) return;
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
                  className="absolute top-1 right-1 rounded-md bg-card/90 p-1 text-destructive opacity-0 shadow-raised group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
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
                    className={cn(iconBtn, "hover:text-destructive")}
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
            <a href={attachmentUrl(open.id)} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={attachmentUrl(open.id)} alt={open.fileName} className="mx-auto max-h-[70vh] max-w-full" />
            </a>
            <div className="flex justify-end gap-2">
              <a
                href={attachmentUrl(open.id)}
                download={open.fileName}
                className={btnSecondary}
              >
                <Download size={14} /> Tải về
              </a>
              {canDelete(open) && (
                <Button variant="destructive" onClick={() => remove(open)}>
                  <Trash2 size={14} /> Xóa file
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
      {confirmDialog}
    </div>
  );
}
