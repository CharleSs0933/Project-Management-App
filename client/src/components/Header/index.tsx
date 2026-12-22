type Props = {
  name: React.ReactNode;
  /** Dòng mô tả ngắn dưới tiêu đề. */
  description?: React.ReactNode;
  buttonComponent?: React.ReactNode;
  /** Trang nằm trong dự án: tên dự án đã là h1, đây chỉ là tiêu đề khu vực. */
  section?: boolean;
};

/** Tiêu đề trang: dùng một lần ở đầu mỗi trang. */
const Header = ({ name, description, buttonComponent, section }: Props) => (
  <div className="flex w-full flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      {section ? (
        <h2 className="text-base font-semibold">{name}</h2>
      ) : (
        <h1 className="text-2xl font-semibold">{name}</h1>
      )}
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    {buttonComponent && <div className="flex flex-wrap items-center gap-2">{buttonComponent}</div>}
  </div>
);

export default Header;
