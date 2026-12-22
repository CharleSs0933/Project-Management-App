"use client";

import { useAppDispatch, useAppSelector } from "@/app/redux";
import { setIsDarkMode, setIsSidebarCollapsed } from "@/state";
import { ROLE_LABEL, useLogoutMutation, useMeQuery } from "@/state/api";
import { LogOut, Moon, PanelLeftOpen, Sun } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import UserAvatar from "@/components/UserAvatar";
import { iconBtn } from "@/lib/ui";

const Navbar = () => {
  const dispatch = useAppDispatch();
  const { isSidebarCollapsed, isDarkMode } = useAppSelector((state) => state.global);
  const { data } = useMeQuery();
  const [logout] = useLogoutMutation();
  const me = data?.user;

  const doLogout = async () => {
    try {
      await logout().unwrap();
    } finally {
      window.location.href = "/login";
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface/90 px-4 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        {isSidebarCollapsed && (
          <button
            className={iconBtn}
            onClick={() => dispatch(setIsSidebarCollapsed(false))}
            aria-label="Mở thanh bên"
            title="Mở thanh bên"
          >
            <PanelLeftOpen className="h-5 w-5" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-1">
        <NotificationBell />
        <button
          onClick={() => dispatch(setIsDarkMode(!isDarkMode))}
          className={iconBtn}
          aria-label={isDarkMode ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
          title={isDarkMode ? "Giao diện sáng" : "Giao diện tối"}
        >
          {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <div className="mx-2 hidden h-6 w-px bg-line md:block" aria-hidden />
        {me && (
          <div className="flex items-center gap-2">
            <UserAvatar user={me} size={30} />
            <div className="hidden leading-tight md:block">
              <p className="text-sm font-medium text-ink">{me.displayName}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[me.role]}</p>
            </div>
          </div>
        )}
        <button onClick={doLogout} className={`${iconBtn} ml-1`} aria-label="Đăng xuất" title="Đăng xuất">
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
