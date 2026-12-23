"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import { Empty, LoadError } from "@/components/PageState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { btnSecondary, errorMessage, pageClass } from "@/lib/ui";
import { WbsNode, useGetWbsTreeQuery, useMoveWbsNodeMutation } from "@/state/wbsApi";
import AddNodeModal from "./AddNodeModal";
import WbsTree from "./WbsTree";
import type { MoveRequest } from "./wbsUtils";

function WbsBody() {
  const router = useRouter();
  const sp = useSearchParams();
  const { data: tree, isError, isFetching, refetch } = useGetWbsTreeQuery();
  const [move] = useMoveWbsNodeMutation();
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
  const onMove = (m: MoveRequest) =>
    move(m)
      .unwrap()
      .catch((e) => toast.error("Chưa chuyển được node", { description: errorMessage(e) }));
  const onCreated = (node: WbsNode, openIt: boolean) => {
    setAddParent(undefined);
    if (openIt) open(node.id);
    else setHighlightId(node.id);
  };

  return (
    <div className={pageClass}>
      <Header
        section
        name="WBS"
        description="Cây phân rã công việc, liên kết tới ticket để theo dõi tiến độ. Bấm vào một hạng mục để mở trang sửa."
        buttonComponent={
          <>
            <a href="/api/wbs/export.csv" className={btnSecondary}>
              <Download aria-hidden /> Xuất CSV
            </a>
            <Button onClick={() => setAddParent(null)}>
              <Plus aria-hidden /> Thêm node
            </Button>
          </>
        }
      />
      {!tree ? (
        isError ? (
          <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được cây WBS.</LoadError>
        ) : (
          <div className="space-y-2" role="status" aria-label="Đang tải cây WBS">
            {[0, 1, 2, 1, 1, 0, 1, 1].map((depth, i) => (
              <Skeleton key={i} className="h-9" style={{ marginLeft: depth * 20 }} />
            ))}
          </div>
        )
      ) : tree.length === 0 ? (
        <Empty>
          <p>Chưa có node nào.</p>
          <Button variant="outline" className="mt-3" onClick={() => setAddParent(null)}>
            Thêm node
          </Button>
        </Empty>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Kéo thả để sắp xếp: thả lên mép trên/dưới một dòng để chèn trước/sau, thả vào giữa để thành node con. Dùng bàn
            phím: chọn tay nắm đầu dòng, bấm phím cách rồi mũi tên lên/xuống.
          </p>
          <WbsTree tree={tree} highlightId={highlightId} onOpen={open} onAddChild={(p) => setAddParent(p.id)} onMove={onMove} />
        </div>
      )}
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
