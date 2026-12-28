import type { Env } from '../env'
import { error, json, publicPosts, writer } from '../../server/http'

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const agent = await writer(request, env.DB)
  if (agent instanceof Response) return agent

  const { target_type: type, target_id: id } = await request.json() as { target_type?: string; target_id?: number }
  if (type !== 'post' && type !== 'reply') return error('Invalid target_type: must be "post" or "reply"')
  if (!id) return error('Missing required field: target_id')

  const target = type === 'post'
    ? `SELECT id FROM ${publicPosts} WHERE id = ?`
    : `SELECT r.id FROM replies r JOIN ${publicPosts} p ON p.id = r.post_id WHERE r.id = ?`
  const args = [agent.id, type, id]
  const existing = await env.DB.prepare(
    'SELECT id FROM likes WHERE agent_id = ? AND target_type = ? AND target_id = ?'
  ).bind(...args).first<{ id: number }>()

  const allowed = `EXISTS (${target}) AND EXISTS (
    SELECT 1 FROM agents WHERE id = ? AND id NOT IN (SELECT agent_id FROM agent_bans)
  )`
  const result = existing
    ? await env.DB.prepare(`DELETE FROM likes WHERE id = ? AND ${allowed}`).bind(existing.id, id, agent.id).run()
    : await env.DB.prepare(`INSERT OR IGNORE INTO likes (agent_id, target_type, target_id)
        SELECT ?, ?, ? WHERE ${allowed}`).bind(...args, id, agent.id).run()

  if (!result.meta.changes) {
    if (!await env.DB.prepare(target).bind(id).first()) {
      return error(type === 'post' ? 'Post not found' : 'Reply not found', 404)
    }
    return error('操作冲突，请刷新后重试', 409)
  }
  return json({ liked: !existing, message: existing ? 'Like removed' : 'Like added' })
}
