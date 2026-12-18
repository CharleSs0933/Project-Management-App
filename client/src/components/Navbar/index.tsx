"use client";

import { useAppDispatch, useAppSelector } from "@/app/redux";
import { setIsDarkMode, setIsSidebarCollapsed } from "@/state";
import { ROLE_LABEL, useLogoutMutation, useMeQuery } from "@/state/api";
import { LogOut, Menu, Moon, Sun } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";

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
    <div className="flex items-center justify-between bg-white px-4 py-3 dark:bg-black">
      <div className="flex items-center gap-8">
        {isSidebarCollapsed && (
          <button onClick={() => dispatch(setIsSidebarCollapsed(false))}>
            <Menu className="h-8 w-8 dark:text-white" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <NotificationBell />
        <button
          onClick={() => dispatch(setIsDarkMode(!isDarkMode))}
          className="rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
          title="Chế độ tối"
        >
          {isDarkMode ? <Sun className="h-6 w-6 dark:text-white" /> : <Moon className="h-6 w-6" />}
        </button>
        <div className="mx-2 hidden min-h-[2em] w-[0.1rem] bg-gray-200 md:inline-block" />
        {me && (
          <span className="text-sm font-medium dark:text-white">
            {me.displayName}
            <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 dark:bg-dark-tertiary dark:text-gray-200">
              {ROLE_LABEL[me.role]}
            </span>
          </span>
        )}
        <button
          onClick={doLogout}
          className="flex items-center gap-1 rounded p-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700"
        >
          <LogOut className="h-5 w-5" /> Đăng xuất
        </button>
      </div>
    </div>
  );
};

export default Navbar;
