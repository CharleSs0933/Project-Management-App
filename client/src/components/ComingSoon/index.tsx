import Header from "@/components/Header";
import { pageClass } from "@/lib/ui";

const ComingSoon = ({ title }: { title: string }) => (
  <div className={pageClass}>
    <Header name={title} description="Đang xây dựng" />
  </div>
);

export default ComingSoon;
