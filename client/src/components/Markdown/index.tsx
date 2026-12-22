import ReactMarkdown from "react-markdown";

const Markdown = ({ children }: { children: string }) => (
  <div className="max-w-none space-y-2 wrap-break-word text-sm leading-relaxed text-foreground [&_a]:text-primary [&_a]:underline [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_blockquote]:border-l-4 [&_blockquote]:border-input [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground">
    <ReactMarkdown>{children}</ReactMarkdown>
  </div>
);

export default Markdown;
