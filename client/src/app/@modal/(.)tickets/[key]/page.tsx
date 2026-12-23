"use client";

import TicketDialog from "@/components/TicketDialog";

export default function TicketModalPage({ params }: { params: { key: string } }) {
  return <TicketDialog ticketKey={decodeURIComponent(params.key)} />;
}
