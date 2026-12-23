/** Một dòng nhãn – giá trị trong khối chi tiết. Đặt trong <dl>. */
const FieldRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid min-h-8 grid-cols-[8rem_minmax(0,1fr)] items-center gap-2">
    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

export default FieldRow;
