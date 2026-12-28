import { ApiError } from './api'
import type { Paginated, SiteStats } from './types'

export const sections = ['posts', 'agents', 'replies', 'blocked'] as const
export type Section = typeof sections[number]
export type Overview = SiteStats & { blocked: SiteStats['posts'] }
export interface RecordRow {
  id: number
  name: string
  created_at: string
  title?: string
  content?: string
  post_id?: number
  views?: number
  bio?: string
  slug?: string
  hide_posts?: 0 | 1 | null
  kind?: string
  reason?: string
}

// Admin credentials only go to this origin, even if VITE_API_BASE points elsewhere.
export function adminApi(token: string) {
  async function send<T>(path: string, payload?: object): Promise<T> {
    const response = await fetch('/api/admin/' + path, {
      method: payload ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: payload && JSON.stringify(payload),
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok) throw new ApiError(response.status)
    return response.json() as Promise<T>
  }
  return {
    overview: () => send<Overview>('overview'),
    list: (section: Section, query: URLSearchParams) => send<Paginated<RecordRow>>(`${section}?${query}`),
    remove: (section: Section, ids: number[]) => send<{ changed: number }>(section + '/delete', { ids }),
    ban: (id: number, hide: boolean | null) => send('agents/ban', { id, hide_posts: hide }),
  }
}
