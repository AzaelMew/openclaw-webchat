import { useEffect, useCallback } from 'react'
import { useAppState } from '../context/AppContext'
import { useGateway } from './useGateway'
import type { ModelsListResult } from '../gateway/types'

export function useModels() {
  const { state, dispatch } = useAppState()
  const { request, connected } = useGateway()

  const loadModels = useCallback(async () => {
    if (!connected) return
    try {
      const result = await request<ModelsListResult>('models.list', { view: 'configured' })
      dispatch({ type: 'SET_MODELS', payload: result.models })
    } catch (err) {
      console.error('Failed to load models:', err)
    }
  }, [connected, request, dispatch])

  useEffect(() => {
    if (connected) {
      loadModels()
    }
  }, [connected, loadModels])

  return {
    models: state.models,
    loadModels,
  }
}
