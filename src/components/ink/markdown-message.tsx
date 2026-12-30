'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Mentor reply markdown, Ink Proof variant. Same elements and text sizes as the shared
 * MarkdownMessage, restyled: 12px between blocks, surface-grey code, pen-underline links.
 */
export function InkMarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="mb-3 mt-4 text-lg font-bold first:mt-0">{children}</h1>,
        h2: ({ children }) => (
          <h2 className="mb-3 mt-4 border-b border-ink-border pb-1 text-base font-bold first:mt-0">{children}</h2>
        ),
        h3: ({ children }) => <h3 className="mb-2 mt-3 text-sm font-semibold first:mt-0">{children}</h3>,
        p: ({ children }) => <p className="mb-3 leading-relaxed last:mb-0">{children}</p>,
        ul: ({ children }) => (
          <ul className="mb-3 list-outside list-disc space-y-1 pl-4 last:mb-0">{children}</ul>
        ),
        ol: ({ children }) => (
          <ol className="mb-3 list-outside list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>
        ),
        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
        em: ({ children }) => <em className="italic">{children}</em>,
        hr: () => <hr className="my-4 border-ink-border" />,
        blockquote: ({ children }) => (
          <blockquote className="mb-3 border-l-4 border-ink-border-hover pl-3 text-ink-text-muted last:mb-0">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="mb-3 overflow-x-auto rounded-ink-md border border-ink-border last:mb-0">
            <table className="w-full border-collapse text-xs">{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead className="bg-ink-surface">{children}</thead>,
        tbody: ({ children }) => <tbody className="divide-y divide-ink-border">{children}</tbody>,
        tr: ({ children }) => <tr>{children}</tr>,
        th: ({ children }) => (
          <th className="border-r border-ink-border px-3 py-2 text-left text-xs font-semibold last:border-r-0">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-r border-ink-border px-3 py-2 last:border-r-0">{children}</td>
        ),
        // Inline code is a bare <code>; fenced blocks arrive as <pre><code>, so <pre> resets the inline look.
        code: ({ children, ...props }) => (
          <code className="rounded-ink-sm bg-ink-surface px-1 font-mono text-xs" {...props}>
            {children}
          </code>
        ),
        pre: ({ children }) => (
          <pre className="mb-3 overflow-x-auto rounded-ink-md border border-ink-border bg-ink-surface px-4 py-3 font-mono text-xs last:mb-0 [&_code]:bg-transparent [&_code]:px-0">
            {children}
          </pre>
        ),
        a: ({ href, children }) => (
          <a href={href} className="ink-link" target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  )
}
