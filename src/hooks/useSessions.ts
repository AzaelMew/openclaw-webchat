import { useCallback } from 'react'
import { useAppState } from '../context/AppContext'
import { useGateway } from './useGateway'
import type { GatewaySessionRow } from '../gateway/types'

export function useSessions() {
  const { state, dispatch } = useAppState()
  const { request, connected } = useGateway()

  const createSession = useCallback(
    async (label?: string) => {
      const key = `wc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      const newSession: GatewaySessionRow = {
        key,
        label: label || 'New Chat',
        kind: 'direct',
        updatedAt: Date.now(),
      }
      dispatch({ type: 'ADD_SESSION', payload: newSession })
      dispatch({ type: 'SET_ACTIVE_SESSION', payload: key })
    },
    [dispatch],
  )

  const resetSession = useCallback(
    async (key: string) => {
      if (!connected) return
      try {
        await request('sessions.reset', { key })
        dispatch({ type: 'SET_CHAT_MESSAGES', payload: { key, messages: [] } })
      } catch (err) {
        console.error('Failed to reset session:', err)
      }
    },
    [connected, request, dispatch],
  )

  const compactSession = useCallback(
    async (key: string) => {
      if (!connected) return
      try {
        await request('sessions.compact', { key })
      } catch (err) {
        console.error('Failed to compact session:', err)
      }
    },
    [connected, request],
  )

  const deleteSession = useCallback(
    async (key: string) => {
      // Always remove from local state first (optimistic)
      dispatch({ type: 'REMOVE_SESSION', payload: key })
      if (state.activeSessionKey === key) {
        dispatch({ type: 'SET_ACTIVE_SESSION', payload: null })
      }
      // Also try to delete server-side if connected
      if (connected) {
        try {
          await request('sessions.delete', { key })
        } catch (err) {
          // Session may not exist server-side (locally-created); ignore error
          console.log('[useSessions] server delete failed (may be local session):', err)
        }
      }
    },
    [connected, request, dispatch, state.activeSessionKey],
  )

  const patchSession = useCallback(
    async (
      key: string,
      patch: {
        model?: string | null
        thinkingLevel?: string | null
        fastMode?: boolean | null
        verboseLevel?: string | null
      },
    ) => {
      if (!connected) return
      try {
        await request('sessions.patch', { key, ...patch })
        const rowPatch: Partial<GatewaySessionRow> & { key: string } = { key }
        if (patch.model !== undefined) rowPatch.model = patch.model ?? undefined
        if (patch.thinkingLevel !== undefined)
          rowPatch.thinkingLevel = patch.thinkingLevel ?? undefined
        if (patch.fastMode !== undefined) rowPatch.fastMode = patch.fastMode ?? undefined
        if (patch.verboseLevel !== undefined)
          rowPatch.verboseLevel = patch.verboseLevel ?? undefined
        dispatch({ type: 'UPDATE_SESSION_ROW', payload: rowPatch })
      } catch (err) {
        console.error('Failed to patch session:', err)
      }
    },
    [connected, request, dispatch],
  )

  const renameSession = useCallback(
    async (key: string, label: string) => {
      const trimmed = label.trim()
      if (!trimmed) return
      // Optimistic local update
      dispatch({ type: 'UPDATE_SESSION_ROW', payload: { key, label: trimmed } })
      // Sync to server if connected
      if (connected) {
        try {
          await request('sessions.patch', { key, label: trimmed })
        } catch (err) {
          console.error('Failed to rename session:', err)
        }
      }
    },
    [connected, request, dispatch],
  )

  return {
    sessions: state.sessionsResult?.sessions ?? [],
    activeSessionKey: state.activeSessionKey,
    createSession,
    resetSession,
    compactSession,
    deleteSession,
    patchSession,
    renameSession,
    setActiveSession: (key: string | null) =>
      dispatch({ type: 'SET_ACTIVE_SESSION', payload: key }),
  }
}
