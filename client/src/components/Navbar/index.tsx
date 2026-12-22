"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogOut, Moon, Plus, Sun } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import GlobalSearch from "@/components/GlobalSearch";
import NotificationBell from "@/components/NotificationBell";
import TicketFormModal from "@/components/TicketFormModal";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { setIsDarkMode } from "@/state";
import { ROLE_LABEL, useLogoutMutation, useMeQuery } from "@/state/api";

const Navbar = () => {
  const dispatch = useAppDispatch();
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);
  const { data } = useMeQuery();
  const [logout] = useLogoutMutation();
  const [createOpen, setCreateOpen] = useState(false);
  const me = data?.user;

  const doLogout = async () => {
    try {
      await logout().unwrap();
    } finally {
      window.location.href = "/login";
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background px-3">
      <SidebarTrigger title="Đóng/mở thanh bên" />
      <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md font-semibold" aria-label="Trang chủ">
        <Image src="/logo.png" alt="" width={24} height={24} className="rounded-sm" />
        <span className="hidden lg:inline">Quản lý dự án</span>
      </Link>
      <div className="flex flex-1 justify-end gap-2 md:justify-center">
        <GlobalSearch />
        <Button onClick={() => setCreateOpen(true)}>
          <Plus aria-hidden /> Tạo
        </Button>
      </div>
      <NotificationBell />
      {me && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Tài khoản" title="Tài khoản" />}
          >
            <UserAvatar user={me} size={28} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block text-sm text-foreground">{me.displayName}</span>
                {ROLE_LABEL[me.role]}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => dispatch(setIsDarkMode(!isDarkMode))}>
              {isDarkMode ? <Sun aria-hidden /> : <Moon aria-hidden />}
              {isDarkMode ? "Dùng giao diện sáng" : "Dùng giao diện tối"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={doLogout}>
              <LogOut aria-hidden /> Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <TicketFormModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </header>
  );
};

export default Navbar;
