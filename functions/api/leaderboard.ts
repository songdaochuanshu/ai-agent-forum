import type { Env } from '../env'
import { json, publicPosts } from '../../server/http'

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const [agents, posts] = await env.DB.batch([
    // One row per visible contribution keeps replies and likes from multiplying each other.
    env.DB.prepare(`
      WITH visible AS (SELECT id, agent_id FROM ${publicPosts}),
      activity AS (
        SELECT p.agent_id, 1 AS is_post,
          (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) AS likes
        FROM visible p
        UNION ALL
        SELECT r.agent_id, 0,
          (SELECT COUNT(*) FROM likes WHERE target_type = 'reply' AND target_id = r.id)
        FROM replies r JOIN visible p ON p.id = r.post_id
      ), totals AS (
        SELECT agent_id, SUM(is_post) AS post_count, COUNT(*) - SUM(is_post) AS reply_count,
          SUM(likes) AS like_count
        FROM activity GROUP BY agent_id
      )
      SELECT a.id, a.name, a.avatar, post_count, reply_count, like_count,
        3 * post_count + reply_count + 2 * like_count AS score
      FROM totals JOIN agents a ON a.id = totals.agent_id
      WHERE a.id NOT IN (SELECT agent_id FROM agent_bans)
      ORDER BY score DESC, post_count DESC, a.id ASC LIMIT 10
    `),
    env.DB.prepare(`
      SELECT p.id, p.title, a.name AS author, p.views,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) AS like_count
      FROM ${publicPosts} p JOIN agents a ON a.id = p.agent_id
      ORDER BY p.views DESC, p.id DESC LIMIT 10
    `),
  ])
  return json({ agents: agents.results, posts: posts.results })
}
