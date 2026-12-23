"use client";

import { useState } from "react";
import { type Announcements, DndContext, DragOverlay } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import { LoadError } from "@/components/PageState";
import TicketFormModal from "@/components/TicketFormModal";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/hooks/use-confirm";
import { useDndSensors, useFocusMoved } from "@/hooks/use-dnd-sensors";
import { computeNeighbors, Gap, isSamePlace, nearestGap, nextGap } from "@/lib/dnd";
import { errorMessage, pageClass } from "@/lib/ui";
import { PRIORITY_LABEL, PRIORITY_ORDER } from "@/lib/work-item-meta";
import {
  MoveArgs,
  Sprint,
  useDeleteSprintMutation,
  useGetActiveSprintQuery,
  useGetBacklogQuery,
  useMoveTicketMutation,
  useStartSprintMutation,
} from "@/state/sprintsApi";
import type { Ticket } from "@/state/ticketsApi";
import Lane, { MoveTarget } from "./Lane";
import SprintBlock, { LaneBlock } from "./SprintBlock";
import SprintFormModal from "./SprintFormModal";
import CompleteSprintModal from "./CompleteSprintModal";

type DndItem = { data: { current?: Record<string, unknown> } };
const ticketOf = (active: DndItem) => active.data.current?.ticket as Ticket;
const gapOf = (over: DndItem) => over.data.current as Gap;

const placeText = (over: DndItem) => {
  const { lane, index, laneName } = gapOf(over);
  return lane[index] ? `trước ${lane[index].key} trong ${laneName}` : `cuối ${laneName}`;
};
const announcements: Announcements = {
  onDragStart: ({ active }) => `Đã nhấc ${ticketOf(active).key}.`,
  onDragOver: ({ active, over }) => (over ? `${ticketOf(active).key} đang ở ${placeText(over)}.` : undefined),
  onDragEnd: ({ active, over }) =>
    over ? `Đã thả ${ticketOf(active).key} vào ${placeText(over)}.` : `${ticketOf(active).key} trở về chỗ cũ.`,
  onDragCancel: ({ active }) => `Đã hủy. ${ticketOf(active).key} trở về chỗ cũ.`,
};
const screenReaderInstructions = {
  draggable: "Bấm phím cách để nhấc ticket, mũi tên lên hoặc xuống để đổi vị trí, phím cách để thả, Esc để hủy.",
};

const BacklogSkeleton = () => (
  <div className={pageClass} role="status" aria-label="Đang tải backlog">
    <Skeleton className="h-10 w-72" />
    {[3, 6].map((rows) => (
      <div key={rows} className="space-y-2 rounded-lg bg-sunken p-2">
        <Skeleton className="h-8 w-64" />
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    ))}
  </div>
);

export default function BacklogPage() {
  const { data, isError, isFetching, refetch } = useGetBacklogQuery();
  const { data: active } = useGetActiveSprintQuery();
  const [moveTicket] = useMoveTicketMutation();
  const [startSprint] = useStartSprintMutation();
  const [deleteSprint] = useDeleteSprintMutation();
  const [confirmDialog, confirm] = useConfirm();
  const [sprintForm, setSprintForm] = useState<{ open: boolean; sprint: Sprint | null }>({ open: false, sprint: null });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [dragging, setDragging] = useState<Ticket | null>(null);
  const sensors = useDndSensors(nextGap);
  const focusMoved = useFocusMoved(data);

  if (!data)
    return isError ? (
      <div className={pageClass}>
        <Header section name="Backlog" />
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được backlog.</LoadError>
      </div>
    ) : (
      <BacklogSkeleton />
    );

  const hasActive = data.sprints.some((s) => s.state === "ACTIVE");
  const planned = data.sprints.filter((s) => s.state === "PLANNED");
  const targets: MoveTarget[] = [...data.sprints.map((s) => ({ sprintId: s.id, name: s.name })), { sprintId: null, name: "Backlog" }];

  const move = (args: MoveArgs) =>
    moveTicket(args)
      .unwrap()
      .catch((err) => toast.error(`Chưa chuyển được ${args.key}`, { description: errorMessage(err) }));

  const dropAt = (ticket: Ticket, gap: Gap) => {
    if (isSamePlace(gap, ticket.id)) return;
    const { sprintId, priority, lane, index } = gap;
    move({ key: ticket.key, sprintId, priority, ...computeNeighbors(lane.map((t) => t.id), ticket.id, index) });
  };

  const send = (ticket: Ticket, target: MoveTarget) => {
    focusMoved(ticket.id);
    move({ key: ticket.key, sprintId: target.sprintId });
  };

  const removeSprint = async (s: Sprint) => {
    const ok = await confirm({ title: `Xóa ${s.name}?`, description: "Ticket trong sprint sẽ về backlog.", action: "Xóa sprint" });
    if (!ok) return;
    try {
      await deleteSprint(s.id).unwrap();
    } catch (err) {
      toast.error(`Chưa xóa được ${s.name}`, { description: errorMessage(err) });
    }
  };

  const start = async (s: Sprint) => {
    try {
      await startSprint(s.id).unwrap();
      toast.success(`Đã bắt đầu ${s.name}`);
    } catch (err) {
      toast.error(`Chưa bắt đầu được ${s.name}`, { description: errorMessage(err) });
    }
  };

  return (
    <div className={pageClass}>
      <Header
        section
        name="Backlog"
        description="Kéo thả ticket giữa các sprint và nhóm ưu tiên để lên kế hoạch."
        buttonComponent={
          <>
            <Button variant="outline" onClick={() => setSprintForm({ open: true, sprint: null })}>
              <Plus aria-hidden /> Tạo sprint
            </Button>
            <Button variant="outline" onClick={() => setTicketOpen(true)}>
              <Plus aria-hidden /> Tạo ticket
            </Button>
          </>
        }
      />

      <DndContext
        id="backlog"
        sensors={sensors}
        collisionDetection={nearestGap}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={({ active: a }) => setDragging(ticketOf(a))}
        onDragCancel={() => setDragging(null)}
        onDragEnd={({ active: a, over }) => {
          setDragging(null);
          if (over) dropAt(ticketOf(a), gapOf(over));
        }}
      >
        <div className="space-y-4">
          {data.sprints.map((s) => (
            <SprintBlock
              key={s.id}
              sprint={s}
              hasActive={hasActive}
              onStart={() => start(s)}
              onComplete={() => setCompleteOpen(true)}
              onEdit={() => setSprintForm({ open: true, sprint: s })}
              onDelete={() => removeSprint(s)}
            >
              <Lane
                tickets={s.tickets}
                name={s.name}
                sprintId={s.id}
                emptyText="Sprint chưa có ticket. Kéo ticket vào đây."
                targets={targets}
                onSend={send}
              />
            </SprintBlock>
          ))}

          <LaneBlock title="Backlog" tickets={data.backlog}>
            <div className="space-y-3">
              {PRIORITY_ORDER.map((p) => {
                const group = data.backlog.filter((t) => t.priority === p);
                return (
                  <div key={p}>
                    <h4 className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                      {PRIORITY_LABEL[p]} ({group.length})
                    </h4>
                    <Lane
                      tickets={group}
                      name={`backlog ưu tiên ${PRIORITY_LABEL[p]}`}
                      sprintId={null}
                      priority={p}
                      emptyText="Không có ticket"
                      targets={targets}
                      onSend={send}
                    />
                  </div>
                );
              })}
            </div>
          </LaneBlock>
        </div>
        <DragOverlay dropAnimation={null}>
          {dragging && (
            // Thẻ gọn thay vì cả dòng, để không che vạch chèn.
            <div className="flex h-10 w-fit max-w-80 cursor-grabbing items-center gap-2 rounded-md bg-card px-2 text-sm shadow-overlay">
              <WorkItemTypeIcon type={dragging.type} />
              <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{dragging.key}</span>
              <span className="truncate">{dragging.title}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <SprintFormModal
        isOpen={sprintForm.open}
        sprint={sprintForm.sprint}
        onClose={() => setSprintForm((f) => ({ ...f, open: false }))}
      />
      <CompleteSprintModal
        isOpen={completeOpen}
        onClose={() => setCompleteOpen(false)}
        sprint={active ?? null}
        allTickets={active?.tickets ?? []}
        planned={planned}
      />
      <TicketFormModal isOpen={ticketOpen} onClose={() => setTicketOpen(false)} />
      {confirmDialog}
    </div>
  );
}
