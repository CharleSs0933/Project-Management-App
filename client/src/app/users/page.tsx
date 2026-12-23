"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import DataTable from "@/components/DataTable";
import Header from "@/components/Header";
import { LoadError } from "@/components/PageState";
import UserAvatar from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { errorMessage, pageClass } from "@/lib/ui";
import { ROLE_LABEL, User, useGetUsersQuery, useMeQuery, useUpdateUserMutation } from "@/state/api";
import ResetPasswordModal from "./ResetPasswordModal";
import UserFormModal from "./UserFormModal";

export default function UsersPage() {
  const { data: users, isError, isFetching, refetch } = useGetUsersQuery();
  const { data: me } = useMeQuery();
  const [updateUser] = useUpdateUserMutation();
  const [editing, setEditing] = useState<User | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);

  const openForm = (user: User | null) => {
    setEditing(user);
    setIsFormOpen(true);
  };

  const toggleActive = async (u: User) => {
    try {
      await updateUser({ id: u.id, isActive: !u.isActive }).unwrap();
      toast.success(u.isActive ? `Đã vô hiệu hóa ${u.displayName}` : `Đã kích hoạt ${u.displayName}`);
    } catch (err) {
      toast.error(`Chưa cập nhật được ${u.displayName}`, { description: errorMessage(err) });
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: "displayName",
      header: "Tên hiển thị",
      meta: { className: "w-full" },
      cell: ({ row: { original: u } }) => (
        <span className="flex items-center gap-2 font-medium">
          <UserAvatar user={u} size={28} />
          {u.displayName}
        </span>
      ),
    },
    { accessorKey: "username", header: "Tên đăng nhập" },
    { id: "role", accessorFn: (u) => ROLE_LABEL[u.role], header: "Vai trò" },
    {
      id: "isActive",
      accessorFn: (u) => (u.isActive ? "Hoạt động" : "Đã vô hiệu"),
      header: "Trạng thái",
      cell: ({ row, getValue }) => <Badge variant={row.original.isActive ? "success" : "neutral"}>{getValue<string>()}</Badge>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Thao tác</span>,
      cell: ({ row: { original: u } }) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={`Thao tác với ${u.displayName}`} title="Thao tác" />}
          >
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => openForm(u)}>Sửa</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setResetting(u)}>Đặt lại mật khẩu</DropdownMenuItem>
            {u.id !== me?.user.id && (
              <DropdownMenuItem variant={u.isActive ? "destructive" : "default"} onClick={() => toggleActive(u)}>
                {u.isActive ? "Vô hiệu hóa" : "Kích hoạt"}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className={pageClass}>
      <Header
        name="Người dùng"
        description="Tài khoản của thành viên nhóm. Vai trò chỉ là nhãn, mọi người đều có toàn quyền."
        buttonComponent={
          <Button onClick={() => openForm(null)}>
            <Plus aria-hidden /> Thêm người dùng
          </Button>
        }
      />
      {isError && !users ? (
        <LoadError onRetry={refetch} retrying={isFetching}>Chưa tải được danh sách người dùng.</LoadError>
      ) : (
        <DataTable
          label="Danh sách người dùng"
          columns={columns}
          data={users}
          getRowId={(u) => String(u.id)}
          pageSize={100}
          className="min-w-[500px]"
        />
      )}
      <UserFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} user={editing} />
      <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />
    </div>
  );
}
