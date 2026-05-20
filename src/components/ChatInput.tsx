import { useState, useRef, useCallback, useEffect } from 'react'
import { useAppState } from '../context/AppContext'
import { useChat } from '../hooks/useChat'
import { useSessions } from '../hooks/useSessions'
import { parseSlashCommand, getCommandHelpText, findSlashCommands, type SlashCommand } from '../commands/slashCommands'
import { SlashCommandMenu } from './SlashCommandMenu'

export function ChatInput({ sessionKey }: { sessionKey: string | null }) {
  const { state, dispatch } = useAppState()
  const { sendMessage, abortChat, sending } = useChat(sessionKey)
  const { createSession, patchSession, resetSession, compactSession } = useSessions()
  const [text, setText] = useState('')
  const [showCommands, setShowCommands] = useState(false)
  const [matches, setMatches] = useState<SlashCommand[]>([])
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const trimmed = text.trim()

  useEffect(() => {
    if (trimmed.startsWith('/')) {
      const spaceIdx = trimmed.indexOf(' ')
      const prefix = spaceIdx >= 0 ? trimmed.slice(0, spaceIdx) : trimmed
      setMatches(findSlashCommands(prefix))
      setShowCommands(true)
    } else {
      setMatches([])
      setShowCommands(false)
    }
  }, [trimmed])

  const handleLocalCommand = useCallback(
    async (key: string, args: string) => {
      switch (key) {
        case 'new':
          await createSession(args || undefined)
          break
        case 'reset':
          if (sessionKey) await resetSession(sessionKey)
          break
        case 'compact':
          if (sessionKey) await compactSession(sessionKey)
          break
        case 'stop':
          await abortChat()
          break
        case 'think':
          if (sessionKey && args) {
            await patchSession(sessionKey, { thinkingLevel: args })
          }
          break
        case 'model':
          if (sessionKey && args) {
            await patchSession(sessionKey, { model: args })
          }
          break
        case 'verbose':
          if (sessionKey && args) {
            await patchSession(sessionKey, { verboseLevel: args })
          }
          break
        case 'fast':
          if (sessionKey && args) {
            await patchSession(sessionKey, { fastMode: args === 'on' })
          }
          break
        case 'help': {
          if (!sessionKey) break
          dispatch({
            type: 'APPEND_CHAT_MESSAGE',
            payload: { key: sessionKey, message: { role: 'assistant', content: getCommandHelpText(), timestamp: Date.now() } },
          })
          break
        }
        default:
          if (sessionKey) {
            await sendMessage(`/${key} ${args}`.trim())
          }
      }
    },
    [sessionKey, createSession, resetSession, compactSession, abortChat, patchSession, sendMessage, dispatch],
  )

  const handleSend = useCallback(async () => {
    const t = text.trim()
    if (!t || sending) return

    const parsed = parseSlashCommand(t)
    if (parsed?.command.local) {
      await handleLocalCommand(parsed.command.key, parsed.args)
      setText('')
      setShowCommands(false)
      return
    }

    if (!sessionKey) {
      await createSession()
    }

    await sendMessage(t)
    setText('')
    setShowCommands(false)
  }, [text, sending, sessionKey, handleLocalCommand, sendMessage, createSession])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showCommands && matches.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedCommandIndex((i) => (i + 1) % matches.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedCommandIndex((i) => (i - 1 + matches.length) % matches.length)
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        const cmd = matches[selectedCommandIndex]
        if (cmd) handleCommandSelect(cmd, '')
        return
      }
      if (e.key === 'Escape') {
        setShowCommands(false)
        return
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleCommandSelect = (cmd: SlashCommand, args: string) => {
    setText(`${cmd.aliases[0]} ${args}`.trim() + ' ')
    setShowCommands(false)
    textareaRef.current?.focus()
  }

  return (
    <div className="relative">
      <SlashCommandMenu matches={matches} selectedIndex={selectedCommandIndex} onSelect={handleCommandSelect} visible={showCommands} />
      <div className="flex gap-2 items-end bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={state.connected ? 'Message OpenClaw... (Shift+Enter for newline)' : 'Connect to gateway first...'}
          disabled={!state.connected}
          rows={Math.min(6, text.split('\n').length)}
          className="flex-1 bg-transparent text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] resize-none focus:outline-none min-h-[24px] max-h-[200px] py-1 px-1"
        />
        {sending ? (
          <button
            onClick={abortChat}
            className="flex-shrink-0 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-red-500/30 transition-colors"
          >
            Stop
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!trimmed || !state.connected}
            className="flex-shrink-0 bg-[var(--color-accent)] text-white rounded-lg px-3 py-1.5 text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            Send
          </button>
        )}
      </div>
    </div>
  )
}
