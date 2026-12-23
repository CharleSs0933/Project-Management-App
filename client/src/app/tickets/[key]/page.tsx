"use client";

import TicketDetailView from "./TicketDetailView";

// Lấy key từ params của chính trang: useParams sẽ trả về key của dialog khi có dialog mở đè lên.
export default function TicketPage({ params }: { params: { key: string } }) {
  return <TicketDetailView ticketKey={decodeURIComponent(params.key)} />;
}
