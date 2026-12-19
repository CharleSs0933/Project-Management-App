import Image from "next/image";

type Props = {
  user: { displayName: string; profilePictureUrl: string | null } | null | undefined;
  size?: number;
};

/** Màu nền cố định theo tên, để phân biệt người trong danh sách. */
const TONES = [
  "bg-blue-100 text-blue-800 dark:bg-blue-500/25 dark:text-blue-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200",
  "bg-amber-100 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200",
  "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/25 dark:text-cyan-200",
];

const toneFor = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
};

const UserAvatar = ({ user, size = 28 }: Props) => {
  const fontSize = Math.max(10, Math.round(size * 0.4));
  if (!user) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full border border-dashed border-line-strong text-muted"
        style={{ width: size, height: size, fontSize }}
        title="Chưa giao"
        aria-label="Chưa giao"
      >
        ?
      </div>
    );
  }
  if (user.profilePictureUrl) {
    return (
      <Image
        src={`/${user.profilePictureUrl}`}
        alt={user.displayName}
        title={user.displayName}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-1 ring-line"
        style={{ width: size, height: size }}
      />
    );
  }
  const initials = user.displayName
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${toneFor(user.displayName)}`}
      style={{ width: size, height: size, fontSize }}
      title={user.displayName}
      aria-label={user.displayName}
    >
      {initials}
    </div>
  );
};

export default UserAvatar;
