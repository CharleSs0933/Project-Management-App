import { File, FileArchive, FileImage, FileSpreadsheet, FileText, Presentation } from "lucide-react";
import { cn } from "@/lib/utils";
import { fileExtension } from "@/state/attachmentsApi";

const KINDS: { exts: string[]; Icon: typeof File; cls: string }[] = [
  { exts: [".pdf"], Icon: FileText, cls: "bg-danger text-danger-foreground" },
  { exts: [".doc", ".docx", ".txt"], Icon: FileText, cls: "bg-info text-info-foreground" },
  {
    exts: [".xls", ".xlsx", ".csv"],
    Icon: FileSpreadsheet,
    cls: "bg-success text-success-foreground",
  },
  { exts: [".ppt", ".pptx"], Icon: Presentation, cls: "bg-warning text-warning-foreground" },
  { exts: [".zip", ".rar", ".7z"], Icon: FileArchive, cls: "bg-neutral text-neutral-foreground" },
  { exts: [".png", ".jpg", ".jpeg", ".gif", ".webp"], Icon: FileImage, cls: "bg-discovery text-discovery-foreground" },
];

/** Biểu tượng theo đuôi file, có màu nền nhẹ để phân biệt nhanh. */
export default function FileIcon({ name, size = 18 }: { name: string; size?: number }) {
  const ext = fileExtension(name);
  const kind = KINDS.find((k) => k.exts.includes(ext));
  const Icon = kind?.Icon ?? File;
  return (
    <span
      aria-hidden
      className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md", kind?.cls ?? "bg-muted text-muted-foreground")}
    >
      <Icon size={size} />
    </span>
  );
}
