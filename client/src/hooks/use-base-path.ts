"use client";

import { useSelectedLayoutSegments } from "next/navigation";

/**
 * Đường dẫn của trang đang nằm dưới. Khi mở ticket bằng dialog, URL là /tickets/[key] nhưng trang dưới vẫn là
 * trang cũ, nên khung app phải dựa vào đây thay vì usePathname. Chỉ dùng được trong khung app (root layout).
 */
export const useBasePath = () => `/${useSelectedLayoutSegments().join("/")}`;

/** Nơi quay về khi đóng dialog ticket, do BasePathTracker ghi lại. */
export const basePage = { href: "/", depth: 0 };
