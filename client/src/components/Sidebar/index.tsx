"use client";

import Link from "next/link";
import { FolderKanban, LucideIcon, Settings, UserRoundCheck, Users } from "lucide-react";
import { isProjectPath } from "@/components/ProjectHeader";
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useBasePath } from "@/hooks/use-base-path";
import { useGetProjectQuery } from "@/state/api";

type NavLink = { href: string; label: string; icon: LucideIcon; active: boolean };

const Sidebar = () => {
  const pathname = useBasePath();
  const { data: project } = useGetProjectQuery();
  const { setOpenMobile } = useSidebar();

  const groups: { title?: string; links: NavLink[] }[] = [
    { links: [{ href: "/", label: "Việc của tôi", icon: UserRoundCheck, active: pathname === "/" }] },
    {
      title: "Dự án",
      links: [{ href: "/board", label: project?.name ?? "…", icon: FolderKanban, active: isProjectPath(pathname) }],
    },
    {
      title: "Quản trị",
      links: [
        { href: "/users", label: "Người dùng", icon: Users, active: pathname.startsWith("/users") },
        { href: "/settings", label: "Cài đặt", icon: Settings, active: pathname.startsWith("/settings") },
      ],
    },
  ];

  return (
    <SidebarRoot className="md:top-12 md:h-[calc(100svh-3rem)]">
      <SidebarContent role="navigation" aria-label="Điều hướng chính">
        {groups.map((g) => (
          <SidebarGroup key={g.title ?? "me"}>
            {g.title && <SidebarGroupLabel>{g.title}</SidebarGroupLabel>}
            <SidebarMenu>
              {g.links.map((l) => (
                <SidebarMenuItem key={l.href}>
                  <SidebarMenuButton
                    isActive={l.active}
                    render={
                      <Link
                        href={l.href}
                        aria-current={l.active ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}
                      />
                    }
                  >
                    <l.icon aria-hidden />
                    <span>{l.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </SidebarRoot>
  );
};

export default Sidebar;
