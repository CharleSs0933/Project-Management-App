"use client";

import { useState } from "react";
import AttachmentGrid from "@/components/Attachments/AttachmentGrid";
import ImagePicker from "@/components/Attachments/ImagePicker";
import { errorMessage } from "@/lib/ui";
import {
  Attachment,
  useDeleteAttachmentMutation,
  useUploadTicketAttachmentsMutation,
} from "@/state/attachmentsApi";

export default function TicketAttachments({ ticketKey, items }: { ticketKey: string; items: Attachment[] }) {
  const [upload, { isLoading }] = useUploadTicketAttachmentsMutation();
  const [del] = useDeleteAttachmentMutation();
  const [error, setError] = useState<string | null>(null);

  const add = async (files: File[]) => {
    try {
      await upload({ key: ticketKey, files }).unwrap();
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (a: Attachment) => {
    try {
      await del({ id: a.id, key: ticketKey }).unwrap();
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Ảnh đính kèm ({items.length})</h3>
      <AttachmentGrid items={items} canDelete={() => true} onDelete={remove} />
      <ImagePicker onFiles={add} pasteTarget="window" disabled={isLoading} />
      {isLoading && <p className="mt-1 text-sm text-gray-500">Đang tải ảnh…</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
