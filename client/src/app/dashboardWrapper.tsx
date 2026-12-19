"use client";

import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import MuiThemeBridge from "@/components/MuiThemeBridge";
import StoreProvider, { useAppSelector } from "./redux";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const { isSidebarCollapsed } = useAppSelector((state) => state.global);

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      <Sidebar />
      <div
        className={`flex w-full min-w-0 flex-col transition-[padding] duration-200 ${isSidebarCollapsed ? "" : "md:pl-64"}`}
      >
        <Navbar />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
};

/** Đồng bộ class "dark" trên <html> (cả trang đăng nhập). */
const ThemeSync = () => {
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);
  return null;
};

const DashboardWrapper = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  return (
    <StoreProvider>
      <ThemeSync />
      <MuiThemeBridge>
        {pathname === "/login" ? children : <DashboardLayout>{children}</DashboardLayout>}
      </MuiThemeBridge>
    </StoreProvider>
  );
};

export default DashboardWrapper;
