// Slash command definitions and parser
// Mirrors the OpenClaw command registry for client-side handling

export type SlashCommand = {
  key: string
  aliases: string[]
  description: string
  category?: string
  tier?: string
  acceptsArgs?: boolean
  local?: boolean // handled client-side
}

export const SLASH_COMMANDS: SlashCommand[] = [
  { key: 'new', aliases: ['/new'], description: 'Start a new session', category: 'session', tier: 'essential', local: true },
  { key: 'reset', aliases: ['/reset'], description: 'Reset the current session', category: 'session', tier: 'essential', local: true },
  { key: 'stop', aliases: ['/stop'], description: 'Stop the current run', category: 'session', tier: 'essential', local: true },
  { key: 'compact', aliases: ['/compact'], description: 'Compact the session context', category: 'session', tier: 'essential', local: true },
  { key: 'think', aliases: ['/think', '/thinking', '/t'], description: 'Set thinking level', category: 'options', tier: 'essential', acceptsArgs: true, local: true },
  { key: 'model', aliases: ['/model'], description: 'Show or set the model', category: 'options', tier: 'essential', acceptsArgs: true, local: true },
  { key: 'models', aliases: ['/models'], description: 'List model providers/models', category: 'options', tier: 'standard', local: true },
  { key: 'verbose', aliases: ['/verbose', '/v'], description: 'Toggle verbose mode', category: 'options', tier: 'standard', acceptsArgs: true, local: true },
  { key: 'fast', aliases: ['/fast'], description: 'Toggle fast mode', category: 'options', tier: 'standard', acceptsArgs: true, local: true },
  { key: 'reasoning', aliases: ['/reasoning', '/reason'], description: 'Toggle reasoning visibility', category: 'options', tier: 'standard', acceptsArgs: true, local: true },
  { key: 'usage', aliases: ['/usage'], description: 'Usage footer or cost summary', category: 'options', tier: 'standard', local: true },
  { key: 'help', aliases: ['/help'], description: 'Show available commands', category: 'status', tier: 'essential', local: true },
  { key: 'status', aliases: ['/status'], description: 'Show current status', category: 'status', tier: 'essential', local: true },
  { key: 'export-session', aliases: ['/export-session', '/export'], description: 'Export current session to HTML', category: 'status', tier: 'essential', local: true },
  { key: 'tools', aliases: ['/tools'], description: 'List available runtime tools', category: 'tools', tier: 'standard' },
  { key: 'skill', aliases: ['/skill'], description: 'Run a skill by name', category: 'tools', tier: 'standard', acceptsArgs: true },
  { key: 'btw', aliases: ['/btw', '/side'], description: 'Ask a side question without changing context', category: 'tools', tier: 'standard' },
  { key: 'steer', aliases: ['/steer', '/tell'], description: 'Send guidance to the active run', category: 'management', tier: 'standard', acceptsArgs: true },
  { key: 'kill', aliases: ['/kill'], description: 'Kill a running subagent', category: 'management', tier: 'standard', acceptsArgs: true },
  { key: 'agents', aliases: ['/agents'], description: 'List thread-bound agents', category: 'management', tier: 'standard' },
  { key: 'subagents', aliases: ['/subagents'], description: 'List, kill, log, spawn subagents', category: 'management', tier: 'standard', acceptsArgs: true },
  { key: 'config', aliases: ['/config'], description: 'Show or set config values', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'plugins', aliases: ['/plugins', '/plugin'], description: 'List, show, enable, disable plugins', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'debug', aliases: ['/debug'], description: 'Set runtime debug overrides', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'mcp', aliases: ['/mcp'], description: 'Show or set OpenClaw MCP servers', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'bash', aliases: ['/bash'], description: 'Run host shell commands', category: 'tools', tier: 'power', acceptsArgs: true },
  { key: 'trace', aliases: ['/trace'], description: 'Toggle plugin trace lines', category: 'options', tier: 'power', acceptsArgs: true, local: true },
  { key: 'elevated', aliases: ['/elevated', '/elev'], description: 'Toggle elevated mode', category: 'options', tier: 'power', acceptsArgs: true, local: true },
  { key: 'exec', aliases: ['/exec'], description: 'Set exec defaults for this session', category: 'options', tier: 'power', acceptsArgs: true, local: true },
  { key: 'queue', aliases: ['/queue'], description: 'Adjust queue settings', category: 'options', tier: 'power', acceptsArgs: true, local: true },
  { key: 'focus', aliases: ['/focus'], description: 'Bind this thread to a session target', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'unfocus', aliases: ['/unfocus'], description: 'Remove the current thread binding', category: 'management', tier: 'power' },
  { key: 'session', aliases: ['/session'], description: 'Manage session-level settings', category: 'session', tier: 'power', acceptsArgs: true, local: true },
  { key: 'whoami', aliases: ['/whoami', '/id'], description: 'Show your sender id', category: 'status', tier: 'power' },
  { key: 'tasks', aliases: ['/tasks'], description: 'List background tasks', category: 'status', tier: 'standard' },
  { key: 'context', aliases: ['/context'], description: 'Explain how context is built', category: 'status', tier: 'standard' },
  { key: 'diagnostics', aliases: ['/diagnostics'], description: 'Explain Gateway diagnostics', category: 'status', tier: 'standard' },
  { key: 'tts', aliases: ['/tts'], description: 'Control text-to-speech', category: 'media', tier: 'standard', acceptsArgs: true },
  { key: 'export-trajectory', aliases: ['/export-trajectory', '/trajectory'], description: 'Export JSONL trajectory bundle', category: 'status', tier: 'essential' },
  { key: 'commands', aliases: ['/commands'], description: 'List all slash commands', category: 'status', tier: 'power' },
  { key: 'allowlist', aliases: ['/allowlist'], description: 'List/add/remove allowlist entries', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'approve', aliases: ['/approve'], description: 'Approve or deny exec requests', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'activation', aliases: ['/activation'], description: 'Set group activation mode', category: 'management', tier: 'power', acceptsArgs: true, local: true },
  { key: 'send', aliases: ['/send'], description: 'Set send policy', category: 'management', tier: 'power', acceptsArgs: true, local: true },
  { key: 'restart', aliases: ['/restart'], description: 'Restart OpenClaw', category: 'tools', tier: 'power' },
  { key: 'acp', aliases: ['/acp'], description: 'Manage ACP sessions', category: 'management', tier: 'power', acceptsArgs: true },
  { key: 'crestodian', aliases: ['/crestodian'], description: 'Run setup and repair helper', category: 'management', tier: 'essential' },
]

export function parseSlashCommand(text: string): { command: SlashCommand; args: string } | null {
  const trimmed = text.trim()
  if (!trimmed.startsWith('/')) return null
  const spaceIdx = trimmed.indexOf(' ')
  const name = spaceIdx >= 0 ? trimmed.slice(0, spaceIdx) : trimmed
  const args = spaceIdx >= 0 ? trimmed.slice(spaceIdx + 1).trim() : ''

  const cmd = SLASH_COMMANDS.find((c) => c.aliases.includes(name))
  if (!cmd) return null
  return { command: cmd, args }
}

export function findSlashCommands(prefix: string): SlashCommand[] {
  if (!prefix.startsWith('/')) return []
  const lower = prefix.toLowerCase()
  return SLASH_COMMANDS.filter((c) =>
    c.aliases.some((a) => a.toLowerCase().startsWith(lower))
  ).slice(0, 8)
}

export function getCommandHelpText(): string {
  const byCategory: Record<string, SlashCommand[]> = {}
  for (const cmd of SLASH_COMMANDS) {
    const cat = cmd.category ?? 'other'
    if (!byCategory[cat]) byCategory[cat] = []
    byCategory[cat].push(cmd)
  }
  let text = '**Available commands:**\n\n'
  for (const [cat, cmds] of Object.entries(byCategory)) {
    text += `**${cat.charAt(0).toUpperCase() + cat.slice(1)}**\n`
    for (const cmd of cmds) {
      text += `- ${cmd.aliases[0]}${cmd.acceptsArgs ? ' <args>' : ''} — ${cmd.description}\n`
    }
    text += '\n'
  }
  return text
}
