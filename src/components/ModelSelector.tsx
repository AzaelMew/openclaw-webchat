import { useAppState } from '../context/AppContext'
import { useSessions } from '../hooks/useSessions'

export function ModelSelector() {
  const { state } = useAppState()
  const { patchSession, activeSessionKey } = useSessions()

  const activeRow = state.sessionsResult?.sessions?.find((s) => s.key === activeSessionKey)
  const currentModel = activeRow?.model ?? state.sessionsResult?.defaults?.model ?? ''

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    if (activeSessionKey) {
      patchSession(activeSessionKey, { model: value || null })
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">Model</label>
      <select
        value={currentModel}
        onChange={handleChange}
        disabled={!state.connected || !activeSessionKey}
        className="text-xs bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md px-2 py-1 text-[var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)] max-w-[200px]"
      >
        <option value="">Default</option>
        {state.models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name || m.id}
          </option>
        ))}
      </select>
    </div>
  )
}
