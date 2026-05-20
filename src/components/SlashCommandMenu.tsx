import { useRef } from 'react'
import { type SlashCommand } from '../commands/slashCommands'

export function SlashCommandMenu({
  matches,
  selectedIndex,
  onSelect,
  visible,
}: {
  matches: SlashCommand[]
  selectedIndex: number
  onSelect: (cmd: SlashCommand, args: string) => void
  visible: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  if (!visible || !matches.length) return null

  return (
    <div
      ref={containerRef}
      className="absolute bottom-full left-0 right-0 mb-1 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-lg overflow-hidden z-50"
    >
      {matches.map((cmd, idx) => (
        <button
          key={cmd.key}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault()
            onSelect(cmd, '')
          }}
          className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-[var(--color-surface-hover)] ${
            idx === selectedIndex ? 'bg-[var(--color-surface-hover)]' : ''
          }`}
        >
          <span className="font-mono text-[var(--color-accent)] text-xs">{cmd.aliases[0]}</span>
          <span className="text-[var(--color-text-muted)] text-xs truncate">{cmd.description}</span>
        </button>
      ))}
    </div>
  )
}
