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
  Rows3,
  Settings,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Việc của tôi", icon: Home },
  { href: "/backlog", label: "Backlog", icon: ListTodo },
  { href: "/board", label: "Board", icon: KanbanSquare },
  { href: "/tickets", label: "Tickets", icon: Rows3 },
  { href: "/epics", label: "Epics", icon: Layers },
  { href: "/wbs", label: "WBS", icon: FolderTree },
  { href: "/users", label: "Users", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

const Sidebar = () => {
  const { data: project } = useGetProjectQuery();
  const dispatch = useAppDispatch();
  const { isSidebarCollapsed } = useAppSelector((state) => state.global);

  return (
    <div
      className={`fixed z-40 flex h-full flex-col overflow-y-auto bg-white shadow-xl transition-all duration-300 dark:bg-black ${
        isSidebarCollapsed ? "hidden w-0" : "w-64"
      }`}
    >
      <div className="flex min-h-[56px] w-64 items-center justify-between px-6 pt-3">
        <div className="text-xl font-bold text-gray-800 dark:text-white">MINI JIRA</div>
        <button className="py-3" onClick={() => dispatch(setIsSidebarCollapsed(true))}>
          <X className="h-6 w-6 text-gray-800 hover:text-gray-500 dark:text-white" />
        </button>
      </div>
      <div className="flex items-center gap-4 border-y-[1.5px] border-gray-200 px-6 py-4 dark:border-gray-700">
        <Image src="/logo.png" alt="logo" width={40} height={40} />
        <div className="min-w-0">
          <h3 className="truncate font-bold tracking-wide dark:text-gray-200">
            {project?.name ?? "…"}
          </h3>
          <p className="text-xs text-gray-500">Mã: {project?.key ?? "…"}</p>
        </div>
      </div>
      <nav className="w-full">
        {LINKS.map((l) => (
          <SidebarLink key={l.href} {...l} />
        ))}
      </nav>
    </div>
  );
};

const SidebarLink = ({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) => {
  const pathname = usePathname();
  const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link href={href} className="w-full">
      <div
        className={`relative flex items-center gap-3 px-8 py-3 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700 ${
          isActive ? "bg-gray-100 dark:bg-gray-600" : ""
        }`}
      >
        {isActive && <div className="absolute left-0 top-0 h-full w-[5px] bg-blue-200" />}
        <Icon className="h-5 w-5 text-gray-800 dark:text-gray-100" />
        <span className="font-medium text-gray-800 dark:text-gray-100">{label}</span>
      </div>
    </Link>
  );
};

export default Sidebar;
