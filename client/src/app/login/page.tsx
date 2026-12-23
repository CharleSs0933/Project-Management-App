"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLoginMutation } from "@/state/api";
import { errorMessage } from "@/lib/ui";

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
        className="w-full max-w-sm space-y-5 rounded-lg border border-border bg-card p-6 sm:p-8"
      >
        <div className="space-y-3">
          <Image src="/logo.png" alt="" width={40} height={40} className="rounded-lg" />
          <div>
            <h1 className="text-2xl font-semibold">Đăng nhập</h1>
            <p className="mt-1 text-sm text-muted-foreground">Dùng tài khoản được cấp cho nhóm.</p>
          </div>
        </div>
        <FormField label="Tên đăng nhập">
          {(f) => <Input {...f} value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />}
        </FormField>
        <FormField label="Mật khẩu">
          {(f) => (
            <Input {...f} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          )}
        </FormField>
        {error && (
          <p role="alert" className="rounded-md bg-danger px-3 py-2 text-sm text-danger-foreground">
            {errorMessage(error)}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isLoading || !username || !password}>
          {isLoading ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </form>
    </div>
  );
}
