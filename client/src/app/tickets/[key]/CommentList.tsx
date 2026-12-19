"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import AttachmentGrid from "@/components/Attachments/AttachmentGrid";
import ImagePicker from "@/components/Attachments/ImagePicker";
import { useDeleteAttachmentMutation, useUploadCommentAttachmentsMutation } from "@/state/attachmentsApi";
import { format } from "date-fns";
import MentionInput from "@/components/MentionInput";
import UserAvatar from "@/components/UserAvatar";
import { btnPrimary, btnSecondary, errorMessage } from "@/lib/ui";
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
  const [delImage] = useDeleteAttachmentMutation();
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

  return (
    <li className="flex gap-3">
      <UserAvatar user={c.author} size={30} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2 text-sm">
          <strong className="dark:text-white">{c.author.displayName}</strong>
          <span className="text-xs text-gray-500">{format(new Date(c.createdAt), "HH:mm dd/MM/yyyy")}</span>
          {c.editedAt && <span className="text-xs text-gray-500">(đã sửa)</span>}
          {mine && !editing && (
            <span className="ml-auto flex gap-3 text-xs">
              <button className="text-blue-primary hover:underline" onClick={() => { setDraft(c.body); setEditing(true); }}>
                Sửa
              </button>
              <button
                className="text-red-600 hover:underline"
                onClick={() => window.confirm("Xóa comment này?") && del({ id: c.id, key: ticketKey })}
              >
                Xóa
              </button>
            </span>
          )}
        </div>
        {editing ? (
          <div className="mt-1 space-y-2">
            <MentionInput value={draft} onChange={setDraft} users={users ?? []} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button className={btnPrimary} onClick={save} disabled={isLoading || !draft.trim()}>
                Lưu
              </button>
              <button className={btnSecondary} onClick={() => setEditing(false)}>
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm dark:text-gray-200">{renderMentions(c.body)}</p>
        )}
        {c.attachments.length > 0 && (
          <div className="mt-2">
            <AttachmentGrid
              items={c.attachments}
              canDelete={() => mine}
              onDelete={(a) =>
                delImage({ id: a.id, key: ticketKey })
                  .unwrap()
                  .catch((err) => setError(errorMessage(err)))
              }
            />
          </div>
        )}
        {!editing && error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
    </li>
  );
}

/** Ảnh chờ gửi: xem trước bằng object URL, thu hồi khi bỏ. */
function PendingImages({ files, onRemove }: { files: File[]; onRemove: (i: number) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  if (files.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {urls.map((u, i) => (
        <li key={u} className="relative h-16 w-16 overflow-hidden rounded border border-gray-200 dark:border-dark-tertiary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={files[i]?.name ?? ""} className="h-full w-full object-cover" />
          <button
            type="button"
            aria-label="Bỏ ảnh"
            onClick={() => onRemove(i)}
            className="absolute right-0.5 top-0.5 rounded bg-white/90 p-0.5 text-gray-700 shadow"
          >
            <X size={12} />
          </button>
        </li>
      ))}
    </ul>
  );
}

const CommentList = ({ ticketKey }: { ticketKey: string }) => {
  const { data: comments, isLoading } = useGetCommentsQuery(ticketKey);
  const { data: me } = useMeQuery();
  const { data: users } = useGetUsersQuery();
  const [add, { isLoading: adding }] = useAddCommentMutation();
  const [uploadImages, { isLoading: uploading }] = useUploadCommentAttachmentsMutation();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState<File[]>([]);
  // Comment đã tạo nhưng tải ảnh lỗi: lần Gửi sau chỉ tải lại ảnh vào comment này.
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
      await uploadImages({ commentId, key: ticketKey, files: pending }).unwrap();
      setPending([]);
      setRetryCommentId(null);
      setError(null);
    } catch (err) {
      setRetryCommentId(commentId);
      setError(`Comment đã gửi nhưng chưa tải được ảnh: ${errorMessage(err)}. Bấm "Tải lại ảnh" để thử lại.`);
    }
  };

  return (
    <div className="space-y-4">
      {isLoading && <p className="text-sm text-gray-500">Đang tải...</p>}
      {comments && comments.length === 0 && <p className="text-sm text-gray-500">Chưa có comment</p>}
      <ul className="space-y-4">
        {comments?.map((c) => (
          <CommentItem key={c.id} c={c} ticketKey={ticketKey} mine={c.author.id === me?.user.id} />
        ))}
      </ul>
      <div className="space-y-2">
        <ImagePicker onFiles={(files) => setPending((p) => [...p, ...files])} disabled={sending}>
          {retryCommentId === null && (
            <MentionInput value={body} onChange={setBody} users={users ?? []} placeholder="Viết comment... gõ @ để nhắc tên" />
          )}
        </ImagePicker>
        <PendingImages files={pending} onRemove={(i) => setPending((p) => p.filter((_, j) => j !== i))} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {retryCommentId === null ? (
          <button className={btnPrimary} onClick={send} disabled={sending || !body.trim()}>
            {sending ? "Đang gửi…" : "Gửi"}
          </button>
        ) : (
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={send} disabled={sending || pending.length === 0}>
              Tải lại ảnh
            </button>
            <button
              className={btnSecondary}
              onClick={() => {
                setRetryCommentId(null);
                setPending([]);
                setError(null);
              }}
            >
              Bỏ qua
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommentList;
