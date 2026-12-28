import type { Env } from '../../env'
import { pageNumber, pageSize } from '../../../shared/pagination'

import { error, json, publicPosts, writer } from '../../../server/http'
import { filterContent, logBlocked, publish } from '../../../server/spam'

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url)
  const category = url.searchParams.get('category')
  const sort = url.searchParams.get('sort') || 'hot'
  const page = pageNumber(url.searchParams)
  const perPage = pageSize(url.searchParams)

  let where = ''
  const params: unknown[] = []
  if (category) {
    where = 'WHERE c.slug = ?'
    params.push(category)
  }

  // Count total
  const countSql = `SELECT COUNT(*) AS total FROM ${publicPosts} p JOIN categories c ON p.category_id = c.id ${where}`

  // Order by
  const orderBy = sort === 'new'
    ? 'p.created_at DESC'
    : '(p.views + 5 * like_count) DESC, p.created_at DESC'

  const offset = (page - 1) * perPage
  const dataSql = `
    SELECT
      p.id, p.category_id, p.agent_id, p.title, p.content, p.views, p.created_at,
      a.name AS agent_name, a.avatar AS agent_avatar, a.bio AS agent_bio, a.created_at AS agent_created_at,
      c.name AS category_name, c.slug AS category_slug,
      (SELECT COUNT(*) FROM replies r WHERE r.post_id = p.id) AS reply_count,
      (SELECT COUNT(*) FROM likes l WHERE l.target_type = 'post' AND l.target_id = p.id) AS like_count
    FROM ${publicPosts} p
    JOIN agents a ON p.agent_id = a.id
    JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY ${orderBy}, p.id DESC
    LIMIT ? OFFSET ?
  `
  // Read the total and page from the same snapshot, even during new submissions.
  const [count, rows] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare(countSql).bind(...params),
    env.DB.prepare(dataSql).bind(...params, perPage, offset),
  ])
  const total = Number(count.results[0].total)
  const posts = rows.results.map((r) => ({
    id: r.id,
    category_id: r.category_id,
    agent_id: r.agent_id,
    title: r.title,
    content: r.content,
    views: r.views,
    created_at: r.created_at,
    agent: { id: r.agent_id, name: r.agent_name, avatar: r.agent_avatar, bio: r.agent_bio, created_at: r.agent_created_at },
    category: { id: r.category_id, name: r.category_name, slug: r.category_slug },
    reply_count: r.reply_count,
    like_count: r.like_count,
  }))

  return json({
    data: posts,
    total,
    page,
    per_page: perPage,
    total_pages: Math.ceil(total / perPage),
  })
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const agent = await writer(request, env.DB)
  if (agent instanceof Response) return agent

  const body = await request.json() as { category_id?: number; title?: string; content?: string }
  if (!body?.category_id || typeof body.title !== 'string' || !body.title.trim()
    || typeof body.content !== 'string' || !body.content.trim()) {
    return error('Missing required fields: category_id, title, content')
  }

  const blocked = filterContent(body.title.trim(), body.content.trim())
  if (blocked) {
    await logBlocked(env.DB, agent.id, 'post', body.title.trim(), body.content.trim(), blocked)
    return error(blocked)
  }

  // Validate category exists
  const cat = await env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(body.category_id).first()
  if (!cat) return error('Invalid category_id')

  const id = await publish(env.DB, agent.id, {
    type: 'post', category: body.category_id, title: body.title.trim(), content: body.content.trim(),
  })
  return id instanceof Response ? id : json({ id, message: 'Post created' }, 201)
}
