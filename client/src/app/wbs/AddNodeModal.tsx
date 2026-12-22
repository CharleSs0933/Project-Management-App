"use client";

import { useEffect, useState } from "react";
import BlockEditor from "@/components/BlockEditor";
import Modal from "@/components/Modal";
import { btnPrimary, btnSecondary, errorMessage, errorText, inputClass, labelClass } from "@/lib/ui";
import { useGetUsersQuery } from "@/state/api";
import { WbsNode, useCreateWbsNodeMutation } from "@/state/wbsApi";
import { flatten, indentLabel } from "./wbsUtils";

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
  parentId: parentId === null ? "" : String(parentId),
  name: "",
  ownerId: "",
  estimate: "",
  description: "",
});

export default function AddNodeModal({ isOpen, parentId, tree, onClose, onCreated }: Props) {
  const { data: users } = useGetUsersQuery();
  const [create, { isLoading }] = useCreateWbsNodeMutation();
  const [form, setForm] = useState(blank(parentId));
  const [err, setErr] = useState<string | null>(null);
  // Đổi key mỗi lần mở để editor mô tả bắt đầu trống.
  const [session, setSession] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setForm(blank(parentId));
    setErr(null);
    setSession((s) => s + 1);
  }, [isOpen, parentId]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (open: boolean) => {
    if (!form.name.trim()) {
      setErr("Nhập tên node");
      return;
    }
    setErr(null);
    try {
      const node = await create({
        parentId: form.parentId ? Number(form.parentId) : null,
        name: form.name.trim(),
        ownerId: form.ownerId ? Number(form.ownerId) : null,
        estimate: form.estimate.trim() === "" ? null : Number(form.estimate),
        description: form.description.trim() || null,
      }).unwrap();
      onCreated(node, open);
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} name="Thêm node WBS">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <label className={labelClass}>
          Node cha
          <select className={`${inputClass} mt-1`} value={form.parentId} onChange={set("parentId")}>
            <option value="">— Node gốc (cấp cao nhất) —</option>
            {flatten(tree).map(({ node, depth }) => (
              <option key={node.id} value={node.id}>
                {indentLabel(node, depth)}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Tên <span className="text-destructive">*</span>
          <input
            className={`${inputClass} mt-1`}
            value={form.name}
            onChange={set("name")}
            maxLength={200}
            autoFocus
            required
            placeholder="Ví dụ: Khảo sát quy trình kho"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Người phụ trách
            <select className={`${inputClass} mt-1`} value={form.ownerId} onChange={set("ownerId")}>
              <option value="">— Chưa có —</option>
              {users
                ?.filter((u) => u.isActive)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
            </select>
          </label>
          <label className={labelClass}>
            Ước lượng (giờ)
            <input className={`${inputClass} mt-1`} type="number" min={0} step="0.5" value={form.estimate} onChange={set("estimate")} />
          </label>
        </div>
        <div className="space-y-1">
          <span className={labelClass}>Mô tả</span>
          {isOpen && (
            <BlockEditor
              key={session}
              markdown=""
              editable
              onChange={(description) => setForm((f) => ({ ...f, description }))}
            />
          )}
          <p className="text-xs text-muted-foreground">Gõ “/” để chèn tiêu đề, danh sách, bảng…</p>
        </div>
        {err && (
          <p role="alert" className={errorText}>
            {err}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Hủy
          </button>
          <button type="button" className={btnSecondary} disabled={isLoading} onClick={() => submit(true)}>
            Tạo &amp; mở
          </button>
          <button type="submit" className={btnPrimary} disabled={isLoading}>
            {isLoading ? "Đang tạo…" : "Tạo"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
