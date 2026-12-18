import type { Role, User } from "@prisma/client";

export type PublicUser = {
  id: number;
  username: string;
  displayName: string;
  role: Role;
  profilePictureUrl: string | null;
  isActive: boolean;
};

export type UserRef = Pick<PublicUser, "id" | "username" | "displayName" | "profilePictureUrl">;

export function toPublicUser(u: User): PublicUser {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    profilePictureUrl: u.profilePictureUrl,
    isActive: u.isActive,
  };
}

export function toUserRef(u: Pick<User, "id" | "username" | "displayName" | "profilePictureUrl">): UserRef {
  return { id: u.id, username: u.username, displayName: u.displayName, profilePictureUrl: u.profilePictureUrl };
}
