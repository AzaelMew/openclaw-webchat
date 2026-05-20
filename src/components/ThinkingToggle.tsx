import { useAppState } from '../context/AppContext'
import { useSessions } from '../hooks/useSessions'
import { useThinking } from '../hooks/useThinking'

export function ThinkingToggle() {
  const { state } = useAppState()
  const { patchSession, activeSessionKey } = useSessions()
  const { currentOverride, defaultLabel, options } = useThinking()

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    if (activeSessionKey) {
      patchSession(activeSessionKey, { thinkingLevel: value || null })
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">Thinking</label>
      <select
        value={currentOverride}
        onChange={handleChange}
        disabled={!state.connected || !activeSessionKey}
        className="text-xs bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md px-2 py-1 text-[var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)] max-w-[160px]"
      >
        <option value="">{defaultLabel}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}
