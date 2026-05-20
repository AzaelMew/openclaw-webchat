import { useMemo } from 'react'
import { useAppState } from '../context/AppContext'
import {
  BASE_THINKING_LEVELS,
  type ThinkLevel,
  type GatewayThinkingLevelOption,
} from '../gateway/types'

export function normalizeThinkLevel(value: string): ThinkLevel | null {
  const v = value.toLowerCase().trim()
  const map: Record<string, ThinkLevel> = {
    off: 'off',
    on: 'low',
    enable: 'low',
    enabled: 'low',
    min: 'minimal',
    minimal: 'minimal',
    think: 'minimal',
    low: 'low',
    thinkhard: 'low',
    'think-hard': 'low',
    think_hard: 'low',
    mid: 'medium',
    med: 'medium',
    medium: 'medium',
    thinkharder: 'medium',
    'think-harder': 'medium',
    harder: 'medium',
    high: 'high',
    ultra: 'high',
    ultrathink: 'high',
    thinkhardest: 'high',
    'think-hardest': 'high',
    highest: 'high',
    xhigh: 'xhigh',
    extrahigh: 'xhigh',
    adaptive: 'adaptive',
    auto: 'adaptive',
    max: 'max',
  }
  return map[v] ?? null
}

export function normalizeThinkingOptionValue(value: string): string {
  const normalized = normalizeThinkLevel(value)
  return normalized ?? value.trim().toLowerCase()
}

export function formatInheritedThinkingLabel(effectiveLevel: string | null | undefined): string {
  const normalized = effectiveLevel ? normalizeThinkingOptionValue(effectiveLevel) : 'off'
  if (!normalized || normalized === 'off') return 'Off'
  return `Inherited: ${normalized}`
}

export function formatThinkingOverrideLabel(value: string, label?: string | null): string {
  const normalized = normalizeThinkingOptionValue(value)
  if (!normalized || normalized === 'off') return 'Off'
  const displayLabel = label?.trim() || normalized
  return `Override: ${displayLabel}`
}

export function useThinking() {
  const { state } = useAppState()

  const activeRow = useMemo(() => {
    return state.sessionsResult?.sessions?.find((s) => s.key === state.activeSessionKey)
  }, [state.sessionsResult, state.activeSessionKey])

  const { provider, model } = useMemo(() => {
    return {
      provider: activeRow?.modelProvider ?? state.sessionsResult?.defaults?.modelProvider ?? null,
      model: activeRow?.model ?? state.sessionsResult?.defaults?.model ?? null,
    }
  }, [activeRow, state.sessionsResult])

  const levels = useMemo((): GatewayThinkingLevelOption[] => {
    if (activeRow?.thinkingLevels?.length) {
      return activeRow.thinkingLevels
    }
    const sessionModelMatchesDefaults =
      (!activeRow?.modelProvider || activeRow.modelProvider === state.sessionsResult?.defaults?.modelProvider) &&
      (!activeRow?.model || activeRow.model === state.sessionsResult?.defaults?.model)
    if (sessionModelMatchesDefaults && state.sessionsResult?.defaults?.thinkingLevels?.length) {
      return state.sessionsResult.defaults.thinkingLevels
    }
    const labels =
      (activeRow?.thinkingOptions?.length ? activeRow.thinkingOptions : null) ??
      (sessionModelMatchesDefaults && state.sessionsResult?.defaults?.thinkingOptions?.length
        ? state.sessionsResult.defaults.thinkingOptions
        : null) ??
      BASE_THINKING_LEVELS
    return labels.map((label) => ({
      id: normalizeThinkLevel(label) ?? label.toLowerCase(),
      label,
    }))
  }, [activeRow, state.sessionsResult])

  const defaultLevel = useMemo(() => {
    return (
      activeRow?.thinkingDefault ??
      state.sessionsResult?.defaults?.thinkingDefault ??
      (provider && model ? 'low' : 'off')
    )
  }, [activeRow, state.sessionsResult, provider, model])

  const currentOverride = useMemo(() => {
    const persisted = activeRow?.thinkingLevel
    if (typeof persisted === 'string' && persisted.trim()) {
      return normalizeThinkLevel(persisted) ?? persisted.trim()
    }
    return ''
  }, [activeRow])

  const options = useMemo(() => {
    const seen = new Set<string>()
    const result: Array<{ value: string; label: string }> = []
    for (const level of levels) {
      const normalized = normalizeThinkingOptionValue(level.id)
      if (seen.has(normalized)) continue
      seen.add(normalized)
      result.push({
        value: normalized,
        label: formatThinkingOverrideLabel(normalized, level.label),
      })
    }
    if (currentOverride && !seen.has(currentOverride)) {
      result.push({
        value: currentOverride,
        label: formatThinkingOverrideLabel(currentOverride),
      })
    }
    return result
  }, [levels, currentOverride])

  const defaultLabel = formatInheritedThinkingLabel(defaultLevel)
  const selectedLabel = currentOverride === '' ? defaultLabel : (options.find((o) => o.value === currentOverride)?.label ?? currentOverride)

  return {
    currentOverride,
    defaultLabel,
    selectedLabel,
    options,
    levels,
    defaultLevel,
  }
}
