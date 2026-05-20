import { useAppState } from '../context/AppContext'

export function ConnectionBadge() {
  const { state } = useAppState()

  return (
    <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
      <span
        className={`inline-block w-2 h-2 rounded-full ${
          state.connected
            ? 'bg-emerald-500'
            : state.connecting
              ? 'bg-amber-500 animate-pulse'
              : 'bg-red-500'
        }`}
      />
      <span>
        {state.connected
          ? 'Connected'
          : state.connecting
            ? 'Connecting...'
            : 'Disconnected'}
      </span>
    </div>
  )
}
