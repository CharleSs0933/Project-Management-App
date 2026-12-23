"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormField from "@/components/FormField";
import Header from "@/components/Header";
import { LoadError } from "@/components/PageState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cardClass, errorMessage, errorText, pageClass, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { useChangePasswordMutation, useGetProjectQuery, useUpdateProjectMutation } from "@/state/api";

const ErrorLine = ({ text }: { text: string | null }) =>
  text && (
    <p role="alert" className={errorText}>
      {text}
    </p>
  );

function PasswordCard() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mismatch, setMismatch] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setMismatch("Mật khẩu nhập lại không khớp.");
      return;
    }
    try {
      await changePassword({ currentPassword: current, newPassword: next }).unwrap();
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success("Đã đổi mật khẩu");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form className={cn(cardClass, "space-y-4")} onSubmit={submit}>
      <h2 className={sectionTitle}>Đổi mật khẩu</h2>
      <FormField label="Mật khẩu hiện tại">
        {(f) => <Input {...f} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}
      </FormField>
      <FormField label="Mật khẩu mới" hint="Tối thiểu 8 ký tự.">
        {(f) => <Input {...f} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}
      </FormField>
      <FormField label="Nhập lại mật khẩu mới" error={mismatch}>
        {(f) => (
          <Input
            {...f}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setMismatch(null);
            }}
          />
        )}
      </FormField>
      <ErrorLine text={error} />
      <Button type="submit" disabled={isLoading || !current || !next}>
        Đổi mật khẩu
      </Button>
    </form>
  );
}

function ProjectCard() {
  const { data: project, isError, isFetching, refetch } = useGetProjectQuery();
  const [updateProject, { isLoading }] = useUpdateProjectMutation();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!project) return;
    setName(project.name);
    setKey(project.key);
    setDescription(project.description ?? "");
  }, [project]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await updateProject({ name, key: key.toUpperCase(), description }).unwrap();
      toast.success("Đã lưu thông tin dự án");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!project) {
    return isError ? (
      <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được thông tin dự án.</LoadError>
    ) : (
      <Skeleton className="h-80" role="status" aria-label="Đang tải thông tin dự án" />
    );
  }

  return (
    <form className={cn(cardClass, "space-y-4")} onSubmit={submit}>
      <h2 className={sectionTitle}>Dự án</h2>
      <FormField label="Tên dự án">
        {(f) => <Input {...f} value={name} onChange={(e) => setName(e.target.value)} />}
      </FormField>
      <FormField label="Mã dự án" hint="Dùng làm tiền tố mã ticket, ví dụ PRJ-12.">
        {(f) => <Input {...f} value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} />}
      </FormField>
      <FormField label="Mô tả">
        {(f) => <Textarea {...f} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />}
      </FormField>
      <ErrorLine text={error} />
      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Đang lưu…" : "Lưu"}
      </Button>
    </form>
  );
}

export default function SettingsPage() {
  return (
    <div className={pageClass}>
      <Header name="Cài đặt" />
      <div className="grid max-w-4xl grid-cols-1 items-start gap-6 md:grid-cols-2">
        <PasswordCard />
        <ProjectCard />
      </div>
    </div>
  );
}
