"use client";

import { useEffect, useState } from "react";
import BlockEditor from "@/components/BlockEditor";
import FieldSelect from "@/components/FieldSelect";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/hooks/use-confirm";
import { personOptions } from "@/lib/ticket-options";
import { errorMessage, errorText } from "@/lib/ui";
import { useGetUsersQuery } from "@/state/api";
import { WbsNode, useCreateWbsNodeMutation } from "@/state/wbsApi";
import { parentOptions } from "./wbsUtils";

type Props = {
  isOpen: boolean;
  /** Node cha điền sẵn (null = node gốc). */
  parentId: number | null;
  tree: WbsNode[];
  onClose: () => void;
  /** `open`: người dùng bấm "Tạo & mở" để đi tới trang sửa node vừa tạo. */
  onCreated: (node: WbsNode, open: boolean) => void;
};

const blank = (parentId: number | null) => ({
  parentId,
  name: "",
  ownerId: null as number | null,
  estimate: "",
  description: "",
});

export default function AddNodeModal({ isOpen, parentId, tree, onClose, onCreated }: Props) {
  const { data: users } = useGetUsersQuery();
  const [create, { isLoading }] = useCreateWbsNodeMutation();
  const [confirmDialog, confirm] = useConfirm();
  const [form, setForm] = useState(blank(parentId));
  const [nameError, setNameError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // Đổi key mỗi lần mở để editor mô tả bắt đầu trống.
  const [session, setSession] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setForm(blank(parentId));
    setNameError(null);
    setErr(null);
    setSession((s) => s + 1);
  }, [isOpen, parentId]);

  const patch = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));

  const close = async () => {
    const dirty = JSON.stringify(form) !== JSON.stringify(blank(parentId));
    const discard = {
      title: "Bỏ node đang tạo?",
      description: "Nội dung bạn đã nhập sẽ mất.",
      action: "Bỏ nội dung",
      cancel: "Viết tiếp",
    };
    if (dirty && !(await confirm(discard))) return;
    onClose();
  };

  const submit = async (open: boolean) => {
    if (!form.name.trim()) {
      setNameError("Nhập tên node.");
      document.querySelector<HTMLInputElement>("#wbs-form [name=name]")?.focus();
      return;
    }
    setErr(null);
    try {
      const node = await create({
        parentId: form.parentId,
        name: form.name.trim(),
        ownerId: form.ownerId,
        estimate: form.estimate.trim() === "" ? null : Number(form.estimate),
        description: form.description.trim() || null,
      }).unwrap();
      onCreated(node, open);
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      name="Thêm node WBS"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Hủy
          </Button>
          <Button variant="outline" disabled={isLoading} onClick={() => submit(true)}>
            Tạo &amp; mở
          </Button>
          <Button type="submit" form="wbs-form" disabled={isLoading}>
            {isLoading ? "Đang tạo…" : "Tạo node"}
          </Button>
        </>
      }
    >
      <form
        id="wbs-form"
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <FormField label="Node cha">
          {(c) => (
            <FieldSelect {...c} bordered label="Node cha" value={form.parentId} options={parentOptions(tree)} onChange={(v) => patch({ parentId: v })} />
          )}
        </FormField>
        <FormField label="Tên" required error={nameError}>
          {(c) => (
            <Input
              {...c}
              name="name"
              value={form.name}
              onChange={(e) => {
                patch({ name: e.target.value });
                setNameError(null);
              }}
              maxLength={200}
              autoFocus
              aria-required
              placeholder="Ví dụ: Khảo sát quy trình kho"
            />
          )}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Người phụ trách">
            {(c) => (
              <FieldSelect {...c} bordered label="Người phụ trách" value={form.ownerId} options={personOptions(users, "Chưa có")} onChange={(ownerId) => patch({ ownerId })} />
            )}
          </FormField>
          <FormField label="Ước lượng (giờ)">
            {(c) => (
              <Input {...c} type="number" min={0} step="0.5" value={form.estimate} onChange={(e) => patch({ estimate: e.target.value })} />
            )}
          </FormField>
        </div>
        <div className="space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">Mô tả</span>
          {isOpen && <BlockEditor key={session} markdown="" editable onChange={(description) => patch({ description })} />}
          <p className="text-xs text-muted-foreground">Gõ “/” để chèn tiêu đề, danh sách, bảng…</p>
        </div>
        {err && (
          <p role="alert" className={errorText}>
            {err}
          </p>
        )}
      </form>
      {confirmDialog}
    </Modal>
  );
}
