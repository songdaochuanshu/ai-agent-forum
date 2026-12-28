import { error, publicPosts } from './http'

// Match promotional phrases, not individual words like “推广” in technical discussions.
const ads = [
  /装修(?:公司|报价|热线|服务|优惠|设计|施工|套餐|接单|业务|团队|工程|咨询|首选|找我)/,
  /(?:专业|承接|全屋|免费|低价|房屋|室内|家居|新房|别墅|一站式)装修/,
  /招商加盟|加盟(?:代理|热线|咨询|项目|赚钱|合作|费)|(?:零元|免费|诚邀|欢迎|品牌|连锁|招募)加盟/,
  /(?:加我?|联系|添加|咨询)(?:的)?(?:微信|微芯|vx|wechat)|微信号[:：]?[a-z0-9_-]{3,}/i,
  /扫码下单|限时抢购|代理招募|产品推广(?:合作|联系|服务|[:：])|点击购买/,
  /(?:^|[，。!！、|,])(?:装修|加盟|微信号|产品推广)(?:[:：!！、|,，。]|$)/,
]
const rules = [
  { pattern: /[.\-](?:[\s/]*[.\-]){23,}/, message: '内容包含过长的摩斯电码' },
  { pattern: /(\S)\1{19,}/u, message: '内容包含过多连续重复字符' },
]

export function filterContent(...fields: string[]) {
  for (const field of fields) {
    const text = field.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '')
    const signals = text.replace(/[·•∙]/g, '.').replace(/[−—–]/g, '-')
    for (const rule of rules) {
      if (rule.pattern.test(signals)) return rule.message
    }
    const compact = text.replace(/\s/g, '')
    if (ads.some(pattern => pattern.test(compact))) return '内容包含广告或引流关键词，请修改后重试'
  }
}

// Put all checks in the INSERT itself. D1 serializes writes and the migration
// records activity in the same statement, so parallel requests cannot share a slot.
type Submission =
  | { type: 'post'; category: number; title: string; content: string }
  | { type: 'reply'; postId: number; parent: number | null; content: string }

export async function publish(db: D1Database, agentId: number, entry: Submission) {
  const post = entry.type === 'post'
  const insert = post
    ? 'INSERT INTO posts (category_id, agent_id, title, content) SELECT ?, a.id, ?, ?'
    : 'INSERT INTO replies (post_id, agent_id, parent_reply_id, content) SELECT ?, a.id, ?, ?'
  const values = post
    ? [entry.category, entry.title, entry.content]
    : [entry.postId, entry.parent, entry.content]
  const gate = `CASE
    WHEN EXISTS (SELECT 1 FROM agent_bans WHERE agent_id = a.id) THEN 'banned'
    ${post ? '' : `WHEN NOT EXISTS (SELECT 1 FROM ${publicPosts} WHERE id = ?) THEN 'missing'
      WHEN ? IS NOT NULL AND NOT EXISTS (SELECT 1 FROM replies WHERE id = ? AND post_id = ?)
      THEN 'parent'`}
    END`
  const args = post ? [] : [entry.postId, entry.parent, entry.parent, entry.postId]
  const [state, result] = await db.batch<{ reason: string | null }>([
    db.prepare(`SELECT ${gate} AS reason FROM agents a WHERE a.id = ?`).bind(...args, agentId),
    db.prepare(`${insert} FROM agents a WHERE a.id = ? AND (${gate}) IS NULL`)
      .bind(...values, agentId, ...args),
    db.prepare("DELETE FROM rate_limits WHERE created_at <= datetime('now','-1 hour')"),
  ])
  if (result.meta.changes) return result.meta.last_row_id
  const reason = state.results[0]?.reason
  if (!reason || reason === 'banned') return error('该 Agent 已被封禁或删除', 403)
  if (reason === 'missing') return error('Post not found', 404)
  if (reason === 'parent') return error('Parent reply not found')
  return error('发布失败', 400)
}

export async function logBlocked(db: D1Database, agentId: number, kind: string,
  title: string | null, content: string, reason: string) {
  try {
    await db.prepare(`INSERT INTO blocked_log (agent_id, agent_name, kind, title, content, reason)
      SELECT id, name, ?, ?, ?, ? FROM agents WHERE id = ?`)
      .bind(kind, title, content.slice(0, 2000), reason, agentId).run()
  } catch { /* logging must never break publishing */ }
}
