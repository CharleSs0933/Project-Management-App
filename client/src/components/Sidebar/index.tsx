"use client";

import { useAppDispatch, useAppSelector } from "@/app/redux";
import { setIsSidebarCollapsed } from "@/state";
import { useGetProjectQuery } from "@/state/api";
import {
  FolderTree,
  Home,
  KanbanSquare,
  Layers,
  ListTodo,
  LucideIcon,
  PanelLeftClose,
  Rows3,
  Settings,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { iconBtn } from "@/lib/ui";

type NavLink = { href: string; label: string; icon: LucideIcon };

const GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Công việc",
    links: [
      { href: "/", label: "Việc của tôi", icon: Home },
      { href: "/backlog", label: "Backlog", icon: ListTodo },
      { href: "/board", label: "Board", icon: KanbanSquare },
      { href: "/tickets", label: "Tickets", icon: Rows3 },
      { href: "/epics", label: "Epics", icon: Layers },
      { href: "/wbs", label: "WBS", icon: FolderTree },
    ],
  },
  {
    title: "Quản trị",
    links: [
      { href: "/users", label: "Người dùng", icon: Users },
      { href: "/settings", label: "Cài đặt", icon: Settings },
    ],
  },
];

const Sidebar = () => {
  const { data: project } = useGetProjectQuery();
  const dispatch = useAppDispatch();
  const { isSidebarCollapsed } = useAppSelector((state) => state.global);
  const close = () => dispatch(setIsSidebarCollapsed(true));

  return (
    <>
      {/* Lớp phủ trên màn hình nhỏ: bấm ra ngoài để đóng. */}
      {!isSidebarCollapsed && (
        <div className="fixed inset-0 z-30 bg-slate-950/40 md:hidden" onClick={close} aria-hidden />
      )}
      <aside
        aria-label="Điều hướng chính"
        className={`fixed z-40 flex h-full w-64 flex-col border-r border-line bg-surface transition-transform duration-200 ${
          isSidebarCollapsed ? "-translate-x-full" : "translate-x-0"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image src="/logo.png" alt="" width={28} height={28} className="rounded-md" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-ink">{project?.name ?? "…"}</p>
              <p className="text-xs text-muted">Mã dự án: {project?.key ?? "…"}</p>
            </div>
          </div>
          <button className={iconBtn} onClick={close} aria-label="Thu gọn thanh bên" title="Thu gọn thanh bên">
            <PanelLeftClose className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted">{g.title}</p>
              <ul className="space-y-0.5">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <SidebarLink {...l} onNavigate={() => window.innerWidth < 768 && close()} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
};

const SidebarLink = ({ href, icon: Icon, label, onNavigate }: NavLink & { onNavigate: () => void }) => {
  const pathname = usePathname();
  const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-h-[40px] items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ${
        isActive ? "bg-primary-soft text-link" : "text-ink-2 hover:bg-subtle hover:text-ink"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
      {label}
    </Link>
  );
};

export default Sidebar;
