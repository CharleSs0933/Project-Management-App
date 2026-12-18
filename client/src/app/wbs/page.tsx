"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Header from "@/components/Header";
import { btnPrimary, btnSecondary, cardClass, errorMessage } from "@/lib/ui";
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
    <div className="p-6">
      <Header
        name="WBS"
        buttonComponent={
          <div className="flex gap-2">
            <a href="/api/wbs/export.csv" className={btnSecondary}>
              Xuất CSV
            </a>
            <button type="button" className={btnPrimary} onClick={() => addNode(null)}>
              Thêm node gốc
            </button>
          </div>
        }
      />
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        <div className={cardClass}>
          {isLoading ? (
            <p>Đang tải…</p>
          ) : !tree || tree.length === 0 ? (
            <p className="text-sm text-gray-500">Chưa có node nào. Bấm “Thêm node gốc” để bắt đầu.</p>
          ) : (
            <DndProvider backend={HTML5Backend}>
              <p className="mb-2 text-xs text-gray-500">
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
            <div className={`${cardClass} text-sm text-gray-500`}>Chọn một node để xem chi tiết.</div>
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
