import { useEffect, useRef, useCallback } from 'react'
import { GatewayClient } from '../gateway/client'
import { useAppState } from '../context/AppContext'
import type {
  GatewayEventFrame,
  ChatEvent,
  ChatMessage,
  GatewaySessionRow,
  SessionsListResult,
  ModelCatalogEntry,
} from '../gateway/types'

// Module-level singleton: shared across all useGateway() callers
let sharedClient: GatewayClient | null = null
let sharedClientId = 0

function getSharedClient() {
  return sharedClient
}

function setSharedClient(client: GatewayClient | null) {
  sharedClient = client
}

export function useGateway() {
  const { state, dispatch } = useAppState()
  const dispatchRef = useRef(dispatch)
  dispatchRef.current = dispatch
  const stateRef = useRef(state)
  stateRef.current = state
  const clientIdRef = useRef<number>(0)

  const handleEvent = useCallback((evt: GatewayEventFrame) => {
    if (evt.event === 'sessions.changed') {
      const payload = evt.payload as Record<string, unknown>
      if (payload.reason === 'deleted') {
        dispatchRef.current({ type: 'REMOVE_SESSION', payload: payload.sessionKey as string })
      } else {
        const row: Partial<GatewaySessionRow> & { key: string } = {
          key: (payload.sessionKey ?? payload.key) as string,
        }
        for (const field of Object.keys(payload)) {
          if (field !== 'sessionKey' && field !== 'reason' && field !== 'phase' && field !== 'ts' && field !== 'messageId' && field !== 'messageSeq' && field !== 'type') {
            ;(row as Record<string, unknown>)[field] = payload[field]
          }
        }
        dispatchRef.current({ type: 'UPDATE_SESSION_ROW', payload: row })
      }
    } else if (evt.event === 'session.message') {
      const payload = evt.payload as { sessionKey: string; message: ChatMessage; messageId?: string; messageSeq?: number }
      dispatchRef.current({
        type: 'UPDATE_SESSION_ROW',
        payload: { key: payload.sessionKey, updatedAt: Date.now() },
      })
    } else if (evt.event === 'chat') {
      const payload = evt.payload as ChatEvent
      const sessionKey = payload.sessionKey
      // Route events to the correct session by sessionKey.
      // If we have a runId stored for this session, also verify runId matches
      // to avoid processing stale events after switching sessions.
      const sessionChat = stateRef.current.chatSessions[sessionKey]
      const sessionRunId = sessionChat?.runId
      if (sessionRunId && payload.runId !== sessionRunId) {
        // This event is for a different run in the same session; ignore it
        return
      }
      if (payload.state === 'delta') {
        const text = extractText(payload.message)
        if (text) {
          dispatchRef.current({ type: 'APPEND_CHAT_STREAM', payload: { key: sessionKey, text } })
        }
      } else if (payload.state === 'final') {
        const msg = payload.message as ChatMessage | undefined
        if (msg) {
          dispatchRef.current({ type: 'APPEND_CHAT_MESSAGE', payload: { key: sessionKey, message: msg } })
        }
        dispatchRef.current({ type: 'SET_CHAT_STREAM', payload: { key: sessionKey, stream: null } })
        dispatchRef.current({ type: 'SET_CHAT_RUN_ID', payload: { key: sessionKey, runId: null } })
        dispatchRef.current({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: false } })
      } else if (payload.state === 'aborted') {
        dispatchRef.current({ type: 'SET_CHAT_STREAM', payload: { key: sessionKey, stream: null } })
        dispatchRef.current({ type: 'SET_CHAT_RUN_ID', payload: { key: sessionKey, runId: null } })
        dispatchRef.current({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: false } })
      } else if (payload.state === 'error') {
        dispatchRef.current({ type: 'SET_CHAT_ERROR', payload: { key: sessionKey, error: payload.errorMessage ?? 'Unknown error' } })
        dispatchRef.current({ type: 'SET_CHAT_STREAM', payload: { key: sessionKey, stream: null } })
        dispatchRef.current({ type: 'SET_CHAT_RUN_ID', payload: { key: sessionKey, runId: null } })
        dispatchRef.current({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: false } })
      }
    }
  }, [])

  const loadInitialData = useCallback(async (client: GatewayClient) => {
    try {
      await client.request('sessions.subscribe')
    } catch {
      // ignore, gateway may not support it yet
    }
    try {
      const models = await client.request('models.list', { view: 'configured' })
      dispatchRef.current({
        type: 'SET_MODELS',
        payload: (models as { models: ModelCatalogEntry[] }).models ?? [],
      })
    } catch {
      // ignore
    }
    try {
      const result = await client.request('sessions.list', {
        limit: 100,
        includeDerivedTitles: true,
        includeLastMessage: true,
      })
      dispatchRef.current({
        type: 'SET_SESSIONS',
        payload: result as SessionsListResult,
      })
      const sessions = (result as SessionsListResult).sessions
      if (!stateRef.current.activeSessionKey && sessions.length > 0) {
        dispatchRef.current({ type: 'SET_ACTIVE_SESSION', payload: sessions[0].key })
      }
    } catch {
      // ignore
    }
  }, [])

  const connect = useCallback(() => {
    const existing = getSharedClient()
    if (existing) {
      existing.stop()
    }
    dispatch({ type: 'SET_CONNECTING', payload: true })
    dispatch({ type: 'SET_CONNECTED', payload: false })
    dispatch({ type: 'SET_HELLO', payload: null })

    sharedClientId += 1
    const myClientId = sharedClientId
    clientIdRef.current = myClientId

    const client = new GatewayClient({
      url: state.gatewayUrl,
      token: state.gatewayToken || undefined,
      password: state.gatewayPassword || undefined,
      clientName: 'openclaw-control-ui',
      clientVersion: 'webchat',
      onHello: (hello) => {
        // Only apply if this is still the current client
        if (clientIdRef.current !== myClientId) return
        console.log('[useGateway] hello-ok received, version:', hello.server.version)
        dispatchRef.current({ type: 'SET_HELLO', payload: hello })
        dispatchRef.current({ type: 'SET_CONNECTED', payload: true })
        dispatchRef.current({ type: 'SET_CONNECTING', payload: false })
        dispatchRef.current({ type: 'SET_CONNECT_ERROR', payload: null })
        loadInitialData(client)
      },
      onEvent: handleEvent,
      onClose: (info) => {
        if (clientIdRef.current !== myClientId) return
        console.log('[useGateway] closed:', info.code, info.reason)
        dispatchRef.current({ type: 'SET_CONNECTED', payload: false })
        dispatchRef.current({ type: 'SET_CONNECTING', payload: false })
      },
      onConnectError: (error) => {
        if (clientIdRef.current !== myClientId) return
        console.error('[useGateway] connect error:', error)
        dispatchRef.current({ type: 'SET_CONNECT_ERROR', payload: error })
        dispatchRef.current({ type: 'SET_CONNECTING', payload: false })
      },
    })
    setSharedClient(client)
    client.start()
  }, [state.gatewayUrl, state.gatewayToken, state.gatewayPassword, dispatch, loadInitialData, handleEvent])

  const disconnect = useCallback(() => {
    const existing = getSharedClient()
    if (existing) {
      existing.stop()
      setSharedClient(null)
    }
    clientIdRef.current = 0
    dispatch({ type: 'SET_CONNECTED', payload: false })
    dispatch({ type: 'SET_CONNECTING', payload: false })
  }, [dispatch])

  const request = useCallback(
    <T = unknown>(method: string, params?: unknown): Promise<T> => {
      const client = getSharedClient()
      if (!client) throw new Error('Not connected')
      return client.request(method, params)
    },
    [],
  )

  useEffect(() => {
    return () => {
      // Only stop if this component instance owns the current client
      const existing = getSharedClient()
      if (existing && clientIdRef.current === sharedClientId) {
        existing.stop()
        setSharedClient(null)
      }
    }
  }, [])

  return {
    connected: state.connected,
    connecting: state.connecting,
    connect,
    disconnect,
    request,
    client: getSharedClient(),
  }
}

function extractText(message: unknown): string {
  if (!message) return ''
  if (typeof message === 'string') return message
  const m = message as Record<string, unknown>
  if (typeof m.text === 'string') return m.text
  if (typeof m.content === 'string') return m.content
  if (Array.isArray(m.content)) {
    return m.content
      .map((c) => (typeof c === 'string' ? c : (c as { text?: string }).text ?? ''))
      .join('')
  }
  return ''
}
