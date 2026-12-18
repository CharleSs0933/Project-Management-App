"use client";

import { useState } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import Header from "@/components/Header";
import UserAvatar from "@/components/UserAvatar";
import { useAppSelector } from "@/app/redux";
import { dataGridClassNames, dataGridSxStyles } from "@/lib/utils";
import { btnPrimary, errorMessage } from "@/lib/ui";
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
  const isDarkMode = useAppSelector((s) => s.global.isDarkMode);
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
          <span className="text-green-700">Hoạt động</span>
        ) : (
          <span className="text-gray-500">Đã vô hiệu</span>
        ),
    },
    {
      field: "actions",
      headerName: "Thao tác",
      width: 330,
      sortable: false,
      renderCell: (p) => (
        <div className="flex h-full items-center gap-3 text-sm">
          <button className="text-blue-primary hover:underline" onClick={() => { setEditing(p.row); setIsFormOpen(true); }}>
            Sửa
          </button>
          <button className="text-blue-primary hover:underline" onClick={() => doReset(p.row)}>
            Đặt lại mật khẩu
          </button>
          {p.row.id !== me?.user.id && (
            <button className="text-red-600 hover:underline" onClick={() => toggleActive(p.row)}>
              {p.row.isActive ? "Vô hiệu hóa" : "Kích hoạt"}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex w-full flex-col p-8">
      <Header
        name="Người dùng"
        buttonComponent={
          <button className={btnPrimary} onClick={() => { setEditing(null); setIsFormOpen(true); }}>
            Thêm người dùng
          </button>
        }
      />
      {notice && <p className="mb-3 text-sm text-gray-700 dark:text-gray-200">{notice}</p>}
      <div style={{ height: 650, width: "100%" }}>
        <DataGrid
          rows={users ?? []}
          columns={columns}
          loading={isLoading}
          getRowId={(row) => row.id}
          pagination
          className={dataGridClassNames}
          sx={dataGridSxStyles(isDarkMode)}
        />
      </div>
      <UserFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} user={editing} />
    </div>
  );
}
