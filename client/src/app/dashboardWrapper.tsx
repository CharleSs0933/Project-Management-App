"use client";

import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import MuiThemeBridge from "@/components/MuiThemeBridge";
import ProjectHeader from "@/components/ProjectHeader";
import { BasePathTracker } from "@/components/TicketDialog";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { setIsSidebarCollapsed } from "@/state";
import StoreProvider, { useAppDispatch, useAppSelector } from "./redux";
import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";

const DashboardLayout = ({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const isSidebarCollapsed = useAppSelector((state) => state.global.isSidebarCollapsed);

  return (
    <SidebarProvider
      open={!isSidebarCollapsed}
      onOpenChange={(open) => dispatch(setIsSidebarCollapsed(!open))}
      className="flex-col"
    >
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <ProjectHeader />
          {children}
        </main>
      </div>
      <Suspense fallback={null}>
        <BasePathTracker />
      </Suspense>
      {modal}
    </SidebarProvider>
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

const DashboardWrapper = ({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) => {
  const pathname = usePathname();
  return (
    <StoreProvider>
      <ThemeSync />
      <MuiThemeBridge>
        {pathname === "/login" ? children : <DashboardLayout modal={modal}>{children}</DashboardLayout>}
      </MuiThemeBridge>
      <Toaster />
    </StoreProvider>
  );
};

export default DashboardWrapper;
