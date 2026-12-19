"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import { Attachment, attachmentUrl } from "@/state/attachmentsApi";

type Props = {
  items: Attachment[];
  canDelete: (a: Attachment) => boolean;
  onDelete: (a: Attachment) => void;
};

/** Hàng ảnh nhỏ; bấm để xem cỡ lớn. */
export default function AttachmentGrid({ items, canDelete, onDelete }: Props) {
  const [open, setOpen] = useState<Attachment | null>(null);
  if (items.length === 0) return null;

  const remove = (a: Attachment) => {
    if (!confirm("Xóa ảnh này?")) return;
    onDelete(a);
    setOpen(null);
  };

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {items.map((a) => (
          <li key={a.id} className="group relative">
            <button
              type="button"
              title={a.fileName}
              onClick={() => setOpen(a)}
              className="block h-24 w-24 overflow-hidden rounded-lg border border-line transition-opacity hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={attachmentUrl(a.id)} alt={a.fileName} loading="lazy" className="h-full w-full object-cover" />
            </button>
            {canDelete(a) && (
              <button
                type="button"
                aria-label={`Xóa ảnh ${a.fileName}`}
                onClick={() => remove(a)}
                className="absolute right-1 top-1 hidden rounded-md bg-surface/90 p-1 text-danger shadow group-focus-within:block group-hover:block"
              >
                <Trash2 size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Modal isOpen={open !== null} onClose={() => setOpen(null)} name={open?.fileName ?? ""}>
        {open && (
          <div className="space-y-3">
            <a href={attachmentUrl(open.id)} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={attachmentUrl(open.id)} alt={open.fileName} className="mx-auto max-h-[70vh] max-w-full" />
            </a>
            {canDelete(open) && (
              <div className="text-right">
                <button type="button" onClick={() => remove(open)} className="inline-flex items-center gap-1 text-sm font-medium text-danger hover:underline">
                  Xóa ảnh
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
