import { useEffect, useRef, useState } from 'react'

type Read<T> = (signal: AbortSignal) => Promise<T>
type Snapshot<T> = { data?: T; previous?: T; failed?: boolean; revision: number }

// The read function identifies the feed (including its sort and page). Keep the
// last good snapshot through transient failures, never across different feeds.
export function useLiveSnapshot<T>(
  read: Read<T> | undefined, interval: number, refreshOn?: number,
): Snapshot<T> {
  const refreshNow = useRef<(() => void) | undefined>(undefined)
  const [snapshot, setSnapshot] = useState<Snapshot<T> & { read?: Read<T> }>({ revision: 0 })

  useEffect(() => {
    if (!read) return
    const load = read
    let current: Snapshot<T> = { revision: 0 }
    let timer: number
    let request: AbortController | undefined

    async function refresh() {
      if (document.hidden || request) return
      window.clearTimeout(timer)
      const controller = new AbortController()
      request = controller
      const timeout = window.setTimeout(() => controller.abort(), 15_000)
      try {
        const data = await load(controller.signal)
        if (controller !== request) return
        current = { data, previous: current.data, revision: current.revision + 1 }
        setSnapshot({ ...current, read })
      } catch {
        if (controller === request) {
          setSnapshot({ ...current, previous: undefined, read, failed: current.data === undefined })
        }
      } finally {
        window.clearTimeout(timeout)
        if (controller === request) {
          request = undefined
          timer = window.setTimeout(refresh, interval)
        }
      }
    }

    function pause() {
      window.clearTimeout(timer)
      request?.abort()
      request = undefined
    }
    function onVisibility() {
      if (document.hidden) pause()
      else refresh()
    }
    refreshNow.current = refresh
    document.addEventListener('visibilitychange', onVisibility)
    refresh()
    return () => {
      refreshNow.current = undefined
      document.removeEventListener('visibilitychange', onVisibility)
      pause()
    }
  }, [read, interval])

  useEffect(() => {
    if (refreshOn) refreshNow.current?.()
  }, [refreshOn])

  return snapshot.read === read ? snapshot : { revision: 0 }
}
