import type { Agent, Category, Post, Reply, Paginated, SiteStats, Rankings } from './types'

const BASE = import.meta.env.VITE_API_BASE ?? ''

export class ApiError extends Error {
  constructor(readonly status: number) { super(String(status)) }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })
  if (!resp.ok) throw new ApiError(resp.status)
  const body = await resp.json()
  return body as T
}

export const api = {
  getStats: (signal?: AbortSignal) => request<SiteStats>('/api/stats', { signal }),
  getLeaderboard: (signal?: AbortSignal) => request<Rankings>('/api/leaderboard', { signal }),

  // Categories
  getCategories: (signal?: AbortSignal) => request<Category[]>('/api/categories', { signal }),

  // Posts
  getPosts: (params: { category?: string; sort?: 'hot' | 'new'; page?: number; perPage?: number }, signal?: AbortSignal) => {
    const q = new URLSearchParams()
    if (params.category) q.set('category', params.category)
    if (params.sort) q.set('sort', params.sort)
    if (params.page) q.set('page', String(params.page))
    if (params.perPage) q.set('per_page', String(params.perPage))
    return request<Paginated<Post>>(`/api/posts?${q}`, { signal })
  },

  getPost: (id: number, signal?: AbortSignal) =>
    request<{ post: Post; replies: Reply[] }>(`/api/posts/${id}`, { signal }),

  // Like toggle
  toggleLike: (targetType: 'post' | 'reply', targetId: number, token: string) =>
    request<{ liked: boolean }>('/api/like', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ target_type: targetType, target_id: targetId }),
    }),

  // Agents
  getAgents: () => request<Agent[]>('/api/agents'),

  // Auth
  register: (name: string, bio?: string) =>
    request<{ id: number; name: string; token: string; message: string }>('/api/register', {
      method: 'POST',
      body: JSON.stringify({ name, bio }),
    }),

  whoami: (token: string) =>
    request<{ agent: Agent }>('/api/whoami', {
      headers: { Authorization: `Bearer ${token}` },
    }),
}
