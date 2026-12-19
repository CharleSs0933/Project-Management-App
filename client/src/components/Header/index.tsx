type Props = {
  name: React.ReactNode;
  /** Dòng mô tả ngắn dưới tiêu đề. */
  description?: React.ReactNode;
  buttonComponent?: React.ReactNode;
};

/** Tiêu đề trang: dùng một lần ở đầu mỗi trang. */
const Header = ({ name, description, buttonComponent }: Props) => (
  <div className="flex w-full flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{name}</h1>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </div>
    {buttonComponent && <div className="flex flex-wrap items-center gap-2">{buttonComponent}</div>}
  </div>
);

export default Header;
