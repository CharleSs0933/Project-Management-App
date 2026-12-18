"use client";

import { useParams } from "next/navigation";
import TicketDetailView from "./TicketDetailView";

export default function TicketPage() {
  const { key } = useParams<{ key: string }>();
  return <TicketDetailView ticketKey={decodeURIComponent(key)} />;
}
