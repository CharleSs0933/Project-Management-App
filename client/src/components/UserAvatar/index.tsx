import Image from "next/image";

type Props = {
  user: { displayName: string; profilePictureUrl: string | null } | null | undefined;
  size?: number;
};

const UserAvatar = ({ user, size = 28 }: Props) => {
  if (!user) {
    return (
      <div
        className="flex items-center justify-center rounded-full bg-gray-200 text-xs text-gray-500 dark:bg-dark-tertiary"
        style={{ width: size, height: size }}
        title="Chưa giao"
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
        className="rounded-full object-cover"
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
      className="flex items-center justify-center rounded-full bg-blue-200 text-xs font-semibold text-gray-800"
      style={{ width: size, height: size }}
      title={user.displayName}
    >
      {initials}
    </div>
  );
};

export default UserAvatar;
