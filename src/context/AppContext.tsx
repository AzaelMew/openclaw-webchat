import { createContext, useContext, useReducer, type ReactNode } from 'react'
import type {
  GatewaySessionRow,
  SessionsListResult,
  ModelCatalogEntry,
  ChatMessage,
  GatewayHelloOk,
} from '../gateway/types'

// ─── Per-Session Chat State ────────────────────────────────────────────────

export type SessionChatState = {
  messages: ChatMessage[]
  stream: string | null
  runId: string | null
  sending: boolean
  loading: boolean
  error: string | null
}

function emptyChatState(): SessionChatState {
  return {
    messages: [],
    stream: null,
    runId: null,
    sending: false,
    loading: false,
    error: null,
  }
}

// ─── App State ─────────────────────────────────────────────────────────────

export type AppState = {
  // Connection
  connected: boolean
  connecting: boolean
  gatewayUrl: string
  gatewayToken: string
  gatewayPassword: string
  hello: GatewayHelloOk | null

  // Data
  sessionsResult: SessionsListResult | null
  models: ModelCatalogEntry[]
  commands: Array<{ name: string; aliases: string[]; description: string; category?: string; tier?: string }>

  // Active session
  activeSessionKey: string | null

  // Per-session chat state
  chatSessions: Record<string, SessionChatState>

  // Connection
  connectError: string | null

  // UI
  sidebarOpen: boolean
  activeTab: 'chat' | 'sessions' | 'config'
}

const initialState: AppState = {
  connected: false,
  connecting: false,
  gatewayUrl: localStorage.getItem('oc-gateway-url') ?? 'ws://localhost:18789',
  gatewayToken: localStorage.getItem('oc-gateway-token') ?? '',
  gatewayPassword: localStorage.getItem('oc-gateway-password') ?? '',
  hello: null,
  sessionsResult: null,
  models: [],
  commands: [],
  activeSessionKey: null,
  chatSessions: {},
  connectError: null,
  sidebarOpen: true,
  activeTab: 'chat',
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function getChat(state: AppState, key: string | null): SessionChatState {
  if (!key) return emptyChatState()
  return state.chatSessions[key] ?? emptyChatState()
}

function setChat(
  state: AppState,
  key: string | null,
  patch: Partial<SessionChatState>,
): AppState {
  if (!key) return state
  const existing = state.chatSessions[key] ?? emptyChatState()
  return {
    ...state,
    chatSessions: {
      ...state.chatSessions,
      [key]: { ...existing, ...patch },
    },
  }
}

// ─── Actions ───────────────────────────────────────────────────────────────

export type AppAction =
  | { type: 'SET_CONNECTING'; payload: boolean }
  | { type: 'SET_CONNECTED'; payload: boolean }
  | { type: 'SET_HELLO'; payload: GatewayHelloOk | null }
  | { type: 'SET_GATEWAY_URL'; payload: string }
  | { type: 'SET_GATEWAY_TOKEN'; payload: string }
  | { type: 'SET_GATEWAY_PASSWORD'; payload: string }
  | { type: 'SET_SESSIONS'; payload: SessionsListResult }
  | { type: 'SET_MODELS'; payload: ModelCatalogEntry[] }
  | { type: 'SET_COMMANDS'; payload: AppState['commands'] }
  | { type: 'SET_ACTIVE_SESSION'; payload: string | null }
  | { type: 'SET_CHAT_MESSAGES'; payload: { key: string; messages: ChatMessage[] } }
  | { type: 'APPEND_CHAT_MESSAGE'; payload: { key: string; message: ChatMessage } }
  | { type: 'UPDATE_LAST_MESSAGE'; payload: { key: string; patch: Partial<ChatMessage> } }
  | { type: 'SET_CHAT_STREAM'; payload: { key: string; stream: string | null } }
  | { type: 'APPEND_CHAT_STREAM'; payload: { key: string; text: string } }
  | { type: 'SET_CHAT_RUN_ID'; payload: { key: string; runId: string | null } }
  | { type: 'SET_CHAT_SENDING'; payload: { key: string; sending: boolean } }
  | { type: 'SET_CHAT_LOADING'; payload: { key: string; loading: boolean } }
  | { type: 'SET_CHAT_ERROR'; payload: { key: string; error: string | null } }
  | { type: 'SET_CONNECT_ERROR'; payload: string | null }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_ACTIVE_TAB'; payload: AppState['activeTab'] }
  | { type: 'UPDATE_SESSION_ROW'; payload: Partial<GatewaySessionRow> & { key: string } }
  | { type: 'REMOVE_SESSION'; payload: string }
  | { type: 'ADD_SESSION'; payload: GatewaySessionRow }
  | { type: 'DELETE_CHAT_SESSION'; payload: string }

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CONNECTING':
      return { ...state, connecting: action.payload }
    case 'SET_CONNECTED':
      return { ...state, connected: action.payload }
    case 'SET_HELLO':
      return { ...state, hello: action.payload }
    case 'SET_GATEWAY_URL':
      localStorage.setItem('oc-gateway-url', action.payload)
      return { ...state, gatewayUrl: action.payload }
    case 'SET_GATEWAY_TOKEN':
      localStorage.setItem('oc-gateway-token', action.payload)
      return { ...state, gatewayToken: action.payload }
    case 'SET_GATEWAY_PASSWORD':
      localStorage.setItem('oc-gateway-password', action.payload)
      return { ...state, gatewayPassword: action.payload }
    case 'SET_SESSIONS':
      return { ...state, sessionsResult: action.payload }
    case 'SET_MODELS':
      return { ...state, models: action.payload }
    case 'SET_COMMANDS':
      return { ...state, commands: action.payload }
    case 'SET_ACTIVE_SESSION':
      return { ...state, activeSessionKey: action.payload }
    case 'SET_CHAT_MESSAGES':
      return setChat(state, action.payload.key, { messages: action.payload.messages })
    case 'APPEND_CHAT_MESSAGE': {
      const existing = getChat(state, action.payload.key)
      return setChat(state, action.payload.key, {
        messages: [...existing.messages, action.payload.message],
      })
    }
    case 'UPDATE_LAST_MESSAGE': {
      const existing = getChat(state, action.payload.key)
      const msgs = [...existing.messages]
      if (msgs.length > 0) {
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...action.payload.patch }
      }
      return setChat(state, action.payload.key, { messages: msgs })
    }
    case 'SET_CHAT_STREAM':
      return setChat(state, action.payload.key, { stream: action.payload.stream })
    case 'APPEND_CHAT_STREAM': {
      const existing = getChat(state, action.payload.key)
      return setChat(state, action.payload.key, {
        stream: (existing.stream ?? '') + action.payload.text,
      })
    }
    case 'SET_CHAT_RUN_ID':
      return setChat(state, action.payload.key, { runId: action.payload.runId })
    case 'SET_CHAT_SENDING':
      return setChat(state, action.payload.key, { sending: action.payload.sending })
    case 'SET_CHAT_LOADING':
      return setChat(state, action.payload.key, { loading: action.payload.loading })
    case 'SET_CHAT_ERROR':
      return setChat(state, action.payload.key, { error: action.payload.error })
    case 'SET_CONNECT_ERROR':
      return { ...state, connectError: action.payload }
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen }
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload }
    case 'UPDATE_SESSION_ROW': {
      if (!state.sessionsResult) return state
      const sessions = state.sessionsResult.sessions.map((s) =>
        s.key === action.payload.key ? { ...s, ...action.payload } : s
      )
      return { ...state, sessionsResult: { ...state.sessionsResult, sessions } }
    }
    case 'REMOVE_SESSION': {
      if (!state.sessionsResult) return state
      const sessions = state.sessionsResult.sessions.filter((s) => s.key !== action.payload)
      const next: AppState = { ...state, sessionsResult: { ...state.sessionsResult, sessions } }
      // Also clean up chat state
      const chatSessions = { ...state.chatSessions }
      delete chatSessions[action.payload]
      next.chatSessions = chatSessions
      if (state.activeSessionKey === action.payload) {
        next.activeSessionKey = null
      }
      return next
    }
    case 'ADD_SESSION': {
      if (!state.sessionsResult) return state
      const exists = state.sessionsResult.sessions.some((s) => s.key === action.payload.key)
      if (exists) return state
      return {
        ...state,
        sessionsResult: {
          ...state.sessionsResult,
          sessions: [action.payload, ...state.sessionsResult.sessions],
        },
      }
    }
    case 'DELETE_CHAT_SESSION': {
      const chatSessions = { ...state.chatSessions }
      delete chatSessions[action.payload]
      return { ...state, chatSessions }
    }
    default:
      return state
  }
}

// ─── Context ───────────────────────────────────────────────────────────────

const AppContext = createContext<{
  state: AppState
  dispatch: React.Dispatch<AppAction>
} | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>
}

export function useAppState() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppState must be inside AppProvider')
  return ctx
}
