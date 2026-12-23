"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import BlockEditor from "@/components/BlockEditor";
import FieldRow from "@/components/FieldRow";
import FieldSelect from "@/components/FieldSelect";
import InlineEdit from "@/components/InlineEdit";
import { Empty, LoadError } from "@/components/PageState";
import ProgressBar from "@/components/ProgressBar";
import TicketPicker from "@/components/TicketPicker";
import WorkItemRow from "@/components/WorkItemRow";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/hooks/use-confirm";
import { personOptions } from "@/lib/ticket-options";
import { btnSecondary, cardClass, errorMessage, pageClass, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/utils";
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
import { countDescendants, findNode, parentOptions, pathTo } from "../wbsUtils";

const columnsClass = "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]";

export default function WbsNodePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const valid = Number.isInteger(id) && id > 0;
  const { data: node, isFetching, error, refetch } = useGetWbsNodeQuery(id, { skip: !valid });
  const { data: tree } = useGetWbsTreeQuery();
  const { data: users } = useGetUsersQuery();
  const [update] = useUpdateWbsNodeMutation();
  const [move] = useMoveWbsNodeMutation();
  const [remove, { isLoading: deleting }] = useDeleteWbsNodeMutation();
  const [link] = useLinkTicketMutation();
  const [unlink] = useUnlinkTicketMutation();

  const [confirmDialog, confirm] = useConfirm();
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (node) setDesc(node.description ?? "");
  }, [node]);
  useEffect(() => setEditingDesc(false), [id]);

  const treeNode = useMemo(() => (tree ? findNode(tree, id) : undefined), [tree, id]);
  const crumbs = useMemo(() => (tree ? pathTo(tree, id).slice(0, -1) : []), [tree, id]);

  const missing = !valid || (error && "status" in error && error.status === 404);
  if (missing || (error && !node)) {
    return (
      <div className={pageClass}>
        <BackLink />
        {missing ? (
          <Empty>Không tìm thấy node WBS này. Có thể nó đã bị xóa.</Empty>
        ) : (
          <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được node WBS.</LoadError>
        )}
      </div>
    );
  }
  if (!node) {
    return (
      <div className={pageClass} role="status" aria-label="Đang tải node WBS">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-9 w-2/3" />
        <div className={columnsClass}>
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const run = async (p: Promise<unknown>, failed: string) => {
    try {
      await p;
      return true;
    } catch (e) {
      toast.error(failed, { description: errorMessage(e) });
      return false;
    }
  };
  const save = (patch: WbsNodeInput) => run(update({ id, patch }).unwrap(), `Chưa lưu được ${node.code}`);

  const changeParent = (parentId: number | null) => {
    const siblings = parentId === null ? tree ?? [] : findNode(tree ?? [], parentId)?.children ?? [];
    run(move({ id, parentId, position: siblings.length }).unwrap(), `Chưa chuyển được ${node.code}`);
  };

  const onDelete = async () => {
    const n = treeNode ? countDescendants(treeNode) : 0;
    const ok = await confirm({
      title: `Xóa node ${node.code}?`,
      description: `“${node.name}”${n > 0 ? ` và ${n} node con` : ""} sẽ bị xóa. Không thể hoàn tác.`,
      action: "Xóa node",
    });
    if (!ok) return;
    if (await run(remove(id).unwrap(), `Chưa xóa được ${node.code}`)) router.push(node.parentId ? `/wbs/${node.parentId}` : "/wbs");
  };

  const percent = node.progress.total ? Math.round((node.progress.done / node.progress.total) * 100) : 0;

  return (
    <div className={pageClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb aria-label="Đường dẫn" className="min-w-0">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/wbs" />}>WBS</BreadcrumbLink>
            </BreadcrumbItem>
            {crumbs.map((c) => (
              <Fragment key={c.id}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={`/wbs/${c.id}`} />}>
                    {c.code} {c.name}
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </Fragment>
            ))}
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{node.code}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <BackLink />
      </div>

      <div className="flex items-baseline gap-1">
        <span className="shrink-0 text-2xl font-semibold text-muted-foreground tabular-nums">{node.code}</span>
        <InlineEdit
          label="Tên node"
          className="text-2xl font-semibold"
          value={node.name}
          maxLength={200}
          onSave={(name) => save({ name })}
        />
      </div>

      <div className={columnsClass}>
        <div className="min-w-0 space-y-6">
          <section className={cn(cardClass, "space-y-3")}>
            <div className="flex items-center justify-between">
              <h2 className={sectionTitle}>Mô tả</h2>
              {!editingDesc && (
                <Button variant="ghost" size="sm" onClick={() => setEditingDesc(true)}>
                  Sửa
                </Button>
              )}
            </div>
            {editingDesc ? (
              <div className="space-y-3">
                <BlockEditor key={`edit-${id}`} markdown={node.description ?? ""} editable autoFocus onChange={setDesc} />
                <p className="text-xs text-muted-foreground">
                  Gõ “/” để chèn tiêu đề, danh sách, bảng, khối code… Kéo tay nắm bên trái để sắp xếp block.
                </p>
                <div className="flex gap-2">
                  <Button
                    onClick={async () => {
                      if (await save({ description: desc.trim() || null })) setEditingDesc(false);
                    }}
                  >
                    Lưu
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setDesc(node.description ?? "");
                      setEditingDesc(false);
                    }}
                  >
                    Hủy
                  </Button>
                </div>
              </div>
            ) : node.description ? (
              <BlockEditor key={`view-${id}`} markdown={node.description} />
            ) : (
              <button
                type="button"
                onClick={() => setEditingDesc(true)}
                className="w-full rounded-md border border-dashed border-input px-3 py-6 text-sm text-muted-foreground transition-colors hover:bg-accent"
              >
                Chưa có mô tả. Bấm để viết.
              </button>
            )}
          </section>

          <section className={cn(cardClass, "space-y-3")}>
            <h2 className={sectionTitle}>
              Ticket liên kết{" "}
              <span className="text-sm font-normal text-muted-foreground">
                ({node.progress.done}/{node.progress.total} Done)
              </span>
            </h2>
            {node.tickets.length === 0 && <p className="text-sm text-muted-foreground">Chưa liên kết ticket nào.</p>}
            <ul className="divide-y divide-border">
              {node.tickets.map((t) => (
                <li key={t.id}>
                  <WorkItemRow ticket={t}>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      title="Gỡ liên kết"
                      aria-label={`Gỡ liên kết ${t.key}`}
                      onClick={() => run(unlink({ id, ticketKey: t.key }).unwrap(), `Chưa gỡ được ${t.key}`)}
                    >
                      <X aria-hidden />
                    </Button>
                  </WorkItemRow>
                </li>
              ))}
            </ul>
            <TicketPicker excludeKeys={node.tickets.map((t) => t.key)} onPick={(t) => run(link({ id, ticketKey: t.key }).unwrap(), `Chưa liên kết được ${t.key}`)} />
          </section>
        </div>

        <aside className="space-y-6">
          <section className={cn(cardClass, "space-y-4")}>
            <h2 className={sectionTitle}>Chi tiết</h2>
            <dl className="space-y-1">
              <FieldRow label="Node cha">
                <FieldSelect
                  label="Node cha"
                  value={node.parentId}
                  valueLabel={tree ? null : "Đang tải…"}
                  options={tree ? parentOptions(tree, id) : []}
                  onChange={changeParent}
                />
              </FieldRow>
              <FieldRow label="Người phụ trách">
                <FieldSelect
                  label="Người phụ trách"
                  value={node.owner?.id ?? null}
                  valueLabel={node.owner?.displayName}
                  options={personOptions(users, "Chưa có", node.owner?.id)}
                  onChange={(ownerId) => save({ ownerId })}
                />
              </FieldRow>
              <FieldRow label="Ước lượng (giờ)">
                <InlineEdit
                  label="Ước lượng (giờ)"
                  className="h-8 text-sm"
                  type="number"
                  min={0}
                  step="any"
                  allowEmpty
                  placeholder="Không có"
                  value={node.estimate === null ? "" : String(node.estimate)}
                  onSave={(v) => save({ estimate: v === "" ? null : Number(v) })}
                />
              </FieldRow>
            </dl>
            <ProgressBar percent={percent} label={`Tiến độ ticket (${node.progress.done}/${node.progress.total})`} />
          </section>

          <section className={cn(cardClass, "space-y-3")}>
            <div className="flex items-center justify-between">
              <h2 className={sectionTitle}>Node con</h2>
              <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
                <Plus aria-hidden /> Thêm
              </Button>
            </div>
            {treeNode && treeNode.children.length > 0 ? (
              <ul className="space-y-1">
                {treeNode.children.map((c) => (
                  <li key={c.id}>
                    <Link href={`/wbs/${c.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent">
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">{c.code}</span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      {c.progress.total > 0 && (
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {c.progress.done}/{c.progress.total}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Chưa có node con.</p>
            )}
          </section>

          <Button variant="destructive" className="w-full" disabled={deleting} onClick={onDelete}>
            <Trash2 aria-hidden /> Xóa node
          </Button>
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
      {confirmDialog}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/wbs" className={btnSecondary}>
      <ArrowLeft aria-hidden /> Về cây WBS
    </Link>
  );
}
