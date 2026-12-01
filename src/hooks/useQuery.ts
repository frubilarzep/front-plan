import { useCallback, useEffect, useState } from 'react'
import { parseApiError } from '../api/errors'

interface QueryState<T> {
  fetcher: () => Promise<T>
  version: number
  data: T | undefined
  error: string | null
}

/**
 * Carga datos con estados de loading/error.
 * `fetcher` debe ser estable (useCallback): cuando cambia, se vuelve a consultar.
 * Pasa `null` para no consultar todavía.
 * Mientras recarga conserva los datos anteriores para no hacer parpadear la vista.
 */
export function useQuery<T>(fetcher: (() => Promise<T>) | null) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<QueryState<T> | null>(null)

  useEffect(() => {
    if (!fetcher) return
    let ignore = false
    fetcher()
      .then((data) => {
        if (!ignore) setState({ fetcher, version, data, error: null })
      })
      .catch((err) => {
        if (!ignore) setState((prev) => ({ fetcher, version, data: prev?.data, error: parseApiError(err).message }))
      })
    return () => {
      ignore = true
    }
  }, [fetcher, version])

  const loading = fetcher !== null && (state?.fetcher !== fetcher || state.version !== version)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  /** Modifica los datos locales (p. ej. para actualizaciones optimistas). */
  const setData = useCallback((updater: (prev: T) => T) => {
    setState((s) => (s && s.data !== undefined ? { ...s, data: updater(s.data) } : s))
  }, [])

  return {
    data: state?.data,
    loading,
    error: loading ? null : (state?.error ?? null),
    reload,
    setData,
  }
}
