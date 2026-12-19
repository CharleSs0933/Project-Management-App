"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Download, Plus } from "lucide-react";
import Header from "@/components/Header";
import { Empty, Loading } from "@/components/PageState";
import { btnPrimary, btnSecondary, cardClass, errorMessage, errorText, pageClass } from "@/lib/ui";
import {
  WbsNode,
  useCreateWbsNodeMutation,
  useGetWbsTreeQuery,
  useMoveWbsNodeMutation,
} from "@/state/wbsApi";
import WbsTree, { MoveRequest, findNode } from "./WbsTree";
import WbsNodeDetail from "./WbsNodeDetail";

const countDescendants = (n: WbsNode): number => n.children.reduce((s, c) => s + 1 + countDescendants(c), 0);

function WbsBody() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const selectedId = sp.get("node") ? Number(sp.get("node")) : null;
  const { data: tree, isLoading } = useGetWbsTreeQuery();
  const [create] = useCreateWbsNodeMutation();
  const [move] = useMoveWbsNodeMutation();
  const [err, setErr] = useState<string | null>(null);

  const select = useCallback(
    (id: number | null) => router.replace(id === null ? pathname : `${pathname}?node=${id}`),
    [router, pathname],
  );
  const selected = useMemo(
    () => (tree && selectedId !== null ? findNode(tree, selectedId) : undefined),
    [tree, selectedId],
  );

  const addNode = async (parent: WbsNode | null) => {
    const name = window.prompt(parent ? `Tên node con của ${parent.code} ${parent.name}` : "Tên node gốc");
    if (!name?.trim()) return;
    setErr(null);
    try {
      const n = await create({ name, parentId: parent?.id ?? null }).unwrap();
      select(n.id);
    } catch (e) {
      setErr(errorMessage(e));
    }
  };
  const onMove = useCallback(
    async (m: MoveRequest) => {
      setErr(null);
      try {
        await move(m).unwrap();
      } catch (e) {
        setErr(errorMessage(e));
      }
    },
    [move],
  );

  return (
    <div className={pageClass}>
      <Header
        name="WBS"
        description="Cây phân rã công việc, liên kết tới ticket để theo dõi tiến độ."
        buttonComponent={
          <>
            <a href="/api/wbs/export.csv" className={btnSecondary}>
              <Download className="h-4 w-4" aria-hidden /> Xuất CSV
            </a>
            <button type="button" className={btnPrimary} onClick={() => addNode(null)}>
              <Plus className="h-4 w-4" aria-hidden /> Thêm node gốc
            </button>
          </>
        }
      />
      {err && <p role="alert" className={errorText}>{err}</p>}
      <div className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        <div className={`${cardClass} self-start`}>
          {isLoading ? (
            <Loading />
          ) : !tree || tree.length === 0 ? (
            <Empty>Chưa có node nào. Bấm “Thêm node gốc” để bắt đầu.</Empty>
          ) : (
            <DndProvider backend={HTML5Backend}>
              <p className="mb-3 rounded-md bg-subtle px-3 py-2 text-xs text-muted">
                Kéo thả để sắp xếp: thả lên mép trên/dưới một dòng để chèn trước/sau, thả vào giữa để thành node con.
              </p>
              <WbsTree tree={tree} selectedId={selectedId} onSelect={select} onAddChild={addNode} onMove={onMove} />
            </DndProvider>
          )}
        </div>
        <div>
          {selected ? (
            <WbsNodeDetail
              key={selected.id}
              id={selected.id}
              descendantCount={countDescendants(selected)}
              onDeleted={() => select(null)}
            />
          ) : (
            <Empty className="bg-surface">Chọn một node bên trái để xem chi tiết.</Empty>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WbsPage() {
  return (
    <Suspense>
      <WbsBody />
    </Suspense>
  );
}
