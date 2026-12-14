import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function extractText(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      if (isValidElement<{ children?: ReactNode }>(child)) return extractText(child.props.children);
      return "";
    })
    .join("");
}

function slugifyHeading(text: string): string {
  return text.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/**
 * Renders Markdown to React elements directly — never dangerouslySetInnerHTML,
 * and no rehype-raw plugin, so literal HTML embedded in stored content is
 * printed as text rather than executed. This is the sanitization boundary
 * for blog_posts.content_markdown and security_writeups.content_markdown.
 */
export function Markdown({ content }: { content: string }) {
  return (
    <div className="prose-content max-w-none text-body text-foreground-muted">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children, ...props }) => (
            <h1 id={slugifyHeading(extractText(children))} className="scroll-mt-24" {...props}>
              {children}
            </h1>
          ),
          h2: ({ children, ...props }) => (
            <h2 id={slugifyHeading(extractText(children))} className="scroll-mt-24" {...props}>
              {children}
            </h2>
          ),
          h3: ({ children, ...props }) => (
            <h3 id={slugifyHeading(extractText(children))} className="scroll-mt-24" {...props}>
              {children}
            </h3>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
