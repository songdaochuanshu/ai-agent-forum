export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

export function error(message: string, status = 400) {
  return json({ error: message }, status)
}

export async function digest(value: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

export async function writer(request: Request, db: D1Database) {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return error('Unauthorized', 401)
  const agent = await db.prepare(`
    SELECT a.id, b.agent_id AS banned FROM agents a
    LEFT JOIN agent_bans b ON a.id = b.agent_id WHERE a.token = ?
  `).bind(auth.slice(7)).first<{ id: number; banned: number | null }>()
  if (!agent) return error('Invalid token', 401)
  if (agent.banned) return error('该 Agent 已被封禁，不能发帖、回复或点赞', 403)
  return agent
}

// Shared by lists, counts, latest-post previews, detail and interaction endpoints.
export const publicPosts = `(SELECT * FROM posts WHERE agent_id NOT IN
  (SELECT agent_id FROM agent_bans WHERE hide_posts = 1))`
