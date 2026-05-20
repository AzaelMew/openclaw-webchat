# OpenClaw WebChat

A standalone React webchat interface for [OpenClaw](https://github.com/openclaw/openclaw). Connects to the OpenClaw Gateway via WebSocket to provide a modern chat UI with session management, model selection, thinking toggle, and slash commands.

![OpenClaw WebChat](public/favicon.svg)

## Features

- **Session Management** — Create, rename, delete, and switch between chat sessions
- **Per-Session State** — Each session has its own conversation history, streaming state, and input
- **Model Selector** — Switch models on the fly via dropdown
- **Thinking Toggle** — Enable/disable reasoning mode per session
- **Slash Commands** — 50+ commands including `/new`, `/reset`, `/think`, `/model`, `/compact`, `/stop`, `/help`
- **Real-time Streaming** — See assistant responses as they generate
- **Stop Button** — Abort in-flight generation
- **Responsive Design** — Collapsible sidebar, clean message bubbles with Markdown rendering

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- `@noble/ed25519` for device identity

## Prerequisites

1. **OpenClaw Gateway** running locally (or remotely accessible)
2. **Node.js 22+**

## Gateway Configuration

The OpenClaw Gateway must be configured to allow this webchat client. Add the following to your `~/.openclaw/openclaw.json`:

```json
{
  "gateway": {
    "auth": {
      "mode": "token",
      "token": "your-secret-token"
    },
    "controlUi": {
      "allowInsecureAuth": true,
      "dangerouslyDisableDeviceAuth": true,
      "allowedOrigins": [
        "http://localhost:18789",
        "http://127.0.0.1:18789",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
      ]
    },
    "mode": "local",
    "port": 18789
  }
}
```

### Required Config Fields Explained

| Field | Purpose |
|---|---|
| `gateway.auth.mode` | Set to `"token"` for token-based auth |
| `gateway.auth.token` | The secret token the webchat will use to authenticate |
| `gateway.controlUi.allowInsecureAuth` | Allows auth over non-TLS connections (localhost only) |
| `gateway.controlUi.dangerouslyDisableDeviceAuth` | **Required** — bypasses device pairing for the Control UI client |
| `gateway.controlUi.allowedOrigins` | CORS origins allowed to connect. Must include the dev server URL |
| `gateway.port` | WebSocket port (default: 18789) |

> **Security Note:** `dangerouslyDisableDeviceAuth` and `allowInsecureAuth` are safe for local development only. Do not use these on publicly accessible gateways.

## Installation

```bash
git clone <repo-url>
cd openclaw-webchat
npm install
```

## Development

```bash
npm run dev
```

The dev server starts at `http://localhost:5173`. Open this URL in your browser.

The webchat will auto-connect to `ws://localhost:18789` (configurable via the Settings tab or localStorage).

## Building for Production

```bash
npm run build
```

Static files are output to `dist/`. Serve with any static file server:

```bash
npx serve dist
```

## Architecture

```
src/
  components/        # UI components
    ChatView.tsx     # Main chat area (messages + input)
    ChatInput.tsx    # Textarea with slash command autocomplete
    Sidebar.tsx      # Session list with search/rename/delete
    MessageBubble.tsx# Markdown-rendered message bubbles
    ModelSelector.tsx# Model dropdown
    ThinkingToggle.tsx# Thinking level toggle
    ConnectionBadge.tsx# Connection status indicator
    SlashCommandMenu.tsx# Autocomplete dropdown
  context/
    AppContext.tsx   # Global React state (per-session chat state)
  hooks/
    useGateway.ts    # WebSocket connection singleton
    useChat.ts       # Per-session chat logic (send, abort, history)
    useSessions.ts   # Session CRUD operations
    useModels.ts     # Model catalog
    useThinking.ts   # Thinking levels
  gateway/
    client.ts        # WebSocket RPC client with Ed25519 device auth
    types.ts         # Gateway protocol types
  commands/
    slashCommands.ts # Slash command registry
```

### Per-Session Chat State

Unlike the original Lit-based Control UI which keeps one global chat buffer, this webchat stores chat state per session:

```typescript
type SessionChatState = {
  messages: ChatMessage[]
  stream: string | null
  runId: string | null
  sending: boolean
  loading: boolean
  error: string | null
}
```

This allows switching between sessions without losing context or interrupting in-flight generations.

### WebSocket Protocol

The client speaks the OpenClaw Gateway WebSocket RPC protocol:

1. **Connect** — Opens WebSocket to `ws://host:port`
2. **Hello** — Sends `connect` RPC with device identity (Ed25519 keypair)
3. **Events** — Receives `chat`, `session.message`, `sessions.changed` events
4. **Requests** — Sends `chat.send`, `chat.history`, `chat.abort`, `sessions.*` RPCs

Device identity is persisted in `localStorage` under `oc-device-identity-v1`.

## Slash Commands

Type `/` in the chat input to see available commands. Key commands:

| Command | Description |
|---|---|
| `/new [label]` | Create a new session |
| `/reset` | Reset current session |
| `/stop` | Abort in-flight generation |
| `/think <level>` | Set thinking level (off/minimal/low/medium/high) |
| `/model <model>` | Set model for this session |
| `/compact` | Compact session history |
| `/help` | Show all commands |

## Troubleshooting

### "Not connected" error when sending

- Verify the gateway is running: `openclaw gateway status`
- Check `gateway.auth.token` matches what the webchat is using
- Ensure `allowedOrigins` includes `http://localhost:5173`
- Check browser console for WebSocket connection errors

### No streaming output

- Verify `dangerouslyDisableDeviceAuth: true` is set
- Check that the client ID is `openclaw-control-ui` (not `webchat-ui`)
- Look for `hello-ok` in browser console — if missing, auth failed

### Sessions don't appear

- Gateway must have `sessions.list` available (it becomes available after startup)
- Check browser console for `chat.history` errors

## License

MIT
