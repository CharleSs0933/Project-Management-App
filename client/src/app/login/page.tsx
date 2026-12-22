"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLoginMutation } from "@/state/api";
import { btnPrimary, errorMessage, inputClass, labelClass } from "@/lib/ui";

export default function LoginPage() {
  const router = useRouter();
  const [login, { isLoading, error }] = useLoginMutation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login({ username, password }).unwrap();
      router.replace("/");
      router.refresh();
    } catch {
      // lỗi hiển thị qua `error`
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-5 rounded-xl border border-border bg-card p-8 shadow-overlay"
      >
        <div className="space-y-3">
          <Image src="/logo.png" alt="" width={40} height={40} className="rounded-lg" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Đăng nhập</h1>
            <p className="mt-1 text-sm text-muted-foreground">Dùng tài khoản được cấp cho nhóm.</p>
          </div>
        </div>
        <label className={labelClass}>
          Tên đăng nhập
          <input
            className={`${inputClass} mt-1`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            autoComplete="username"
          />
        </label>
        <label className={labelClass}>
          Mật khẩu
          <input
            className={`${inputClass} mt-1`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error && (
          <p role="alert" className="rounded-md bg-danger px-3 py-2 text-sm text-destructive">
            {errorMessage(error)}
          </p>
        )}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={isLoading || !username || !password}>
          {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
    </div>
  );
}
