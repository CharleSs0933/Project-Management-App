import { useEffect, useState } from "react";
import { useGetTicketsQuery } from "@/state/ticketsApi";

/** Tìm ticket theo mã hoặc tiêu đề khi người dùng ngừng gõ 300ms. */
export function useTicketSearch(text: string) {
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const { currentData, isFetching, isError } = useGetTicketsQuery({ q }, { skip: q === "" });
  return { q, results: q === "" ? [] : currentData ?? [], isFetching: isFetching || q !== text.trim(), isError };
}
