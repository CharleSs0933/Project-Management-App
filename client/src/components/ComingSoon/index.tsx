import Header from "@/components/Header";

const ComingSoon = ({ title }: { title: string }) => (
  <div className="p-8">
    <Header name={title} />
    <p className="text-gray-500">Đang xây dựng</p>
  </div>
);

export default ComingSoon;
