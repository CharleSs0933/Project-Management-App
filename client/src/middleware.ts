import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const hasToken = Boolean(req.cookies.get("pm_token")?.value);
  const isLogin = req.nextUrl.pathname === "/login";
  if (!hasToken && !isLogin) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (hasToken && isLogin) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|favicon.ico|.*\\.(?:png|jpg|jpeg|svg)).*)"],
};
