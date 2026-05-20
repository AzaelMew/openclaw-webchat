// OpenClaw Gateway WebSocket RPC Client
// Handles connection, authentication, request/response correlation, and events

import { getPublicKeyAsync, signAsync, utils } from '@noble/ed25519'
import type {
  GatewayFrame,
  GatewayEventFrame,
  GatewayHelloOk,
  GatewayError,
} from './types'

let requestIdCounter = 0
function generateUUID(): string {
  return `${Date.now().toString(36)}-${(++requestIdCounter).toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export type GatewayClientOptions = {
  url: string
  token?: string
  password?: string
  clientName?: string
  clientVersion?: string
  platform?: string
  mode?: string
  instanceId?: string
  onHello?: (hello: GatewayHelloOk) => void
  onEvent?: (evt: GatewayEventFrame) => void
  onClose?: (info: { code: number; reason: string; error?: GatewayError }) => void
  onConnectError?: (error: string) => void
}

export type PendingRequest = {
  resolve: (value: unknown) => void
  reject: (reason: unknown) => void
  timer?: ReturnType<typeof setTimeout>
}

// ─── Device Identity ────────────────────────────────────────────────────────

type DeviceIdentity = {
  deviceId: string
  publicKey: string
  privateKey: string
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '')
}

function base64UrlDecode(input: string): Uint8Array {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function fingerprintPublicKey(publicKey: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', publicKey.slice().buffer)
  return bytesToHex(new Uint8Array(hash))
}

async function generateIdentity(): Promise<DeviceIdentity> {
  const privateKey = utils.randomSecretKey()
  const publicKey = await getPublicKeyAsync(privateKey)
  const deviceId = await fingerprintPublicKey(publicKey)
  return {
    deviceId,
    publicKey: base64UrlEncode(publicKey),
    privateKey: base64UrlEncode(privateKey),
  }
}

async function signDevicePayload(privateKeyBase64Url: string, payload: string) {
  const key = base64UrlDecode(privateKeyBase64Url)
  const data = new TextEncoder().encode(payload)
  const sig = await signAsync(data, key)
  return base64UrlEncode(sig)
}

const IDENTITY_KEY = 'oc-device-identity-v1'

async function loadOrCreateDeviceIdentity(): Promise<DeviceIdentity> {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (
        parsed?.version === 1 &&
        typeof parsed.deviceId === 'string' &&
        typeof parsed.publicKey === 'string' &&
        typeof parsed.privateKey === 'string'
      ) {
        const derivedId = await fingerprintPublicKey(base64UrlDecode(parsed.publicKey))
        if (derivedId !== parsed.deviceId) {
          const updated = { ...parsed, deviceId: derivedId }
          localStorage.setItem(IDENTITY_KEY, JSON.stringify(updated))
          return {
            deviceId: derivedId,
            publicKey: parsed.publicKey,
            privateKey: parsed.privateKey,
          }
        }
        return {
          deviceId: parsed.deviceId,
          publicKey: parsed.publicKey,
          privateKey: parsed.privateKey,
        }
      }
    }
  } catch {
    // fall through to regenerate
  }

  const identity = await generateIdentity()
  localStorage.setItem(
    IDENTITY_KEY,
    JSON.stringify({
      version: 1,
      deviceId: identity.deviceId,
      publicKey: identity.publicKey,
      privateKey: identity.privateKey,
      createdAtMs: Date.now(),
    }),
  )
  return identity
}

function buildDeviceAuthPayload(params: {
  deviceId: string
  clientId: string
  clientMode: string
  role: string
  scopes: string[]
  signedAtMs: number
  token?: string | null
  nonce: string
}): string {
  const scopes = params.scopes.join(',')
  const token = params.token ?? ''
  return [
    'v2',
    params.deviceId,
    params.clientId,
    params.clientMode,
    params.role,
    scopes,
    String(params.signedAtMs),
    token,
    params.nonce,
  ].join('|')
}

// ─── Client ─────────────────────────────────────────────────────────────────

const SCOPES = [
  'operator.admin',
  'operator.read',
  'operator.write',
  'operator.approvals',
  'operator.pairing',
]

export class GatewayClient {
  private ws: WebSocket | null = null
  private url: string
  private opts: GatewayClientOptions
  private pending = new Map<string, PendingRequest>()
  private eventListeners: Array<(evt: GatewayEventFrame) => void> = []
  private challengeNonce = ''
  private _connected = false
  private _connecting = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private shouldReconnect = true
  private hello: GatewayHelloOk | null = null
  private identity: DeviceIdentity | null = null

  constructor(opts: GatewayClientOptions) {
    this.url = opts.url
    this.opts = opts
  }

  get connected() {
    return this._connected
  }

  get connecting() {
    return this._connecting
  }

  get helloData() {
    return this.hello
  }

  start() {
    this.shouldReconnect = true
    this.connect()
  }

  stop() {
    this.shouldReconnect = false
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.ws?.close(1000, 'client-stop')
    this.ws = null
    this._connected = false
    this._connecting = false
    for (const p of this.pending.values()) {
      p.reject(new Error('Client stopped'))
    }
    this.pending.clear()
  }

  private connect() {
    if (this.ws || this._connecting) return
    this._connecting = true

    loadOrCreateDeviceIdentity()
      .then((identity) => {
        this.identity = identity
            console.log('[GatewayClient] connecting to:', this.url)
        try {
          this.ws = new WebSocket(this.url)
        } catch (err) {
          console.error('[GatewayClient] WebSocket constructor failed:', err)
          this._connecting = false
          this.opts.onConnectError?.(`Failed to create WebSocket: ${String(err)}`)
          this.scheduleReconnect()
          return
        }

        console.log('[GatewayClient] identity loaded:', identity.deviceId)
        this.ws.onopen = () => {
          console.log('[GatewayClient] WebSocket opened, waiting 750ms then sending connect...')
          this._connecting = false
          setTimeout(() => this.sendConnect(), 750)
        }

        this.ws.onmessage = (msg) => {
          try {
            const frame = JSON.parse(msg.data) as GatewayFrame
            console.log('[GatewayClient] recv:', frame.type, (frame as { method?: string }).method ?? (frame as { event?: string }).event)
            this.handleFrame(frame)
          } catch {
            console.warn('[GatewayClient] could not parse message')
          }
        }

        this.ws.onclose = (ev) => {
          const reason = `${ev.code}: ${ev.reason}${ev.reason ? '' : '(no reason)'}`
          console.log('[GatewayClient] WebSocket closed:', reason)
          this._connected = false
          this._connecting = false
          this.ws = null
          this.opts.onClose?.({ code: ev.code, reason: ev.reason })
          if (ev.code !== 1000 && ev.code !== 1001) {
            this.opts.onConnectError?.(`Connection closed: ${reason}`)
          }
          if (this.shouldReconnect) {
            this.scheduleReconnect()
          }
        }

        this.ws.onerror = (err) => {
          console.error('[GatewayClient] WebSocket error:', err)
          this._connecting = false
        }
      })
      .catch(() => {
        this._connecting = false
        this.scheduleReconnect()
      })
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, 3000)
  }

  private async sendConnect() {
    if (!this.identity) return
    const id = this.identity
    const clientId = this.opts.clientName ?? 'openclaw-control-ui'
    const clientMode = this.opts.mode ?? 'webchat'
    const signedAtMs = Date.now()
    const nonce = this.challengeNonce

    const payload = buildDeviceAuthPayload({
      deviceId: id.deviceId,
      clientId,
      clientMode,
      role: 'operator',
      scopes: SCOPES,
      signedAtMs,
      token: this.opts.token ?? null,
      nonce,
    })
    const signature = await signDevicePayload(id.privateKey, payload)

    const params = {
      minProtocol: 4,
      maxProtocol: 4,
      client: {
        id: clientId,
        version: this.opts.clientVersion ?? 'webchat',
        platform: this.opts.platform ?? (typeof navigator !== 'undefined' ? navigator.platform : 'web'),
        mode: clientMode,
        instanceId: this.opts.instanceId,
      },
      role: 'operator',
      scopes: SCOPES,
      device: {
        id: id.deviceId,
        publicKey: id.publicKey,
        signature,
        signedAt: signedAtMs,
        nonce,
      },
      caps: ['tool-events'],
      auth: {
        token: this.opts.token || undefined,
        password: this.opts.password || undefined,
      },
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'webchat',
      locale: typeof navigator !== 'undefined' ? navigator.language : 'en',
    }
    const frameId = generateUUID()
    this.send({ type: 'req', id: frameId, method: 'connect', params })
  }

  private send(frame: GatewayFrame) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(frame))
    }
  }

  private handleFrame(frame: GatewayFrame) {
    if (frame.type === 'event') {
      if (frame.event === 'connect.challenge') {
        const payload = frame.payload as { nonce?: string } | undefined
        if (payload?.nonce) {
          this.challengeNonce = payload.nonce
        }
        return
      }
      if (frame.event === 'tick') return
      this.eventListeners.forEach((l) => l(frame))
      this.opts.onEvent?.(frame)
      return
    }

    if (frame.type === 'res') {
      const resFrame = frame as { id: string; ok: boolean; payload?: unknown; error?: GatewayError }
      const payload = resFrame.payload as { type?: string } | undefined
      if (resFrame.ok && payload?.type === 'hello-ok') {
        this._connected = true
        this.hello = resFrame.payload as GatewayHelloOk
        this.opts.onHello?.(this.hello)
      }

      const pending = this.pending.get(resFrame.id)
      if (!pending) return
      this.pending.delete(resFrame.id)
      if (pending.timer) clearTimeout(pending.timer)

      if (resFrame.ok) {
        pending.resolve(resFrame.payload)
      } else {
        const errMsg = resFrame.error?.message ?? JSON.stringify(resFrame.error)
        console.error('[GatewayClient] request failed:', errMsg)
        pending.reject(resFrame.error)
      }
      return
    }
  }

  request<T = unknown>(method: string, params?: unknown, timeoutMs = 30000): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket not connected'))
        return
      }
      const id = generateUUID()
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`Request timeout: ${method}`))
      }, timeoutMs)
      this.pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      })
      this.send({ type: 'req', id, method, params })
    })
  }

  addEventListener(listener: (evt: GatewayEventFrame) => void): () => void {
    this.eventListeners.push(listener)
    return () => {
      const idx = this.eventListeners.indexOf(listener)
      if (idx >= 0) this.eventListeners.splice(idx, 1)
    }
  }
}
