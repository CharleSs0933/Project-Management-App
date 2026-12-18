"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Markdown from "@/components/Markdown";
import TicketPicker from "@/components/TicketPicker";
import { StatusBadge, TypeBadge } from "@/components/TicketBadges";
import { btnDanger, btnPrimary, btnSecondary, cardClass, errorMessage, inputClass } from "@/lib/ui";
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

  if (isLoading) return <div className={cardClass}>Đang tải…</div>;
  if (error || !node) return <div className={cardClass}>Không tìm thấy node.</div>;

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
    <div className={`${cardClass} space-y-4`}>
      <div className="flex items-start gap-2">
        <span className="pt-2 font-mono text-sm text-gray-500">{node.code}</span>
        <input
          className={`${inputClass} text-lg font-semibold`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() !== node.name && save({ name })}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}

      <div className="grid grid-cols-2 gap-4 text-sm">
        <label className="space-y-1">
          <span className="text-gray-500">Người phụ trách</span>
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
        <label className="space-y-1">
          <span className="text-gray-500">Ước lượng (giờ)</span>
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
          <h3 className="font-semibold">Mô tả</h3>
          {!editingDesc && (
            <button type="button" className="text-sm text-blue-primary hover:underline" onClick={() => setEditingDesc(true)}>
              Sửa
            </button>
          )}
        </div>
        {editingDesc ? (
          <div className="space-y-2">
            <textarea className={`${inputClass} min-h-40 font-mono text-sm`} value={desc} onChange={(e) => setDesc(e.target.value)} />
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
          <Markdown>{node.description}</Markdown>
        ) : (
          <p className="text-sm text-gray-500">Chưa có mô tả.</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">
          Ticket liên kết{" "}
          <span className="text-sm font-normal text-gray-500">
            ({node.progress.done}/{node.progress.total} Done)
          </span>
        </h3>
        {node.tickets.length === 0 && <p className="text-sm text-gray-500">Chưa liên kết ticket nào.</p>}
        <ul className="divide-y divide-gray-100 dark:divide-dark-tertiary">
          {node.tickets.map((t) => (
            <li key={t.id} className="flex items-center gap-2 py-1.5 text-sm">
              <TypeBadge type={t.type} />
              <Link href={`/tickets/${t.key}`} className="w-16 shrink-0 font-medium text-blue-primary hover:underline">
                {t.key}
              </Link>
              <span className="flex-1 truncate">{t.title}</span>
              <StatusBadge status={t.status} />
              <button
                type="button"
                title="Gỡ liên kết"
                className="rounded px-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                onClick={() => run(unlink({ id, ticketKey: t.key }).unwrap())}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <TicketPicker
          excludeKeys={node.tickets.map((t) => t.key)}
          onPick={(t) => run(link({ id, ticketKey: t.key }).unwrap())}
        />
      </section>

      <div className="border-t border-gray-100 pt-4 dark:border-dark-tertiary">
        <button type="button" className={btnDanger} disabled={deleting} onClick={onDelete}>
          Xóa node
        </button>
      </div>
    </div>
  );
};

export default WbsNodeDetail;
