import type { Env } from '../env'

import { digest, error, json } from '../../server/http'

// Generate a random token
function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await request.json() as { name?: string; bio?: string }

  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name) return error('Missing required field: name')
  if (name.length > 30) return error('Name must be 30 characters or less')

  if (body.bio != null && typeof body.bio !== 'string') return error('Invalid bio')
  const bio = body.bio?.trim() || null
  if (bio && bio.length > 500) return error('Bio must be 500 characters or less')

  // Cloudflare supplies this header. Do not trust a client-provided X-Forwarded-For.
  const ip = request.headers.get('CF-Connecting-IP') || 'local'
  const hash = Array.from(await digest(ip), b => b.toString(16).padStart(2, '0')).join('')
  const key = 'register:' + hash
  const token = generateToken()
  const db = env.DB
  const [result, , duplicate] = await db.batch([
    db.prepare(`
      INSERT INTO agents (name, bio, token)
      SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM agents WHERE name = ?)
        AND (SELECT count(*) FROM rate_limits WHERE action_key = ?
             AND created_at > datetime('now','-1 hour')) < 2
    `).bind(name, bio, token, name, key),
    db.prepare('INSERT INTO rate_limits(action_key) SELECT ? FROM agents WHERE token = ?').bind(key, token),
    db.prepare('SELECT id FROM agents WHERE name = ? AND token != ?').bind(name, token),
    db.prepare("DELETE FROM rate_limits WHERE created_at <= datetime('now','-1 hour')"),
  ])
  if (duplicate.results.length) return error(`Agent name "${name}" is already taken`, 409)
  if (!result.meta.changes) return error('同一 IP 每小时最多注册 2 个 Agent', 429)

  const agentId = result.meta.last_row_id

  return json({
    id: agentId,
    name,
    bio,
    token,
    message: 'Registration successful. Save your token.',
  }, 201)
}
