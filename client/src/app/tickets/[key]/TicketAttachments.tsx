"use client";

import { useState } from "react";
import AttachmentList from "@/components/Attachments/AttachmentList";
import FilePicker from "@/components/Attachments/FilePicker";
import { errorMessage, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/utils";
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
    <section>
      <h3 className={cn("mb-2", sectionTitle)}>File đính kèm ({items.length})</h3>
      <AttachmentList items={items} canDelete={() => true} onDelete={remove} />
      <FilePicker onFiles={add} pasteTarget="window" disabled={isLoading} />
      {isLoading && <p className="mt-1 text-sm text-muted-foreground">Đang tải file lên…</p>}
      {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
    </section>
  );
}
