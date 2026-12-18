"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { Role, ROLE_LABEL, User, useCreateUserMutation, useUpdateUserMutation } from "@/state/api";
import { btnPrimary, errorMessage, inputClass } from "@/lib/ui";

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
    <Modal isOpen={isOpen} onClose={onClose} name={user ? "Sửa người dùng" : "Thêm người dùng"}>
      <form className="space-y-3" onSubmit={submit}>
        {!user && (
          <label className="block text-sm dark:text-gray-200">
            Tên đăng nhập
            <input className={`${inputClass} mt-1`} value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
        )}
        <label className="block text-sm dark:text-gray-200">
          Tên hiển thị
          <input className={`${inputClass} mt-1`} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <label className="block text-sm dark:text-gray-200">
          Vai trò
          <select className={`${inputClass} mt-1`} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        {!user && (
          <label className="block text-sm dark:text-gray-200">
            Mật khẩu ban đầu (tối thiểu 8 ký tự)
            <input
              className={`${inputClass} mt-1`}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
          {user ? "Lưu" : "Tạo tài khoản"}
        </button>
      </form>
    </Modal>
  );
};

export default UserFormModal;
