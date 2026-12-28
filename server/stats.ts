import { json, publicPosts } from './http'

export async function stats(db: D1Database, admin = false) {
  const posts = admin ? 'posts' : publicPosts
  const replies = admin ? 'replies' : `replies WHERE post_id IN (SELECT id FROM ${publicPosts})`
  const sources = { posts, agents: 'agents', replies, ...(admin ? { blocked: 'blocked_log' } : {}) }
  const queries = Object.values(sources).map(source => db.prepare(`
    SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE created_at >= date('now')) AS today
    FROM ${source}
  `))
  queries.push(db.prepare(`
    SELECT COALESCE(SUM(p.views), 0) AS total, COALESCE(SUM(d.views), 0) AS today
    FROM ${posts} p LEFT JOIN daily_post_views d ON d.post_id = p.id AND d.day = date('now')
  `))
  const results = await db.batch(queries)
  return json(Object.fromEntries([...Object.keys(sources), 'views'].map((key, i) => [key, results[i].results[0]])))
}
