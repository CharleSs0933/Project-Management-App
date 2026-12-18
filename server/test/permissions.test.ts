import { can } from "../src/lib/permissions";
import type { PublicUser } from "../src/dto/user";

const u: PublicUser = { id: 7, username: "a", displayName: "A", role: "DEV", profilePictureUrl: null, isActive: true };

it("can cho phép mọi action thường", () => {
  expect(can(u, "sprint.start")).toBe(true);
  expect(can(u, "ticket.delete")).toBe(true);
});

it("chỉ tác giả sửa/xóa comment", () => {
  expect(can(u, "comment.edit", { authorId: u.id })).toBe(true);
  expect(can(u, "comment.delete", { authorId: u.id })).toBe(true);
  expect(can(u, "comment.edit", { authorId: u.id + 1 })).toBe(false);
  expect(can(u, "comment.delete", { authorId: u.id + 1 })).toBe(false);
});
