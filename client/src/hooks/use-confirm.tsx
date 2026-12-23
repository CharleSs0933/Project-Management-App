"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Question = { title: string; description: string; action: string; cancel?: string };

/** Thay window.confirm: đặt `dialog` vào JSX, rồi `if (!(await confirm({...}))) return;`. */
export function useConfirm() {
  const [question, setQuestion] = useState<(Question & { resolve: (ok: boolean) => void }) | null>(null);
  const [open, setOpen] = useState(false);

  const confirm = (q: Question) =>
    new Promise<boolean>((resolve) => {
      setQuestion({ ...q, resolve });
      setOpen(true);
    });
  const answer = (ok: boolean) => {
    question?.resolve(ok);
    setOpen(false);
  };

  const dialog = (
    <AlertDialog open={open} onOpenChange={(next) => !next && answer(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{question?.title}</AlertDialogTitle>
          <AlertDialogDescription>{question?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="ghost">{question?.cancel ?? "Hủy"}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => answer(true)}>
            {question?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return [dialog, confirm] as const;
}
