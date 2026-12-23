"use client";

import { useEffect, useState } from "react";
import FieldSelect from "@/components/FieldSelect";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Role, ROLE_LABEL, User, useCreateUserMutation, useUpdateUserMutation } from "@/state/api";
import { errorMessage, errorText } from "@/lib/ui";

const roleOptions = (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }));

type Props = { isOpen: boolean; onClose: () => void; user?: User | null };

const UserFormModal = ({ isOpen, onClose, user }: Props) => {
  const [createUser, createState] = useCreateUserMutation();
  const [updateUser, updateState] = useUpdateUserMutation();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<Role>("DEV");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUsername(user?.username ?? "");
    setDisplayName(user?.displayName ?? "");
    setRole(user?.role ?? "DEV");
    setPassword("");
    setError(null);
  }, [isOpen, user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (user) await updateUser({ id: user.id, displayName, role }).unwrap();
      else await createUser({ username, displayName, role, password }).unwrap();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const busy = createState.isLoading || updateState.isLoading;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      name={user ? "Sửa người dùng" : "Thêm người dùng"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="user-form" disabled={busy}>
            {busy ? "Đang lưu…" : user ? "Lưu" : "Tạo tài khoản"}
          </Button>
        </>
      }
    >
      <form id="user-form" className="space-y-4" onSubmit={submit}>
        {!user && (
          <FormField label="Tên đăng nhập" required>
            {(f) => <Input {...f} autoFocus autoComplete="off" aria-required value={username} onChange={(e) => setUsername(e.target.value)} />}
          </FormField>
        )}
        <FormField label="Tên hiển thị" required>
          {(f) => <Input {...f} autoFocus={!!user} aria-required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />}
        </FormField>
        <FormField label="Vai trò">
          {(f) => <FieldSelect {...f} bordered label="Vai trò" value={role} options={roleOptions} onChange={setRole} />}
        </FormField>
        {!user && (
          <FormField label="Mật khẩu ban đầu" required hint="Tối thiểu 8 ký tự.">
            {(f) => (
              <Input
                {...f}
                type="password"
                autoComplete="new-password"
                aria-required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </FormField>
        )}
        {error && (
          <p role="alert" className={errorText}>
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
};

export default UserFormModal;
