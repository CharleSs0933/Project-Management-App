"use client";

import { useState } from "react";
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
      </div>
    </li>
  );
}

const CommentList = ({ ticketKey }: { ticketKey: string }) => {
  const { data: comments, isLoading } = useGetCommentsQuery(ticketKey);
  const { data: me } = useMeQuery();
  const { data: users } = useGetUsersQuery();
  const [add, { isLoading: sending }] = useAddCommentMutation();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    try {
      await add({ key: ticketKey, body }).unwrap();
      setBody("");
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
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
        <MentionInput value={body} onChange={setBody} users={users ?? []} placeholder="Viết comment... gõ @ để nhắc tên" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className={btnPrimary} onClick={send} disabled={sending || !body.trim()}>
          Gửi
        </button>
      </div>
    </div>
  );
};

export default CommentList;
