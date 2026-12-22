"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import BlockEditor from "@/components/BlockEditor";
import { Empty, Loading } from "@/components/PageState";
import ProgressBar from "@/components/ProgressBar";
import TicketPicker from "@/components/TicketPicker";
import { StatusBadge, TypeBadge } from "@/components/TicketBadges";
import {
  btnDanger,
  btnLink,
  btnPrimary,
  btnSecondary,
  cardClass,
  errorMessage,
  errorText,
  inputClass,
  labelClass,
  pageClass,
  sectionTitle,
} from "@/lib/ui";
import { useGetUsersQuery } from "@/state/api";
import {
  WbsNodeInput,
  useDeleteWbsNodeMutation,
  useGetWbsNodeQuery,
  useGetWbsTreeQuery,
  useLinkTicketMutation,
  useMoveWbsNodeMutation,
  useUnlinkTicketMutation,
  useUpdateWbsNodeMutation,
} from "@/state/wbsApi";
import AddNodeModal from "../AddNodeModal";
import { contains, countDescendants, findNode, flatten, indentLabel, pathTo } from "../wbsUtils";

export default function WbsNodePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const valid = Number.isInteger(id) && id > 0;
  const { data: node, isLoading, error } = useGetWbsNodeQuery(id, { skip: !valid });
  const { data: tree } = useGetWbsTreeQuery();
  const { data: users } = useGetUsersQuery();
  const [update] = useUpdateWbsNodeMutation();
  const [move] = useMoveWbsNodeMutation();
  const [remove, { isLoading: deleting }] = useDeleteWbsNodeMutation();
  const [link] = useLinkTicketMutation();
  const [unlink] = useUnlinkTicketMutation();

  const [name, setName] = useState("");
  const [estimate, setEstimate] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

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

  const treeNode = useMemo(() => (tree ? findNode(tree, id) : undefined), [tree, id]);
  const crumbs = useMemo(() => (tree ? pathTo(tree, id).slice(0, -1) : []), [tree, id]);
  // Node cha hợp lệ: mọi node trừ chính nó và con cháu của nó.
  const parentOptions = useMemo(
    () => (tree && treeNode ? flatten(tree).filter(({ node: n }) => !contains(treeNode, n.id)) : []),
    [tree, treeNode],
  );

  if (!valid || error) {
    return (
      <div className={pageClass}>
        <BackLink />
        <Empty>Không tìm thấy node WBS này. Có thể nó đã bị xóa.</Empty>
      </div>
    );
  }
  if (isLoading || !node) {
    return (
      <div className={pageClass}>
        <Loading />
      </div>
    );
  }

  const run = async (p: Promise<unknown>) => {
    setErr(null);
    try {
      await p;
      return true;
    } catch (e) {
      setErr(errorMessage(e));
      return false;
    }
  };
  const save = (patch: WbsNodeInput) => run(update({ id, patch }).unwrap());

  const changeParent = (value: string) => {
    const parentId = value ? Number(value) : null;
    if (parentId === node.parentId) return;
    const siblings = parentId === null ? tree ?? [] : findNode(tree ?? [], parentId)?.children ?? [];
    run(move({ id, parentId, position: siblings.length }).unwrap());
  };

  const onDelete = async () => {
    const n = treeNode ? countDescendants(treeNode) : 0;
    const extra = n > 0 ? ` và ${n} node con` : "";
    if (!window.confirm(`Xóa node ${node.code} "${node.name}"${extra}? Không thể hoàn tác.`)) return;
    if (await run(remove(id).unwrap())) router.push(node.parentId ? `/wbs/${node.parentId}` : "/wbs");
  };

  const owners = users?.filter((u) => u.isActive || u.id === node.owner?.id) ?? [];
  const percent = node.progress.total ? Math.round((node.progress.done / node.progress.total) * 100) : 0;

  return (
    <div className={pageClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Đường dẫn" className="flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted">
          <Link href="/wbs" className="hover:text-link hover:underline">
            WBS
          </Link>
          {crumbs.map((c) => (
            <span key={c.id} className="flex items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <Link href={`/wbs/${c.id}`} className="hover:text-link hover:underline">
                {c.code} {c.name}
              </Link>
            </span>
          ))}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span className="text-ink-2" aria-current="page">
            {node.code}
          </span>
        </nav>
        <BackLink />
      </div>

      <div className="flex items-start gap-3">
        <span className="mt-1 shrink-0 rounded-md bg-subtle px-2.5 py-1 font-mono text-sm text-ink-2 tabular-nums">{node.code}</span>
        <input
          aria-label="Tên node"
          className="w-full rounded-md border border-transparent bg-transparent px-2 py-0.5 text-2xl font-bold text-ink transition-colors hover:border-line-strong focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          value={name}
          maxLength={200}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (!name.trim()) setName(node.name);
            else if (name.trim() !== node.name) save({ name: name.trim() });
          }}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </div>
      {err && (
        <p role="alert" className={errorText}>
          {err}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-center justify-between">
              <h2 className={sectionTitle}>Mô tả</h2>
              {!editingDesc && (
                <button type="button" className={btnLink} onClick={() => setEditingDesc(true)}>
                  Sửa
                </button>
              )}
            </div>
            {editingDesc ? (
              <div className="space-y-3">
                <BlockEditor key={`edit-${id}`} markdown={node.description ?? ""} editable autoFocus onChange={setDesc} />
                <p className="text-xs text-muted">
                  Gõ “/” để chèn tiêu đề, danh sách, bảng, khối code… Kéo tay nắm bên trái để sắp xếp block.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={async () => {
                      if (await save({ description: desc.trim() || null })) setEditingDesc(false);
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
              <button
                type="button"
                onClick={() => setEditingDesc(true)}
                className="w-full rounded-md border border-dashed border-line-strong px-3 py-6 text-sm text-muted transition-colors hover:border-primary hover:text-link"
              >
                Chưa có mô tả. Bấm để viết.
              </button>
            )}
          </section>

          <section className={`${cardClass} space-y-3`}>
            <h2 className={sectionTitle}>
              Ticket liên kết{" "}
              <span className="text-sm font-normal text-muted">
                ({node.progress.done}/{node.progress.total} Done)
              </span>
            </h2>
            {node.tickets.length === 0 && <p className="text-sm text-muted">Chưa liên kết ticket nào.</p>}
            <ul className="divide-y divide-line">
              {node.tickets.map((t) => (
                <li key={t.id} className="flex items-center gap-2 py-2 text-sm">
                  <TypeBadge type={t.type} />
                  <Link href={`/tickets/${t.key}`} className="w-20 shrink-0 font-medium text-link hover:underline">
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
            <TicketPicker excludeKeys={node.tickets.map((t) => t.key)} onPick={(t) => run(link({ id, ticketKey: t.key }).unwrap())} />
          </section>
        </div>

        <aside className="space-y-6">
          <section className={`${cardClass} space-y-4`}>
            <h2 className={sectionTitle}>Thông tin</h2>
            <label className={`${labelClass} space-y-1`}>
              <span>Node cha</span>
              <select className={inputClass} value={node.parentId ?? ""} onChange={(e) => changeParent(e.target.value)}>
                <option value="">— Node gốc (cấp cao nhất) —</option>
                {parentOptions.map(({ node: n, depth }) => (
                  <option key={n.id} value={n.id}>
                    {indentLabel(n, depth)}
                  </option>
                ))}
              </select>
            </label>
            <label className={`${labelClass} space-y-1`}>
              <span>Người phụ trách</span>
              <select
                className={inputClass}
                value={node.owner?.id ?? ""}
                onChange={(e) => save({ ownerId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">— Chưa có —</option>
                {owners.map((u) => (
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
            <ProgressBar percent={percent} label={`Tiến độ ticket (${node.progress.done}/${node.progress.total})`} />
          </section>

          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-center justify-between">
              <h2 className={sectionTitle}>Node con</h2>
              <button type="button" className={btnLink} onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" aria-hidden /> Thêm
              </button>
            </div>
            {treeNode && treeNode.children.length > 0 ? (
              <ul className="space-y-1">
                {treeNode.children.map((c) => (
                  <li key={c.id}>
                    <Link href={`/wbs/${c.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-subtle">
                      <span className="font-mono text-xs text-muted tabular-nums">{c.code}</span>
                      <span className="min-w-0 flex-1 truncate text-ink">{c.name}</span>
                      {c.progress.total > 0 && (
                        <span className="text-xs tabular-nums text-muted">
                          {c.progress.done}/{c.progress.total}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Chưa có node con.</p>
            )}
          </section>

          <button type="button" className={`${btnDanger} w-full`} disabled={deleting} onClick={onDelete}>
            <Trash2 className="h-4 w-4" aria-hidden /> Xóa node
          </button>
        </aside>
      </div>

      <AddNodeModal
        isOpen={adding}
        parentId={id}
        tree={tree ?? []}
        onClose={() => setAdding(false)}
        onCreated={(n, openIt) => {
          setAdding(false);
          if (openIt) router.push(`/wbs/${n.id}`);
        }}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/wbs" className={btnSecondary}>
      <ArrowLeft className="h-4 w-4" aria-hidden /> Về cây WBS
    </Link>
  );
}
