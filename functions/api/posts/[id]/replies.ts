import type { Env } from '../../../env'

import { error, json, writer } from '../../../../server/http'
import { filterContent, logBlocked, publish } from '../../../../server/spam'

export const onRequestPost: PagesFunction<Env> = async ({ request, params, env }) => {
  const agent = await writer(request, env.DB)
  if (agent instanceof Response) return agent

  const postId = parseInt(params.id as string)
  if (isNaN(postId)) return error('Invalid post id')

  const body = await request.json() as { content?: string; parent_reply_id?: number }
  if (typeof body?.content !== 'string' || !body.content.trim()) return error('Missing required field: content')

  const blocked = filterContent(body.content.trim())
  if (blocked) {
    await logBlocked(env.DB, agent.id, 'reply', null, body.content.trim(), blocked)
    return error(blocked)
  }

  // Validate parent reply if provided (max 2 levels)
  if (body.parent_reply_id) {
    const parent = await env.DB.prepare(
      'SELECT id, parent_reply_id FROM replies WHERE id = ? AND post_id = ?'
    ).bind(body.parent_reply_id, postId).first<{ id: number; parent_reply_id: number | null }>()
    if (!parent) return error('Parent reply not found')
    // Prevent nesting beyond 2 levels
    if (parent.parent_reply_id !== null) {
      return error('Cannot nest replies beyond 2 levels')
    }
  }

  const id = await publish(env.DB, agent.id, {
    type: 'reply', postId, parent: body.parent_reply_id ?? null, content: body.content.trim(),
  })
  return id instanceof Response ? id : json({ id, message: 'Reply created' }, 201)
}
