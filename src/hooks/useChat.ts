import { useEffect, useCallback, useRef } from 'react'
import { useAppState } from '../context/AppContext'
import { useGateway } from './useGateway'
import type { ChatHistoryResult, ChatMessage } from '../gateway/types'

export function useChat(sessionKey: string | null) {
  const { state, dispatch } = useAppState()
  const { request, connected, client } = useGateway()
  const subscribedKeyRef = useRef<string | null>(null)

  const chat = sessionKey ? state.chatSessions[sessionKey] ?? {
    messages: [],
    stream: null,
    runId: null,
    sending: false,
    loading: false,
    error: null,
  } : {
    messages: [],
    stream: null,
    runId: null,
    sending: false,
    loading: false,
    error: null,
  }

  useEffect(() => {
    if (!connected || !client || !sessionKey) return

    if (subscribedKeyRef.current === sessionKey) return

    if (subscribedKeyRef.current) {
      request('sessions.messages.unsubscribe', { key: subscribedKeyRef.current }).catch(() => {})
    }

    subscribedKeyRef.current = sessionKey

    request('sessions.messages.subscribe', { key: sessionKey }).catch(() => {})

    dispatch({ type: 'SET_CHAT_LOADING', payload: { key: sessionKey, loading: true } })
    dispatch({ type: 'SET_CHAT_ERROR', payload: { key: sessionKey, error: null } })
    request<ChatHistoryResult>('chat.history', { sessionKey, limit: 100 })
      .then((result) => {
        console.log('[useChat] history loaded, messages:', result.messages?.length ?? 0)
        dispatch({ type: 'SET_CHAT_MESSAGES', payload: { key: sessionKey, messages: result.messages ?? [] } })
        dispatch({ type: 'SET_CHAT_LOADING', payload: { key: sessionKey, loading: false } })
      })
      .catch((err) => {
        console.error('[useChat] history failed for', sessionKey, ':', err)
        const errMsg = typeof err === 'object' && err !== null && 'message' in err
          ? String((err as Record<string, unknown>).message)
          : String(err)
        dispatch({ type: 'SET_CHAT_ERROR', payload: { key: sessionKey, error: `Failed to load history: ${errMsg}` } })
        dispatch({ type: 'SET_CHAT_MESSAGES', payload: { key: sessionKey, messages: [] } })
        dispatch({ type: 'SET_CHAT_LOADING', payload: { key: sessionKey, loading: false } })
      })

    return () => {
      if (subscribedKeyRef.current) {
        request('sessions.messages.unsubscribe', { key: subscribedKeyRef.current }).catch(() => {})
      }
    }
  }, [connected, client, sessionKey, request, dispatch])

  const sendMessage = useCallback(
    async (text: string) => {
      if (!connected || !sessionKey) return

      const userMsg: ChatMessage = {
        role: 'user',
        content: text,
        timestamp: Date.now(),
      }
      dispatch({ type: 'APPEND_CHAT_MESSAGE', payload: { key: sessionKey, message: userMsg } })
      dispatch({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: true } })
      dispatch({ type: 'SET_CHAT_ERROR', payload: { key: sessionKey, error: null } })

      try {
        const result = await request<{ runId?: string }>('chat.send', {
          sessionKey,
          message: text,
          idempotencyKey: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        })
        if (result?.runId) {
          dispatch({ type: 'SET_CHAT_RUN_ID', payload: { key: sessionKey, runId: result.runId } })
        }
      } catch (err) {
        dispatch({ type: 'SET_CHAT_ERROR', payload: { key: sessionKey, error: String(err) } })
        dispatch({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: false } })
      }
    },
    [connected, sessionKey, request, dispatch],
  )

  const abortChat = useCallback(async () => {
    if (!connected || !sessionKey) return
    try {
      const params: Record<string, unknown> = { sessionKey }
      if (chat.runId) {
        params.runId = chat.runId
      }
      await request('chat.abort', params)
      dispatch({ type: 'SET_CHAT_STREAM', payload: { key: sessionKey, stream: null } })
      dispatch({ type: 'SET_CHAT_RUN_ID', payload: { key: sessionKey, runId: null } })
      dispatch({ type: 'SET_CHAT_SENDING', payload: { key: sessionKey, sending: false } })
    } catch (err) {
      console.error('Failed to abort:', err)
    }
  }, [connected, sessionKey, chat.runId, request, dispatch])

  return {
    messages: chat.messages,
    stream: chat.stream,
    runId: chat.runId,
    sending: chat.sending,
    loading: chat.loading,
    error: chat.error,
    sendMessage,
    abortChat,
  }
}
