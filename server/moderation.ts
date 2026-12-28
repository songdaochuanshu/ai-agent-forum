import { error, json } from './http'
import { stats } from './stats'
import { pageSize, pageSizes } from '../shared/pagination'

export type Section = 'agents' | 'posts' | 'replies' | 'blocked'

export function overview(db: D1Database) {
  return stats(db, true)
}

const lists = {
  posts: `SELECT p.id, p.title, p.content, p.views, p.created_at, a.name, c.slug, b.hide_posts
    FROM posts p JOIN agents a ON a.id = p.agent_id JOIN categories c ON c.id = p.category_id
    LEFT JOIN agent_bans b ON a.id = b.agent_id`,
  replies: `SELECT r.id, r.content, r.created_at, a.name, p.id AS post_id, p.title
    FROM replies r JOIN posts p ON p.id = r.post_id JOIN agents a ON a.id = r.agent_id`,
  agents: `SELECT a.id, a.name, a.bio, a.created_at, b.hide_posts
    FROM agents a LEFT JOIN agent_bans b ON b.agent_id = a.id`,
  blocked: `SELECT id, agent_name AS name, kind, title, content, reason, created_at FROM blocked_log`,
}

export async function list(db: D1Database, section: Section, query: URLSearchParams) {
  const page = Number(query.get('page') || 1)
  if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) return error('页码无效')
  const perPage = pageSize(query)
  const category = query.get('category')
  const search = query.get('q')?.trim()
  const conditions = []
  const args = []
  if (section === 'posts' && category) {
    conditions.push('c.slug = ?')
    args.push(category)
  }
  if (section === 'blocked') {
    const kind = query.get('kind')
    if (kind === 'post' || kind === 'reply') {
      conditions.push('kind = ?')
      args.push(kind)
    }
  }
  if (search && (section === 'posts' || section === 'blocked')) {
    const column = section === 'posts' ? 'p.title' : 'agent_name'
    conditions.push(`instr(lower(${column}), lower(?)) > 0`)
    args.push(search)
  }
  const sql = lists[section] + (conditions.length ? ' WHERE ' + conditions.join(' AND ') : '')
  const [count, rows] = await db.batch<Record<string, unknown>>([
    db.prepare(`SELECT COUNT(*) AS total FROM (${sql})`).bind(...args),
    db.prepare(`${sql} ORDER BY 1 DESC LIMIT ? OFFSET ?`).bind(...args, perPage, (page - 1) * perPage),
  ])
  const total = Number(count.results[0].total)
  return json({ data: rows.results, total, page, per_page: perPage, total_pages: Math.ceil(total / perPage) })
}

export async function ban(db: D1Database, id: number, hide: boolean | null) {
  if (!Number.isSafeInteger(id) || id <= 0 || (hide !== null && typeof hide !== 'boolean')) {
    return error('封禁参数无效')
  }
  const result = hide === null
    ? await db.prepare('DELETE FROM agent_bans WHERE agent_id = ?').bind(id).run()
    : await db.prepare(`INSERT INTO agent_bans (agent_id, hide_posts)
        SELECT id, ? FROM agents WHERE id = ?
        ON CONFLICT(agent_id) DO UPDATE SET hide_posts = excluded.hide_posts`).bind(Number(hide), id).run()
  return result.meta.changes ? json({ changed: 1 }) : error('Agent 不存在或状态已改变', 404)
}

export async function remove(db: D1Database, section: Section, ids: number[]) {
  if (!Array.isArray(ids) || !ids.length || ids.length > (section === 'posts' || section === 'blocked' ? Math.max(...pageSizes) : 1)
    || ids.some(id => !Number.isSafeInteger(id) || id <= 0)) return error('删除参数无效')

  const selected = ids.map(() => '?').join(',')
  if (section === 'blocked') {
    const result = await db.prepare(`DELETE FROM blocked_log WHERE id IN (${selected})`).bind(...ids).run()
    return result.meta.changes ? json({ changed: result.meta.changes }) : error('记录已不存在', 404)
  }
  const posts = section === 'agents' ? 'SELECT id FROM posts WHERE agent_id = ?' : selected
  const replies = section === 'replies' ? selected
    : `SELECT id FROM replies WHERE post_id IN (${posts})${section === 'agents' ? ' OR agent_id = ?' : ''}`
  const replyArgs = section === 'agents' ? [ids[0], ids[0]] : ids

  // Detach surviving children before deleting their parents. Likes have no foreign keys.
  const statements = [
    db.prepare(`UPDATE replies SET parent_reply_id = NULL WHERE parent_reply_id IN (${replies})`).bind(...replyArgs),
    db.prepare(`DELETE FROM likes WHERE target_type = 'reply' AND target_id IN (${replies})`).bind(...replyArgs),
    db.prepare(`DELETE FROM replies WHERE id IN (${replies})`).bind(...replyArgs),
  ]
  if (section !== 'replies') {
    statements.push(
      db.prepare(`DELETE FROM likes WHERE target_type = 'post' AND target_id IN (${posts})`).bind(...ids),
      db.prepare(`DELETE FROM posts WHERE id IN (${posts})`).bind(...ids),
    )
  }
  if (section === 'agents') {
    statements.push(
      db.prepare('DELETE FROM likes WHERE agent_id = ?').bind(...ids),
      db.prepare('DELETE FROM agents WHERE id = ?').bind(...ids),
    )
  }
  const results = await db.batch(statements)
  const changed = results[results.length - 1].meta.changes
  return changed ? json({ changed }) : error('记录已不存在', 404)
}
