"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import BlockEditor from "@/components/BlockEditor";
import { Loading } from "@/components/PageState";
import TicketPicker from "@/components/TicketPicker";
import { StatusBadge, TypeBadge } from "@/components/TicketBadges";
import { btnDanger, btnLink, btnPrimary, btnSecondary, cardClass, errorMessage, errorText, inputClass, labelClass, sectionTitle } from "@/lib/ui";
import { useGetUsersQuery } from "@/state/api";
import {
  WbsNodeInput,
  useDeleteWbsNodeMutation,
  useGetWbsNodeQuery,
  useLinkTicketMutation,
  useUnlinkTicketMutation,
  useUpdateWbsNodeMutation,
} from "@/state/wbsApi";

type Props = { id: number; descendantCount: number; onDeleted: () => void };

const WbsNodeDetail = ({ id, descendantCount, onDeleted }: Props) => {
  const { data: node, isLoading, error } = useGetWbsNodeQuery(id);
  const { data: users } = useGetUsersQuery();
  const [update] = useUpdateWbsNodeMutation();
  const [remove, { isLoading: deleting }] = useDeleteWbsNodeMutation();
  const [link] = useLinkTicketMutation();
  const [unlink] = useUnlinkTicketMutation();
  const [name, setName] = useState("");
  const [estimate, setEstimate] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!node) return;
    setName(node.name);
    setEstimate(node.estimate === null ? "" : String(node.estimate));
    setDesc(node.description ?? "");
  }, [node]);
  useEffect(() => {
    setEditingDesc(false);
    setErr(null);
  }, [id]);

  if (isLoading) return <div className={cardClass}><Loading /></div>;
  if (error || !node) return <div className={`${cardClass} text-sm text-muted`}>Không tìm thấy node.</div>;

  const save = async (patch: WbsNodeInput) => {
    setErr(null);
    try {
      await update({ id, patch }).unwrap();
    } catch (e) {
      setErr(errorMessage(e));
    }
  };
  const run = async (p: Promise<unknown>) => {
    setErr(null);
    try {
      await p;
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  const onDelete = async () => {
    const extra = descendantCount > 0 ? ` và ${descendantCount} node con` : "";
    if (!window.confirm(`Xóa node ${node.code} "${node.name}"${extra}? Không thể hoàn tác.`)) return;
    await run(remove(id).unwrap().then(onDeleted));
  };

  return (
    <div className={`${cardClass} space-y-6`}>
      <div className="flex items-start gap-2">
        <span className="shrink-0 rounded-md bg-subtle px-2 py-1 font-mono text-sm text-ink-2 tabular-nums">{node.code}</span>
        <input
          aria-label="Tên node"
          className="w-full rounded-md border border-transparent bg-transparent px-2 py-0.5 text-lg font-semibold text-ink transition-colors hover:border-line-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() !== node.name && save({ name })}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </div>
      {err && <p role="alert" className={errorText}>{err}</p>}

      <div className="grid grid-cols-2 gap-4 text-sm">
        <label className={`${labelClass} space-y-1`}>
          <span>Người phụ trách</span>
          <select
            className={inputClass}
            value={node.owner?.id ?? ""}
            onChange={(e) => save({ ownerId: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">— Chưa có —</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName}
              </option>
            ))}
          </select>
        </label>
        <label className={`${labelClass} space-y-1`}>
          <span>Ước lượng (giờ)</span>
          <input
            type="number"
            min={0}
            step="0.5"
            className={inputClass}
            value={estimate}
            onChange={(e) => setEstimate(e.target.value)}
            onBlur={() => {
              const v = estimate.trim() === "" ? null : Number(estimate);
              if (v !== node.estimate) save({ estimate: v });
            }}
          />
        </label>
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className={sectionTitle}>Mô tả</h3>
          {!editingDesc && (
            <button type="button" className={btnLink} onClick={() => setEditingDesc(true)}>
              Sửa
            </button>
          )}
        </div>
        {editingDesc ? (
          <div className="space-y-2">
            <BlockEditor key={`edit-${id}`} markdown={node.description ?? ""} editable autoFocus onChange={setDesc} />
            <p className="text-xs text-muted">Gõ “/” để chèn tiêu đề, danh sách, bảng, khối code… Kéo tay nắm bên trái để sắp xếp block.</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={btnPrimary}
                onClick={async () => {
                  await save({ description: desc });
                  setEditingDesc(false);
                }}
              >
                Lưu
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setDesc(node.description ?? "");
                  setEditingDesc(false);
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        ) : node.description ? (
          <BlockEditor key={`view-${id}`} markdown={node.description} />
        ) : (
          <p className="text-sm text-muted">Chưa có mô tả.</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className={sectionTitle}>
          Ticket liên kết{" "}
          <span className="text-sm font-normal text-muted">
            ({node.progress.done}/{node.progress.total} Done)
          </span>
        </h3>
        {node.tickets.length === 0 && <p className="text-sm text-muted">Chưa liên kết ticket nào.</p>}
        <ul className="divide-y divide-line">
          {node.tickets.map((t) => (
            <li key={t.id} className="flex items-center gap-2 py-2 text-sm">
              <TypeBadge type={t.type} />
              <Link href={`/tickets/${t.key}`} className="w-16 shrink-0 font-medium text-link hover:underline">
                {t.key}
              </Link>
              <span className="min-w-0 flex-1 truncate">{t.title}</span>
              <StatusBadge status={t.status} />
              <button
                type="button"
                title="Gỡ liên kết"
                aria-label={`Gỡ liên kết ${t.key}`}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                onClick={() => run(unlink({ id, ticketKey: t.key }).unwrap())}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <TicketPicker
          excludeKeys={node.tickets.map((t) => t.key)}
          onPick={(t) => run(link({ id, ticketKey: t.key }).unwrap())}
        />
      </section>

      <div className="flex justify-end border-t border-line pt-4">
        <button type="button" className={btnDanger} disabled={deleting} onClick={onDelete}>
          Xóa node
        </button>
      </div>
    </div>
  );
};

export default WbsNodeDetail;
