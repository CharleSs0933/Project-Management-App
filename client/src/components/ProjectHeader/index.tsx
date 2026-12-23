"use client";

import Link from "next/link";
import { useBasePath } from "@/hooks/use-base-path";
import { useGetProjectQuery } from "@/state/api";

const TABS = [
  { href: "/backlog", label: "Backlog" },
  { href: "/board", label: "Board" },
  { href: "/tickets", label: "Tickets" },
  { href: "/epics", label: "Epics" },
  { href: "/wbs", label: "WBS" },
];

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export const isProjectPath = (pathname: string) => TABS.some((t) => under(pathname, t.href));

/** Tên dự án + tab đi trong dự án. Chỉ hiện ở các trang thuộc dự án. */
const ProjectHeader = () => {
  const pathname = useBasePath();
  const { data: project } = useGetProjectQuery();
  if (!isProjectPath(pathname)) return null;
  return (
    <div className="border-b border-border px-4 pt-4 md:px-6">
      <p className="text-xs text-muted-foreground">Dự án / {project?.key ?? "…"}</p>
      <h1 className="truncate text-2xl font-semibold">{project?.name ?? "…"}</h1>
      <nav aria-label="Trong dự án" className="mt-2 flex gap-4 overflow-x-auto">
        {TABS.map((t) => {
          const active = under(pathname, t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-10 shrink-0 items-center border-b-2 px-0.5 font-medium transition-colors focus-visible:ring-inset ${
                active
                  ? "border-primary text-selected-foreground"
                  : "border-transparent text-muted-foreground hover:border-input hover:text-foreground"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default ProjectHeader;
