import type { PublicUser } from "../dto/user";

/**
 * Điểm kiểm tra quyền duy nhất. MVP: mọi người đã đăng nhập được làm mọi việc,
 * trừ sửa/xóa comment (chỉ tác giả).
 */
export function can(user: PublicUser, action: string, resource?: { authorId?: number }): boolean {
  if (action === "comment.edit" || action === "comment.delete") {
    return resource?.authorId === user.id;
  }
  return true;
}
