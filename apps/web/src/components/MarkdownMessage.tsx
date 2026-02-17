import { Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';

interface Props {
  content: string;
}

/** Markdown レンダリング + コードコピー */
export const MarkdownMessage = ({ content }: Props) => {
  return (
    <div className="prose prose-sm max-w-none prose-pre:relative">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          code(props) {
            const { children, className, ...rest } = props;
            const raw = String(children ?? '');
            const isBlock = className?.includes('language-');

            if (!isBlock) {
              return (
                <code className="rounded bg-black/10 px-1 py-0.5" {...rest}>
                  {children}
                </code>
              );
            }

            return (
              <div className="relative">
                <button
                  type="button"
                  className="absolute right-2 top-2 rounded bg-black/70 p-1 text-white"
                  onClick={() => navigator.clipboard.writeText(raw)}
                >
                  <Copy size={14} />
                </button>
                <code className={className} {...rest}>
                  {children}
                </code>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
