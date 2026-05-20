import { useState } from 'react'
import { useAppState } from './context/AppContext'
import { useGateway } from './hooks/useGateway'
import { Sidebar } from './components/Sidebar'
import { ChatView } from './components/ChatView'
import { ConnectionBadge } from './components/ConnectionBadge'

function ConnectionPanel() {
  const { state, dispatch } = useAppState()
  const { connect, disconnect, connected, connecting } = useGateway()
  const [showPanel, setShowPanel] = useState(false)

  return (
    <div className="relative">
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-[var(--color-surface-hover)] text-sm text-[var(--color-text)]"
      >
        <ConnectionBadge />
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform ${showPanel ? 'rotate-180' : ''}`}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {showPanel && (
        <div className="absolute top-full right-0 mt-1 w-80 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl shadow-lg p-4 z-50">
          <div className="space-y-3">
            {state.connectError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2 text-xs text-red-400 font-mono break-all">
                {state.connectError}
              </div>
            )}
            <div>
              <label className="block text-xs text-[var(--color-text-muted)] mb-1">Gateway URL</label>
              <input
                type="text"
                value={state.gatewayUrl}
                onChange={(e) => dispatch({ type: 'SET_GATEWAY_URL', payload: e.target.value })}
                placeholder="ws://localhost:18789"
                className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--color-text-muted)] mb-1">Token (optional)</label>
              <input
                type="password"
                value={state.gatewayToken}
                onChange={(e) => dispatch({ type: 'SET_GATEWAY_TOKEN', payload: e.target.value })}
                placeholder="Authentication token"
                className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Password (optional)</label>
              <input
                type="password"
                value={state.gatewayPassword}
                onChange={(e) => dispatch({ type: 'SET_GATEWAY_PASSWORD', payload: e.target.value })}
                placeholder="Gateway password"
                className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              />
            </div>
            <div className="flex gap-2 pt-1">
              {!connected ? (
                <button
                  onClick={() => {
                    dispatch({ type: 'SET_CONNECT_ERROR', payload: null })
                    connect()
                    setShowPanel(false)
                  }}
                  disabled={connecting}
                  className="flex-1 bg-[var(--color-accent)] text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-40"
                >
                  {connecting ? 'Connecting...' : 'Connect'}
                </button>
              ) : (
                <button
                  onClick={() => {
                    disconnect()
                    setShowPanel(false)
                  }}
                  className="flex-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg px-4 py-2 text-sm font-medium hover:bg-red-500/30"
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function TabBar() {
  const { state, dispatch } = useAppState()

  const tabs: Array<{ id: typeof state.activeTab; label: string }> = [
    { id: 'chat', label: 'Chat' },
    { id: 'sessions', label: 'Sessions' },
    { id: 'config', label: 'Config' },
  ]

  return (
    <div className="flex items-center gap-1 px-2 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: tab.id })}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            state.activeTab === tab.id
              ? 'text-[var(--color-accent)] border-b-2 border-[var(--color-accent)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

function SessionsPlaceholder() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-[var(--color-text-muted)]">
      <p className="text-sm">Session management coming soon.</p>
      <p className="text-xs mt-1">Use the sidebar for now.</p>
    </div>
  )
}

function ConfigPlaceholder() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-[var(--color-text-muted)]">
      <p className="text-sm">Configuration coming soon.</p>
      <p className="text-xs mt-1">Use the OpenClaw Control UI for full config.</p>
    </div>
  )
}

export default function App() {
  const { state, dispatch } = useAppState()

  return (
    <div className="flex h-screen w-screen bg-[var(--color-bg)] text-[var(--color-text)] overflow-hidden">
      {state.sidebarOpen && (
        <div className="w-72 flex-shrink-0">
          <Sidebar />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center gap-3">
            {!state.sidebarOpen && (
              <button
                onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
                className="p-1.5 rounded-lg hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            )}
            <h1 className="text-sm font-semibold text-[var(--color-text)]">OpenClaw WebChat</h1>
          </div>
          <ConnectionPanel />
        </div>

        <TabBar />

        <div className="flex-1 min-h-0">
          {state.activeTab === 'chat' && <ChatView />}
          {state.activeTab === 'sessions' && <SessionsPlaceholder />}
          {state.activeTab === 'config' && <ConfigPlaceholder />}
        </div>
      </div>
    </div>
  )
}
