"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Download, Plus } from "lucide-react";
import Header from "@/components/Header";
import { Empty, Loading } from "@/components/PageState";
import { btnPrimary, btnSecondary, cardClass, errorMessage, errorText, pageClass } from "@/lib/ui";
import { WbsNode, useGetWbsTreeQuery, useMoveWbsNodeMutation } from "@/state/wbsApi";
import AddNodeModal from "./AddNodeModal";
import WbsTree, { MoveRequest } from "./WbsTree";

function WbsBody() {
  const router = useRouter();
  const sp = useSearchParams();
  const { data: tree, isLoading } = useGetWbsTreeQuery();
  const [move] = useMoveWbsNodeMutation();
  const [err, setErr] = useState<string | null>(null);
  // undefined = đóng hộp thoại; null = thêm node gốc; số = thêm node con của node đó.
  const [addParent, setAddParent] = useState<number | null | undefined>(undefined);
  const [highlightId, setHighlightId] = useState<number | null>(null);

  // Link cũ dạng /wbs?node=12 → trang sửa riêng.
  const legacy = sp.get("node");
  useEffect(() => {
    if (legacy) router.replace(`/wbs/${legacy}`);
  }, [legacy, router]);

  useEffect(() => {
    if (highlightId === null) return;
    const t = setTimeout(() => setHighlightId(null), 4000);
    return () => clearTimeout(t);
  }, [highlightId]);

  const open = useCallback((id: number) => router.push(`/wbs/${id}`), [router]);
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
  const onCreated = (node: WbsNode, openIt: boolean) => {
    setAddParent(undefined);
    if (openIt) open(node.id);
    else setHighlightId(node.id);
  };

  return (
    <div className={pageClass}>
      <Header section
        name="WBS"
        description="Cây phân rã công việc, liên kết tới ticket để theo dõi tiến độ. Bấm vào một hạng mục để mở trang sửa."
        buttonComponent={
          <>
            <a href="/api/wbs/export.csv" className={btnSecondary}>
              <Download className="h-4 w-4" aria-hidden /> Xuất CSV
            </a>
            <button type="button" className={btnPrimary} onClick={() => setAddParent(null)}>
              <Plus className="h-4 w-4" aria-hidden /> Thêm node
            </button>
          </>
        }
      />
      {err && (
        <p role="alert" className={errorText}>
          {err}
        </p>
      )}
      <div className={cardClass}>
        {isLoading ? (
          <Loading />
        ) : !tree || tree.length === 0 ? (
          <Empty>Chưa có node nào. Bấm “Thêm node” để bắt đầu.</Empty>
        ) : (
          <DndProvider backend={HTML5Backend}>
            <p className="mb-3 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Kéo thả để sắp xếp: thả lên mép trên/dưới một dòng để chèn trước/sau, thả vào giữa để thành node con.
              Rê chuột lên một dòng để thêm node con (+) hoặc sửa (✎).
            </p>
            <WbsTree tree={tree} highlightId={highlightId} onOpen={open} onAddChild={(p) => setAddParent(p.id)} onMove={onMove} />
          </DndProvider>
        )}
      </div>
      <AddNodeModal
        isOpen={addParent !== undefined}
        parentId={addParent ?? null}
        tree={tree ?? []}
        onClose={() => setAddParent(undefined)}
        onCreated={onCreated}
      />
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
