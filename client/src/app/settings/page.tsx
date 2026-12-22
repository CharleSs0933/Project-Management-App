"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { btnPrimary, cardClass, errorMessage, inputClass, labelClass, pageClass, sectionTitle } from "@/lib/ui";
import { useChangePasswordMutation, useGetProjectQuery, useUpdateProjectMutation } from "@/state/api";

type Msg = { ok: boolean; text: string } | null;

const MsgLine = ({ msg }: { msg: Msg }) =>
  msg ? (
    <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success-foreground" : "text-destructive"}`}>
      {msg.text}
    </p>
  ) : null;

function PasswordCard() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<Msg>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setMsg({ ok: false, text: "Mật khẩu nhập lại không khớp" });
      return;
    }
    try {
      await changePassword({ currentPassword: current, newPassword: next }).unwrap();
      setCurrent("");
      setNext("");
      setConfirm("");
      setMsg({ ok: true, text: "Đã đổi mật khẩu" });
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <form className={`${cardClass} space-y-4`} onSubmit={submit}>
      <h2 className={sectionTitle}>Đổi mật khẩu</h2>
      <label className={labelClass}>
        Mật khẩu hiện tại
        <input className={`${inputClass} mt-1`} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </label>
      <label className={labelClass}>
        Mật khẩu mới
        <input className={`${inputClass} mt-1`} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Tối thiểu 8 ký tự.</span>
      </label>
      <label className={labelClass}>
        Nhập lại mật khẩu mới
        <input className={`${inputClass} mt-1`} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </label>
      <MsgLine msg={msg} />
      <button className={btnPrimary} disabled={isLoading || !current || !next}>
        Đổi mật khẩu
      </button>
    </form>
  );
}

function ProjectCard() {
  const { data: project } = useGetProjectQuery();
  const [updateProject, { isLoading }] = useUpdateProjectMutation();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<Msg>(null);

  useEffect(() => {
    if (!project) return;
    setName(project.name);
    setKey(project.key);
    setDescription(project.description ?? "");
  }, [project]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProject({ name, key: key.toUpperCase(), description }).unwrap();
      setMsg({ ok: true, text: "Đã lưu thông tin dự án" });
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <form className={`${cardClass} space-y-4`} onSubmit={submit}>
      <h2 className={sectionTitle}>Dự án</h2>
      <label className={labelClass}>
        Tên dự án
        <input className={`${inputClass} mt-1`} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className={labelClass}>
        Mã dự án
        <input className={`${inputClass} mt-1`} value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Dùng làm tiền tố mã ticket, ví dụ PRJ-12.</span>
      </label>
      <label className={labelClass}>
        Mô tả
        <textarea className={`${inputClass} mt-1`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <MsgLine msg={msg} />
      <button className={btnPrimary} disabled={isLoading}>
        Lưu
      </button>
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
