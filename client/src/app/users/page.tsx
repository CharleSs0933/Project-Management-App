"use client";

import { useState } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import Header from "@/components/Header";
import UserAvatar from "@/components/UserAvatar";
import { Plus } from "lucide-react";
import { dataGridClassNames, dataGridSx } from "@/lib/dataGrid";
import { btnLink, btnLinkDanger, btnPrimary, errorMessage, pageClass } from "@/lib/ui";
import {
  ROLE_LABEL,
  User,
  useGetUsersQuery,
  useMeQuery,
  useResetPasswordMutation,
  useUpdateUserMutation,
} from "@/state/api";
import UserFormModal from "./UserFormModal";

export default function UsersPage() {
  const { data: users, isLoading } = useGetUsersQuery();
  const { data: me } = useMeQuery();
  const [updateUser] = useUpdateUserMutation();
  const [resetPassword] = useResetPasswordMutation();
  const [editing, setEditing] = useState<User | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const toggleActive = async (u: User) => {
    try {
      await updateUser({ id: u.id, isActive: !u.isActive }).unwrap();
      setNotice(null);
    } catch (err) {
      setNotice(errorMessage(err));
    }
  };

  const doReset = async (u: User) => {
    const password = window.prompt(`Mật khẩu mới cho ${u.displayName} (tối thiểu 8 ký tự):`);
    if (!password) return;
    try {
      await resetPassword({ id: u.id, password }).unwrap();
      setNotice(`Đã đặt lại mật khẩu cho ${u.displayName}`);
    } catch (err) {
      setNotice(errorMessage(err));
    }
  };

  const columns: GridColDef<User>[] = [
    {
      field: "profilePictureUrl",
      headerName: "Ảnh",
      width: 70,
      sortable: false,
      renderCell: (p) => (
        <div className="flex h-full items-center">
          <UserAvatar user={p.row} size={32} />
        </div>
      ),
    },
    { field: "displayName", headerName: "Tên hiển thị", flex: 1, minWidth: 160 },
    { field: "username", headerName: "Tên đăng nhập", width: 150 },
    { field: "role", headerName: "Vai trò", width: 90, valueGetter: (_v, row) => ROLE_LABEL[row.role] },
    {
      field: "isActive",
      headerName: "Trạng thái",
      width: 120,
      renderCell: (p) =>
        p.row.isActive ? (
          <span className="rounded-md bg-success px-1.5 py-0.5 text-xs font-medium text-success-foreground ring-1 ring-inset ring-success-bold/25">Hoạt động</span>
        ) : (
          <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-input">Đã vô hiệu</span>
        ),
    },
    {
      field: "actions",
      headerName: "Thao tác",
      width: 330,
      sortable: false,
      renderCell: (p) => (
        <div className="flex h-full items-center gap-4">
          <button className={btnLink} onClick={() => { setEditing(p.row); setIsFormOpen(true); }}>
            Sửa
          </button>
          <button className={btnLink} onClick={() => doReset(p.row)}>
            Đặt lại mật khẩu
          </button>
          {p.row.id !== me?.user.id && (
            <button className={p.row.isActive ? btnLinkDanger : btnLink} onClick={() => toggleActive(p.row)}>
              {p.row.isActive ? "Vô hiệu hóa" : "Kích hoạt"}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={pageClass}>
      <Header
        name="Người dùng"
        description="Tài khoản của thành viên nhóm. Vai trò chỉ là nhãn, mọi người đều có toàn quyền."
        buttonComponent={
          <button className={btnPrimary} onClick={() => { setEditing(null); setIsFormOpen(true); }}>
            <Plus className="h-4 w-4" aria-hidden /> Thêm người dùng
          </button>
        }
      />
      {notice && <p role="status" className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">{notice}</p>}
      <div style={{ height: 650, width: "100%" }}>
        <DataGrid
          rows={users ?? []}
          columns={columns}
          loading={isLoading}
          getRowId={(row) => row.id}
          pagination
          className={dataGridClassNames}
          sx={dataGridSx}
        />
      </div>
      <UserFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} user={editing} />
    </div>
  );
}
