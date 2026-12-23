"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import AttachmentList from "@/components/Attachments/AttachmentList";
import FileIcon from "@/components/Attachments/FileIcon";
import FilePicker from "@/components/Attachments/FilePicker";
import {
  formatBytes,
  isImageName,
  useDeleteAttachmentMutation,
  useUploadCommentAttachmentsMutation,
} from "@/state/attachmentsApi";
import { toast } from "sonner";
import MentionInput from "@/components/MentionInput";
import UserAvatar from "@/components/UserAvatar";
import TimeAgo from "@/components/TimeAgo";
import { LoadError } from "@/components/PageState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/hooks/use-confirm";
import { errorMessage } from "@/lib/ui";
import { renderMentions } from "@/lib/mentions";
import { useGetUsersQuery, useMeQuery } from "@/state/api";
import {
  Comment,
  useAddCommentMutation,
  useDeleteCommentMutation,
  useEditCommentMutation,
  useGetCommentsQuery,
} from "@/state/commentsApi";

function CommentItem({ c, ticketKey, mine }: { c: Comment; ticketKey: string; mine: boolean }) {
  const { data: users } = useGetUsersQuery();
  const [edit, { isLoading }] = useEditCommentMutation();
  const [del] = useDeleteCommentMutation();
  const [delFile] = useDeleteAttachmentMutation();
  const [confirmDialog, confirm] = useConfirm();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.body);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    try {
      await edit({ id: c.id, key: ticketKey, body: draft }).unwrap();
      setEditing(false);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: "Xóa comment?", description: "Comment và file đính kèm của nó sẽ bị xóa.", action: "Xóa comment" });
    if (!ok) return;
    try {
      await del({ id: c.id, key: ticketKey }).unwrap();
    } catch (err) {
      toast.error("Chưa xóa được comment", { description: errorMessage(err) });
    }
  };

  return (
    <li className="flex gap-3">
      <UserAvatar user={c.author} size={28} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2 text-sm">
          <strong>{c.author.displayName}</strong>
          <TimeAgo date={c.createdAt} className="text-xs text-muted-foreground" />
          {c.editedAt && <span className="text-xs text-muted-foreground">(đã sửa)</span>}
          {mine && !editing && (
            <span className="ml-auto flex">
              <Button variant="ghost" size="xs" onClick={() => { setDraft(c.body); setEditing(true); }}>
                Sửa
              </Button>
              <Button variant="ghost" size="xs" onClick={remove}>
                Xóa
              </Button>
            </span>
          )}
        </div>
        {editing ? (
          <div className="mt-1 space-y-2">
            <MentionInput value={draft} onChange={setDraft} users={users ?? []} />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button onClick={save} disabled={isLoading || !draft.trim()}>
                Lưu
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Hủy
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground">{renderMentions(c.body)}</p>
        )}
        {c.attachments.length > 0 && (
          <div className="mt-2">
            <AttachmentList
              items={c.attachments}
              canDelete={() => mine}
              onDelete={(a) =>
                delFile({ id: a.id, key: ticketKey })
                  .unwrap()
                  .catch((err) => setError(errorMessage(err)))
              }
            />
          </div>
        )}
        {!editing && error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
        {confirmDialog}
      </div>
    </li>
  );
}

/** File chờ gửi: ảnh xem trước bằng object URL (thu hồi khi bỏ), file khác hiện tên + dung lượng. */
function PendingFiles({ files, onRemove }: { files: File[]; onRemove: (i: number) => void }) {
  const [urls, setUrls] = useState<(string | null)[]>([]);
  useEffect(() => {
    const next = files.map((f) => (isImageName(f.name) ? URL.createObjectURL(f) : null));
    setUrls(next);
    return () => next.forEach((u) => u && URL.revokeObjectURL(u));
  }, [files]);
  if (files.length === 0) return null;
  const removeBtn = (i: number, name: string) => (
    <button
      type="button"
      aria-label={`Bỏ ${name}`}
      onClick={() => onRemove(i)}
      className="absolute right-0.5 top-0.5 rounded-sm bg-card/90 p-0.5 text-muted-foreground shadow-sm hover:text-destructive"
    >
      <X size={12} />
    </button>
  );
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map((f, i) => {
        const url = urls[i];
        return url ? (
          <li key={url} className="relative h-16 w-16 overflow-hidden rounded-sm border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={f.name} className="h-full w-full object-cover" />
            {removeBtn(i, f.name)}
          </li>
        ) : (
          <li key={`${i}-${f.name}`} className="relative flex h-16 max-w-56 items-center gap-2 rounded-sm border border-border bg-card py-2 pl-2 pr-6">
            <FileIcon name={f.name} size={16} />
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-foreground" title={f.name}>
                {f.name}
              </span>
              <span className="block text-xs text-muted-foreground">{formatBytes(f.size)}</span>
            </span>
            {removeBtn(i, f.name)}
          </li>
        );
      })}
    </ul>
  );
}

const CommentList = ({ ticketKey }: { ticketKey: string }) => {
  const { data: comments, isLoading, isError, isFetching, refetch } = useGetCommentsQuery(ticketKey);
  const { data: me } = useMeQuery();
  const { data: users } = useGetUsersQuery();
  const [add, { isLoading: adding }] = useAddCommentMutation();
  const [uploadFiles, { isLoading: uploading }] = useUploadCommentAttachmentsMutation();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState<File[]>([]);
  // Comment đã tạo nhưng tải file lỗi: lần Gửi sau chỉ tải lại file vào comment này.
  const [retryCommentId, setRetryCommentId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = adding || uploading;

  const send = async () => {
    let commentId = retryCommentId;
    if (commentId === null) {
      try {
        commentId = (await add({ key: ticketKey, body }).unwrap()).id;
        setBody("");
        setError(null);
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
    }
    if (pending.length === 0) return;
    try {
      await uploadFiles({ commentId, key: ticketKey, files: pending }).unwrap();
      setPending([]);
      setRetryCommentId(null);
      setError(null);
    } catch (err) {
      setRetryCommentId(commentId);
      setError(`Comment đã gửi nhưng chưa tải được file: ${errorMessage(err)}. Bấm "Tải lại file" để thử lại.`);
    }
  };

  return (
    <div className="space-y-4">
      {isLoading && (
        <div role="status" aria-label="Đang tải comment" className="flex gap-3">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="h-14 flex-1" />
        </div>
      )}
      {!comments && isError && <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được comment.</LoadError>}
      {comments && comments.length === 0 && <p className="text-sm text-muted-foreground">Chưa có comment</p>}
      <ul className="space-y-5">
        {comments?.map((c) => (
          <CommentItem key={c.id} c={c} ticketKey={ticketKey} mine={c.author.id === me?.user.id} />
        ))}
      </ul>
      <div className="space-y-2 border-t border-border pt-4">
        <FilePicker onFiles={(files) => setPending((p) => [...p, ...files])} disabled={sending}>
          {retryCommentId === null && (
            <MentionInput value={body} onChange={setBody} users={users ?? []} placeholder="Viết comment... gõ @ để nhắc tên" />
          )}
        </FilePicker>
        <PendingFiles files={pending} onRemove={(i) => setPending((p) => p.filter((_, j) => j !== i))} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {retryCommentId === null ? (
          <Button onClick={send} disabled={sending || !body.trim()}>
            {sending ? "Đang gửi…" : "Gửi comment"}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={send} disabled={sending || pending.length === 0}>
              Tải lại file
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setRetryCommentId(null);
                setPending([]);
                setError(null);
              }}
            >
              Bỏ qua
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommentList;
