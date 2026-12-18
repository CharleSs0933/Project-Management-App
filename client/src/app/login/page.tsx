"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLoginMutation } from "@/state/api";
import { btnPrimary, errorMessage, inputClass } from "@/lib/ui";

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
    <div className="flex min-h-screen w-full items-center justify-center bg-gray-100 dark:bg-dark-bg">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 shadow dark:bg-dark-secondary"
      >
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="logo" width={36} height={36} />
          <h1 className="text-xl font-semibold dark:text-white">Đăng nhập</h1>
        </div>
        <label className="block text-sm dark:text-gray-200">
          Tên đăng nhập
          <input
            className={`${inputClass} mt-1`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            autoComplete="username"
          />
        </label>
        <label className="block text-sm dark:text-gray-200">
          Mật khẩu
          <input
            className={`${inputClass} mt-1`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error && <p className="text-sm text-red-600">{errorMessage(error)}</p>}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={isLoading || !username || !password}>
          {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
    </div>
  );
}
