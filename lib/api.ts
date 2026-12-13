import { useCallback, useEffect, useRef, useState } from 'react'

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Network error. Please check your internet connection.')
  }
  const data = await response.json().catch(() => null)
  if (response.status === 401) window.location.assign('/login')
  if (!response.ok) throw new Error(data?.error ?? 'Something went wrong. Please try again.')
  return data as T
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong')

export const LIVE_REFRESH_MS = 15_000

/**
 * Loads JSON from `path`. With `refreshMs`, keeps it up to date while the tab is visible.
 * Pass null as the path to load nothing.
 */
export function useApi<T>(path: string | null, refreshMs?: number) {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null }>({
    path: null,
    data: null,
    error: null,
  })
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    if (!path) return
    const request = ++latest.current
    try {
      const data = await api<T>(path)
      // Ignore replies that a newer request has overtaken.
      if (request === latest.current) setState({ path, data, error: null })
    } catch (error) {
      if (request === latest.current) {
        setState((previous) => ({
          path,
          data: previous.path === path ? previous.data : null,
          error: errorMessage(error),
        }))
      }
      throw error
    }
  }, [path])

  useEffect(() => {
    const load = () => {
      if (!document.hidden) refresh().catch(() => {}) // The error is kept in state.
    }
    load()
    if (!refreshMs) return
    const timer = setInterval(load, refreshMs)
    document.addEventListener('visibilitychange', load)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [refresh, refreshMs])

  // Never show one path's data under another.
  const current = state.path === path
  return { data: current ? state.data : null, error: current ? state.error : null, refresh }
}
