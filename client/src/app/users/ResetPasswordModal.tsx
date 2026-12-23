"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/ui";
import { User, useResetPasswordMutation } from "@/state/api";

/** Đặt mật khẩu mới cho `user`; null = đóng. */
const ResetPasswordModal = ({ user, onClose }: { user: User | null; onClose: () => void }) => {
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPassword("");
    setError(null);
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await resetPassword({ id: user.id, password }).unwrap();
      toast.success(`Đã đặt lại mật khẩu cho ${user.displayName}`);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal
      isOpen={user !== null}
      onClose={onClose}
      name="Đặt lại mật khẩu"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="reset-password-form" disabled={isLoading || !password}>
            {isLoading ? "Đang lưu…" : "Đặt lại mật khẩu"}
          </Button>
        </>
      }
    >
      <form id="reset-password-form" onSubmit={submit}>
        <FormField label={`Mật khẩu mới cho ${user?.displayName ?? ""}`} required hint="Tối thiểu 8 ký tự." error={error}>
          {(c) => (
            <Input
              {...c}
              type="password"
              autoComplete="new-password"
              autoFocus
              aria-required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
            />
          )}
        </FormField>
      </form>
    </Modal>
  );
};

export default ResetPasswordModal;
