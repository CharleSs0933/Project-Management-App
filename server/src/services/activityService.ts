import type { ActivityKind } from "@prisma/client";
import type { Tx } from "../lib/tx";

export async function recordActivity(
  tx: Tx,
  a: {
    ticketId: number;
    actorId: number;
    kind: ActivityKind;
    field?: string | null;
    oldValue?: string | null;
    newValue?: string | null;
  },
): Promise<void> {
  await tx.activity.create({
    data: {
      ticketId: a.ticketId,
      actorId: a.actorId,
      kind: a.kind,
      field: a.field ?? null,
      oldValue: a.oldValue ?? null,
      newValue: a.newValue ?? null,
    },
  });
}
