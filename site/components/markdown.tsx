import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  a: ({ href, children }) => {
    const safe = href && /^(https?:|mailto:)/i.test(href) ? href : undefined;
    if (!safe) return <span>{children}</span>;
    const external = safe.startsWith("http");
    return <a href={safe} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
  },
};

export function Markdown({ children }: { children: string }) {
  if (!children.trim()) return null;
  return (
    <div className="prose-template">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown>
    </div>
  );
}
