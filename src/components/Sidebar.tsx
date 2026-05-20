import { useState, useRef, useEffect } from 'react'
import { useAppState } from '../context/AppContext'
import { useSessions } from '../hooks/useSessions'

export function Sidebar() {
  const { state, dispatch } = useAppState()
  const { sessions, activeSessionKey, createSession, setActiveSession, deleteSession, renameSession } = useSessions()
  const [search, setSearch] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const editInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (editingKey && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingKey])

  const filtered = sessions.filter((s) => {
    const q = search.toLowerCase()
    return (
      (s.label?.toLowerCase().includes(q) ?? false) ||
      (s.derivedTitle?.toLowerCase().includes(q) ?? false) ||
      (s.displayName?.toLowerCase().includes(q) ?? false) ||
      (s.lastMessagePreview?.toLowerCase().includes(q) ?? false)
    )
  })

  const formatTime = (ts: number | null) => {
    if (!ts) return ''
    const d = new Date(ts)
    const now = new Date()
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  const handleDeleteClick = (key: string) => {
    if (confirmDelete === key) {
      deleteSession(key)
      setConfirmDelete(null)
      if (confirmTimerRef.current) {
        clearTimeout(confirmTimerRef.current)
        confirmTimerRef.current = null
      }
    } else {
      setConfirmDelete(key)
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
      confirmTimerRef.current = setTimeout(() => {
        setConfirmDelete(null)
        confirmTimerRef.current = null
      }, 3000)
    }
  }

  const startRename = (key: string, currentTitle: string) => {
    setEditingKey(key)
    setEditValue(currentTitle)
    setConfirmDelete(null)
  }

  const commitRename = (key: string) => {
    renameSession(key, editValue)
    setEditingKey(null)
    setEditValue('')
  }

  const cancelRename = () => {
    setEditingKey(null)
    setEditValue('')
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-surface)] border-r border-[var(--color-border)]">
      <div className="flex items-center justify-between px-3 py-3 border-b border-[var(--color-border)]">
        <button
          onClick={() => {
            console.log('[Sidebar] create session clicked, connected:', state.connected)
            createSession()
          }}
          className="flex items-center gap-2 bg-[var(--color-accent)] text-white rounded-lg px-3 py-1.5 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New chat
        </button>
        <button
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
          className="p-1.5 rounded-lg hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />
          </svg>
        </button>
      </div>

      <div className="px-3 py-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sessions..."
          className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-3 py-1.5 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
        {filtered.map((session) => {
          const isActive = session.key === activeSessionKey
          const title = session.label || session.derivedTitle || session.displayName || session.subject || `Session ${session.key.slice(0, 10)}`
          return (
            <div
              key={session.key}
              onClick={() => setActiveSession(session.key)}
              className={`group relative rounded-lg px-3 py-2 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30'
                  : 'hover:bg-[var(--color-surface-hover)] border border-transparent'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {editingKey === session.key ? (
                    <input
                      ref={editInputRef}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation()
                          commitRename(session.key)
                        } else if (e.key === 'Escape') {
                          e.stopPropagation()
                          cancelRename()
                        }
                      }}
                      onBlur={() => commitRename(session.key)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full text-sm bg-[var(--color-bg)] border border-[var(--color-accent)] rounded px-2 py-0.5 text-[var(--color-text)] focus:outline-none"
                    />
                  ) : (
                    <p
                      className={`text-sm font-medium truncate ${
                        isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-text)]'
                      }`}
                    >
                      {title}
                    </p>
                  )}
                  {session.lastMessagePreview && editingKey !== session.key && (
                    <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                      {session.lastMessagePreview}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span className="text-[10px] text-[var(--color-text-muted)]">
                    {formatTime(session.updatedAt)}
                  </span>
                  <button
                    onMouseDown={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      startRename(session.key, title)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--color-accent)]/20 text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-all"
                    title="Rename"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                  <button
                    onMouseDown={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteClick(session.key)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-[var(--color-text-muted)] hover:text-red-400 transition-all"
                    title="Delete"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
              {confirmDelete === session.key && (
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteSession(session.key)
                    setConfirmDelete(null)
                    if (confirmTimerRef.current) {
                      clearTimeout(confirmTimerRef.current)
                      confirmTimerRef.current = null
                    }
                  }}
                  className="absolute inset-0 bg-[var(--color-bg)]/90 rounded-lg flex items-center justify-center cursor-pointer"
                >
                  <span className="text-xs text-red-400 font-medium">Click again to delete</span>
                </div>
              )}
            </div>
          )
        })}

        {filtered.length === 0 && sessions.length > 0 && (
          <div className="text-center py-4 text-sm text-[var(--color-text-muted)]">
            No sessions match your search
          </div>
        )}

        {sessions.length === 0 && state.connected && (
          <div className="text-center py-4 text-sm text-[var(--color-text-muted)]">
            No sessions yet. Start a new chat!
          </div>
        )}
      </div>
    </div>
  )
}
