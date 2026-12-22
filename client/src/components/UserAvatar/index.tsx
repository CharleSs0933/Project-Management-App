import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type Props = {
  user: { displayName: string; profilePictureUrl: string | null } | null | undefined;
  size?: number;
};

/** Màu nền cố định theo tên, để phân biệt người trong danh sách. */
const TONES = [
  "bg-info text-info-foreground",
  "bg-success text-success-foreground",
  "bg-discovery text-discovery-foreground",
  "bg-warning text-warning-foreground",
  "bg-danger text-danger-foreground",
  "bg-neutral text-neutral-foreground",
];

const toneFor = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
};

const UserAvatar = ({ user, size = 28 }: Props) => {
  const name = user?.displayName ?? "Chưa giao";
  // Avatar nhỏ chỉ đủ chỗ cho một chữ cái ở cỡ 12px.
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(size < 28 ? -1 : -2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <Avatar
      role="img"
      aria-label={name}
      title={name}
      className={cn(!user && "border border-dashed border-input after:hidden")}
      style={{ width: size, height: size }}
    >
      {user?.profilePictureUrl && <AvatarImage src={`/${user.profilePictureUrl}`} alt="" />}
      <AvatarFallback
        className={cn("font-semibold", user ? toneFor(name) : "bg-transparent")}
        style={{ fontSize: Math.max(12, Math.round(size * 0.4)) }}
      >
        {user ? initials : "?"}
      </AvatarFallback>
    </Avatar>
  );
};

export default UserAvatar;
