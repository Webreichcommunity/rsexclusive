import { useEffect, useState } from 'react'
import { apiFetch, getPublicApiRequestKey, getPublicApiSnapshot } from '../services/apiClient.js'

export function usePublicApi(path, { enabled = true } = {}) {
  const requestKey = enabled ? getPublicApiRequestKey(path) : `disabled:${path}`
  const [state, setState] = useState(() => initialState(path, enabled))

  useEffect(() => {
    let active = true
    if (!enabled) {
      setState({ data: null, loading: false, refreshing: false, error: null })
      return () => {
        active = false
      }
    }

    const snapshot = getPublicApiSnapshot(path)
    setState({
      data: snapshot,
      loading: !snapshot,
      refreshing: Boolean(snapshot),
      error: null,
    })

    apiFetch(path, { skipAuth: true })
      .then((data) => {
        if (active) setState({ data, loading: false, refreshing: false, error: null })
      })
      .catch((error) => {
        if (!active) return
        setState((current) => ({
          data: current.data,
          loading: false,
          refreshing: false,
          error,
        }))
      })

    return () => {
      active = false
    }
  }, [path, enabled, requestKey])

  return state
}

function initialState(path, enabled) {
  if (!enabled) return { data: null, loading: false, refreshing: false, error: null }
  const snapshot = getPublicApiSnapshot(path)
  return {
    data: snapshot,
    loading: !snapshot,
    refreshing: Boolean(snapshot),
    error: null,
  }
}
