// OpenClaw Gateway WebSocket RPC Protocol Types
// Mirrors the protocol used by the existing Lit-based Control UI

// ─── Frames ────────────────────────────────────────────────────────────────

export type GatewayFrame =
  | { type: 'req'; id: string; method: string; params?: unknown }
  | { type: 'res'; id: string; ok: true; payload: unknown }
  | { type: 'res'; id: string; ok: false; error: GatewayError }
  | { type: 'event'; event: string; payload?: unknown; seq?: number; stateVersion?: { presence: number; health: number } }

export type GatewayError = {
  code: string
  message: string
  details?: unknown
  retryable?: boolean
  retryAfterMs?: number
}

export type GatewayEventFrame = Extract<GatewayFrame, { type: 'event' }>

// ─── Connect ───────────────────────────────────────────────────────────────

export type GatewayClientId =
  | 'webchat-ui'
  | 'openclaw-control-ui'
  | 'openclaw-tui'
  | 'webchat'
  | 'cli'
  | 'gateway-client'
  | 'openclaw-macos'
  | 'openclaw-ios'
  | 'openclaw-android'
  | 'node-host'
  | 'test'
  | 'fingerprint'
  | 'openclaw-probe'

export type GatewayClientMode =
  | 'webchat'
  | 'cli'
  | 'ui'
  | 'backend'
  | 'node'
  | 'probe'
  | 'test'

export type GatewayHelloOk = {
  type: 'hello-ok'
  protocol: number
  server: { version: string; connId: string }
  features: { methods: string[]; events: string[] }
  snapshot: GatewaySnapshot
  pluginSurfaceUrls: Record<string, string>
  auth: {
    deviceToken?: string
    role: string
    scopes: string[]
    issuedAtMs?: number
    deviceTokens?: Array<{ deviceToken: string; role: string; scopes: string[]; issuedAtMs?: number }>
  }
  policy: {
    maxPayload: number
    maxBufferedBytes: number
    tickIntervalMs: number
  }
}

export type GatewaySnapshot = {
  presence: unknown[]
  health: unknown
  stateVersion: { presence: number; health: number }
  uptimeMs: number
  configPath?: string
  stateDir?: string
  sessionDefaults: {
    defaultAgentId: string
    mainKey: string
    mainSessionKey: string
    scope?: string
  }
  authMode: 'none' | 'token' | 'password' | 'trusted-proxy'
  updateAvailable?: {
    currentVersion: string
    latestVersion: string
    channel: string
  }
}

// ─── Sessions ──────────────────────────────────────────────────────────────

export type GatewaySessionRow = {
  key: string
  spawnedBy?: string
  spawnedWorkspaceDir?: string
  forkedFromParent?: boolean
  spawnDepth?: number
  subagentRole?: 'orchestrator' | 'leaf'
  subagentControlScope?: 'children' | 'none'
  kind: 'direct' | 'group' | 'global' | 'unknown'
  label?: string
  displayName?: string
  derivedTitle?: string
  lastMessagePreview?: string
  channel?: string
  subject?: string
  groupChannel?: string
  space?: string
  chatType?: string
  origin?: SessionOrigin
  updatedAt: number | null
  sessionId?: string
  systemSent?: boolean
  abortedLastRun?: boolean
  thinkingLevel?: string
  thinkingLevels?: { id: string; label: string }[]
  thinkingOptions?: string[]
  thinkingDefault?: string
  fastMode?: boolean
  verboseLevel?: string
  traceLevel?: string
  reasoningLevel?: string
  elevatedLevel?: string
  sendPolicy?: 'allow' | 'deny'
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  totalTokensFresh?: boolean
  estimatedCostUsd?: number
  status?: 'running' | 'done' | 'failed' | 'killed' | 'timeout'
  hasActiveRun?: boolean
  subagentRunState?: 'active' | 'interrupted' | 'historical'
  hasActiveSubagentRun?: boolean
  startedAt?: number
  endedAt?: number
  runtimeMs?: number
  parentSessionKey?: string
  childSessions?: string[]
  responseUsage?: 'on' | 'off' | 'tokens' | 'full'
  modelProvider?: string
  model?: string
  agentRuntime?: { id: string; fallback?: 'pi' | 'none'; source: 'env' | 'agent' | 'defaults' | 'implicit' }
  contextTokens?: number
  deliveryContext?: unknown
  lastChannel?: string
  lastTo?: string
  lastAccountId?: string
  lastThreadId?: string | number
  compactionCheckpointCount?: number
  latestCompactionCheckpoint?: { checkpointId: string; createdAt: number; reason: string }
  pluginExtensions?: unknown[]
}

export type SessionOrigin = {
  label?: string
  provider?: string
  surface?: string
  chatType?: string
  from?: string
  to?: string
  nativeChannelId?: string
  nativeDirectUserId?: string
  accountId?: string
  threadId?: string | number
}

export type SessionsListParams = {
  limit?: number
  activeMinutes?: number
  includeGlobal?: boolean
  includeUnknown?: boolean
  configuredAgentsOnly?: boolean
  includeDerivedTitles?: boolean
  includeLastMessage?: boolean
  label?: string
  spawnedBy?: string
  agentId?: string
  search?: string
}

export type SessionsListResult = {
  ts: number
  path: string
  count: number
  totalCount?: number
  limitApplied?: number
  hasMore?: boolean
  defaults: {
    modelProvider: string | null
    model: string | null
    contextTokens: number | null
    thinkingLevels?: { id: string; label: string }[]
    thinkingOptions?: string[]
    thinkingDefault?: string
  }
  sessions: GatewaySessionRow[]
}

export type SessionsCreateParams = {
  key?: string
  agentId?: string
  label?: string
  model?: string
  parentSessionKey?: string
  emitCommandHooks?: boolean
  task?: string
  message?: string
}

export type SessionsSendParams = {
  key: string
  message: string
  thinking?: string
  attachments?: unknown[]
  timeoutMs?: number
  idempotencyKey?: string
}

export type SessionsPatchParams = {
  key: string
  label?: string | null
  thinkingLevel?: string | null
  fastMode?: boolean | null
  verboseLevel?: string | null
  traceLevel?: string | null
  reasoningLevel?: string | null
  responseUsage?: 'off' | 'tokens' | 'full' | 'on' | null
  elevatedLevel?: string | null
  execHost?: string | null
  execSecurity?: string | null
  execAsk?: string | null
  execNode?: string | null
  model?: string | null
  spawnedBy?: string | null
  spawnedWorkspaceDir?: string | null
  spawnDepth?: number | null
  subagentRole?: 'orchestrator' | 'leaf' | null
  subagentControlScope?: 'children' | 'none' | null
  sendPolicy?: 'allow' | 'deny' | null
  groupActivation?: 'mention' | 'always' | null
}

export type SessionsPatchResult = {
  ok: true
  path: string
  key: string
  entry: unknown
  resolved?: {
    modelProvider?: string
    model?: string
    agentRuntime?: { id: string; fallback?: 'pi' | 'none'; source: 'env' | 'agent' | 'defaults' | 'implicit' }
  }
}

// ─── Chat ──────────────────────────────────────────────────────────────────

export type ChatSendParams = {
  sessionKey: string
  sessionId?: string
  message: string
  thinking?: string
  deliver?: boolean
  originatingChannel?: string
  originatingTo?: string
  originatingAccountId?: string
  originatingThreadId?: string
  attachments?: unknown[]
  timeoutMs?: number
  systemInputProvenance?: unknown
  systemProvenanceReceipt?: string
  idempotencyKey: string
}

export type ChatHistoryParams = {
  sessionKey: string
  limit?: number
  maxChars?: number
}

export type ChatHistoryResult = {
  messages?: ChatMessage[]
  sessionId?: string
  thinkingLevel?: string
}

export type ChatAbortParams = {
  sessionKey: string
  runId?: string
}

export type ChatEvent = {
  runId: string
  sessionKey: string
  spawnedBy?: string
  seq: number
  state: 'delta' | 'final' | 'aborted' | 'error'
  message?: unknown
  errorMessage?: string
  errorKind?: 'refusal' | 'timeout' | 'rate_limit' | 'context_length' | 'unknown'
  usage?: unknown
  stopReason?: string
}

export type ChatMessage = {
  role: 'user' | 'assistant' | 'tool' | 'system'
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>
  provider?: string
  model?: string
  usage?: {
    input?: number
    output?: number
    cacheRead?: number
    cacheWrite?: number
    cost?: { total?: number }
  }
  timestamp?: number
  __openclaw?: { beforeAgentRunBlocked?: { blockedBy: string; blockedAt: number } }
}

// ─── Models ────────────────────────────────────────────────────────────────

export type ModelCatalogEntry = {
  id: string
  name: string
  provider: string
  alias?: string
  contextWindow?: number
  reasoning?: boolean
}

export type ModelsListParams = {
  view?: 'default' | 'configured' | 'all'
}

export type ModelsListResult = {
  models: ModelCatalogEntry[]
}

// ─── Commands ──────────────────────────────────────────────────────────────

export type CommandCategory =
  | 'session'
  | 'options'
  | 'status'
  | 'management'
  | 'media'
  | 'tools'
  | 'docks'

export type CommandTier = 'essential' | 'standard' | 'power'

export type CommandEntry = {
  name: string
  nativeName?: string
  textAliases?: string[]
  description: string
  category?: CommandCategory
  source: 'native' | 'skill' | 'plugin'
  scope: 'text' | 'native' | 'both'
  acceptsArgs: boolean
  args?: Array<{
    name: string
    description: string
    type: 'string' | 'number' | 'boolean'
    required?: boolean
    choices?: Array<{ value: string; label: string }>
    dynamic?: boolean
  }>
}

export type CommandsListResult = {
  commands: CommandEntry[]
}

// ─── Thinking ──────────────────────────────────────────────────────────────

export type ThinkLevel =
  | 'off'
  | 'minimal'
  | 'low'
  | 'medium'
  | 'high'
  | 'xhigh'
  | 'adaptive'
  | 'max'

export const THINKING_LEVEL_RANKS: Record<ThinkLevel, number> = {
  off: 0,
  minimal: 10,
  low: 20,
  medium: 30,
  high: 40,
  adaptive: 30,
  xhigh: 60,
  max: 70,
}

export const BASE_THINKING_LEVELS: ThinkLevel[] = ['off', 'minimal', 'low', 'medium', 'high']

export type ThinkingCatalogEntry = {
  provider: string
  id: string
  reasoning?: boolean
  compat?: {
    supportedReasoningEfforts?: readonly string[] | null
  } | null
}

export type GatewayThinkingLevelOption = {
  id: string
  label: string
}

// ─── Session Events ────────────────────────────────────────────────────────

export type SessionsChangedEvent = {
  sessionKey: string
  reason?: string
  phase?: 'message'
  ts: number
  messageId?: string
  messageSeq?: number
} & Partial<GatewaySessionRow>

export type SessionMessageEvent = {
  sessionKey: string
  message: unknown
  messageId?: string
  messageSeq?: number
} & Partial<GatewaySessionRow>
