"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import WorkItemTypeIcon from "@/components/WorkItemTypeIcon";
import { Button } from "@/components/ui/button";
import { Command, CommandDialog, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useTicketSearch } from "@/hooks/use-ticket-search";

/** Ô tìm nhanh trên top bar: tìm ticket rồi mở chi tiết. */
const GlobalSearch = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const { results, isFetching, isError } = useTicketSearch(text);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setText("");
  };

  return (
    <>
      <Button
        variant="outline"
        aria-label="Tìm ticket"
        title="Tìm ticket"
        onClick={() => setOpen(true)}
        className="w-8 border-input font-normal text-muted-foreground md:w-full md:max-w-md md:justify-start"
      >
        <Search aria-hidden />
        <span className="hidden md:inline">Tìm ticket…</span>
      </Button>
      <CommandDialog open={open} onOpenChange={onOpenChange} title="Tìm ticket" description="Tìm theo mã hoặc tiêu đề" className="sm:max-w-xl">
        <Command shouldFilter={false} label="Tìm ticket">
          <CommandInput value={text} onValueChange={setText} placeholder="Tìm theo mã hoặc tiêu đề…" />
          <CommandList>
            {results.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground" role="status">
                {!text.trim()
                  ? "Nhập mã hoặc tiêu đề ticket."
                  : isFetching
                    ? "Đang tìm…"
                    : isError
                      ? "Chưa tìm được. Kiểm tra kết nối rồi thử lại."
                      : "Không có ticket phù hợp."}
              </p>
            )}
            {results.slice(0, 10).map((t) => (
              <CommandItem
                key={t.id}
                value={t.key}
                onSelect={() => {
                  onOpenChange(false);
                  router.push(`/tickets/${t.key}`);
                }}
              >
                <WorkItemTypeIcon type={t.type} />
                <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{t.key}</span>
                <span className="min-w-0 truncate">{t.title}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
};

export default GlobalSearch;
