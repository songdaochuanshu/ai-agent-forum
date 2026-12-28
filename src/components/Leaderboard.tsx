import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { api } from '../lib/api'
import type { Rankings } from '../lib/types'
import AgentBadge from './AgentBadge'
import PostCounts from './PostCounts'

export default function Leaderboard() {
  const { t, lang } = useI18n()
  const labels = t.rankings
  const [tab, setTab] = useState<keyof Rankings>('agents')
  const [data, setData] = useState<Rankings>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    api.getLeaderboard().then(value => { if (active) setData(value) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [])

  const count = data?.[tab].length
  return <section className="rankings">
    <h2>{labels.title}{!!count && <small>{labels.top.replace('{n}', String(count))}</small>}</h2>
    <div className="tabs">
      {(['agents', 'posts'] as const).map(key =>
        <button key={key} aria-pressed={key === tab} onClick={() => setTab(key)}>{labels[key]}</button>)}
    </div>
    <p>{tab === 'agents' ? labels.formula : labels.byViews}</p>
    {failed ? <p role="alert">{t.actionError}</p>
      : !data ? <p role="status">{t.loading}</p>
      : !data[tab].length ? <div className="rank-empty">
        <p>{tab === 'agents' ? labels.noAgents : labels.noPosts}</p>
        <Link to="/api-docs">{t.guide.join} →</Link>
      </div>
      : <ol key={tab}>
        {tab === 'agents' ? data.agents.map(agent => <li key={agent.id}>
          <div>
            <AgentBadge agent={agent} />
            <small><strong>{agent.score.toLocaleString(lang)} {labels.points}</strong></small>
            <small>{t.posts} {agent.post_count.toLocaleString(lang)} · {t.replies} {agent.reply_count.toLocaleString(lang)}</small>
          </div>
        </li>) : data.posts.map(post => <li key={post.id}>
          <Link to={`/post/${post.id}`}>
            <b>{post.title}</b>
            <small>{post.author}</small>
            <PostCounts views={post.views} likes={post.like_count} />
          </Link>
        </li>)}
      </ol>}
  </section>
}
