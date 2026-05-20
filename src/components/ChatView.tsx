import { useRef, useEffect } from 'react'
import { useAppState } from '../context/AppContext'
import { useChat } from '../hooks/useChat'
import { MessageBubble, StreamingBubble } from './MessageBubble'
import { ChatInput } from './ChatInput'
import { ModelSelector } from './ModelSelector'
import { ThinkingToggle } from './ThinkingToggle'
import { ConnectionBadge } from './ConnectionBadge'

export function ChatView() {
  const { state } = useAppState()
  const { messages, stream, loading, error } = useChat(state.activeSessionKey)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, stream])

  const activeRow = state.sessionsResult?.sessions?.find((s) => s.key === state.activeSessionKey)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-3 min-w-0">
          <ConnectionBadge />
          {activeRow && (
            <span className="text-xs text-[var(--color-text-muted)] truncate max-w-[200px]">
              {activeRow.label || activeRow.derivedTitle || activeRow.displayName || activeRow.key.slice(0, 12)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <ModelSelector />
          <ThinkingToggle />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {loading && messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-[var(--color-text-muted)] text-sm">
            Loading messages...
          </div>
        )}

        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-[var(--color-text-muted)]">
            <div className="text-4xl mb-4">🦞</div>
            <h2 className="text-lg font-medium text-[var(--color-text)] mb-1">OpenClaw</h2>
            <p className="text-sm">Start a conversation or select a session</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <MessageBubble key={idx} message={msg} />
        ))}

        {stream && <StreamingBubble text={stream} />}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg px-4 py-2 text-sm">
              {error}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-bg)]">
        <ChatInput sessionKey={state.activeSessionKey} />
        <div className="text-center mt-1.5">
          <p className="text-[10px] text-[var(--color-text-muted)] opacity-50">
            OpenClaw may produce inaccurate information. Use slash commands with /help.
          </p>
        </div>
      </div>
    </div>
  )
}
