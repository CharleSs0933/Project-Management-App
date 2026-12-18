import ReactMarkdown from "react-markdown";

const Markdown = ({ children }: { children: string }) => (
  <div className="prose-sm max-w-none space-y-2 break-words dark:text-gray-200 [&_a]:text-blue-primary [&_a]:underline [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1 dark:[&_code]:bg-dark-tertiary">
    <ReactMarkdown>{children}</ReactMarkdown>
  </div>
);

export default Markdown;
