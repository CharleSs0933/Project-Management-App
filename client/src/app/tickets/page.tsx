"use client";

import { useMemo } from "react";
import { GridColDef } from "@mui/x-data-grid";
import { useGetSprintsQuery } from "@/state/sprintsApi";
import type { Ticket } from "@/state/ticketsApi";
import { TicketsPageBody } from "./TicketsView";

const sprintColumn: GridColDef<Ticket>[] = [
  { field: "sprintName", headerName: "Sprint", width: 130, valueGetter: (_v, row) => row.sprintName ?? "Backlog" },
];

export default function TicketsPage() {
  const { data: sprints } = useGetSprintsQuery();
  const options = useMemo(
    () => [{ value: "backlog", label: "Backlog" }, ...(sprints ?? []).map((s) => ({ value: String(s.id), label: s.name }))],
    [sprints],
  );
  return <TicketsPageBody extraColumns={sprintColumn} sprintOptions={options} />;
}
