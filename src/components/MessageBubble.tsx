import { useMemo, useRef } from 'react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import type { ChatMessage } from '../gateway/types'

marked.setOptions({
  breaks: true,
  gfm: true,
})

function renderMarkdown(text: string): string {
  return DOMPurify.sanitize(marked.parse(text) as string)
}

export function MessageBubble({
  message,
  streaming,
}: {
  message: ChatMessage
  streaming?: boolean
}) {
  const isUser = message.role === 'user'
  const isTool = message.role === 'tool'
  const contentRef = useRef<HTMLDivElement>(null)

  const rawText =
    typeof message.content === 'string'
      ? message.content
      : Array.isArray(message.content)
        ? message.content
            .map((c) => (typeof c === 'string' ? c : c.text ?? ''))
            .join('')
        : ''

  const html = useMemo(() => renderMarkdown(rawText), [rawText])

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
          isUser
            ? 'bg-[var(--color-accent)] text-white'
            : isTool
              ? 'bg-amber-600 text-white'
              : 'bg-[var(--color-surface-strong)] text-[var(--color-text)]'
        }`}
      >
        {isUser ? 'U' : isTool ? 'T' : 'AI'}
      </div>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-[var(--color-accent)] text-white'
            : 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)]'
        }`}
      >
        <div
          ref={contentRef}
          className="prose prose-sm max-w-none prose-pre:bg-[var(--color-code-bg)] prose-pre:text-[var(--color-text)] prose-code:text-[var(--color-accent)] prose-code:bg-[var(--color-code-bg)] prose-code:px-1 prose-code:rounded"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {streaming && (
          <span className="inline-block w-1.5 h-4 ml-0.5 bg-[var(--color-accent)] animate-pulse align-middle" />
        )}
        {message.usage && (
          <div className="mt-1.5 text-[10px] text-[var(--color-text-muted)] opacity-60">
            {message.usage.input ?? 0} in / {message.usage.output ?? 0} out
            {message.usage.cost?.total
              ? ` · $${message.usage.cost.total.toFixed(4)}`
              : ''}
          </div>
        )}
      </div>
    </div>
  )
}

export function StreamingBubble({ text }: { text: string }) {
  const html = useMemo(() => renderMarkdown(text), [text])

  return (
    <div className="flex gap-3 flex-row">
      <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-[var(--color-surface-strong)] text-[var(--color-text)]">
        AI
      </div>
      <div className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)]">
        <div
          className="prose prose-sm max-w-none prose-pre:bg-[var(--color-code-bg)] prose-pre:text-[var(--color-text)] prose-code:text-[var(--color-accent)] prose-code:bg-[var(--color-code-bg)] prose-code:px-1 prose-code:rounded"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <span className="inline-block w-1.5 h-4 ml-0.5 bg-[var(--color-accent)] animate-pulse align-middle" />
      </div>
    </div>
  )
}
