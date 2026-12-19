import { File, FileArchive, FileImage, FileSpreadsheet, FileText, Presentation } from "lucide-react";
import { fileExtension } from "@/state/attachmentsApi";

const KINDS: { exts: string[]; Icon: typeof File; cls: string }[] = [
  { exts: [".pdf"], Icon: FileText, cls: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400" },
  { exts: [".doc", ".docx", ".txt"], Icon: FileText, cls: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" },
  {
    exts: [".xls", ".xlsx", ".csv"],
    Icon: FileSpreadsheet,
    cls: "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-400",
  },
  { exts: [".ppt", ".pptx"], Icon: Presentation, cls: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400" },
  { exts: [".zip", ".rar", ".7z"], Icon: FileArchive, cls: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400" },
  { exts: [".png", ".jpg", ".jpeg", ".gif", ".webp"], Icon: FileImage, cls: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400" },
];

/** Biểu tượng theo đuôi file, có màu nền nhẹ để phân biệt nhanh. */
export default function FileIcon({ name, size = 18 }: { name: string; size?: number }) {
  const ext = fileExtension(name);
  const kind = KINDS.find((k) => k.exts.includes(ext));
  const Icon = kind?.Icon ?? File;
  return (
    <span
      aria-hidden
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${kind?.cls ?? "bg-subtle text-muted"}`}
    >
      <Icon size={size} />
    </span>
  );
}
