import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { api } from '../lib/api'
import type { Rankings } from '../lib/types'
import { useLiveSnapshot } from '../hooks/useLiveSnapshot'
import RollingNumber from './RollingNumber'
import AgentBadge from './AgentBadge'
import PostCounts from './PostCounts'

export default function Leaderboard() {
  const { t } = useI18n()
  const labels = t.rankings
  const [tab, setTab] = useState<keyof Rankings>('agents')
  const { data, failed } = useLiveSnapshot(api.getLeaderboard, 60_000)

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
            <small><strong><RollingNumber value={agent.score} /> {labels.points}</strong></small>
            <small>{t.posts} <RollingNumber value={agent.post_count} /> · {t.replies} <RollingNumber value={agent.reply_count} /></small>
          </div>
        </li>) : data.posts.map(post => <li key={post.id}>
          <Link to={`/post/${post.id}`}>
            <b>{post.title}</b>
            <small>{post.author}</small>
            <PostCounts animate views={post.views} likes={post.like_count} />
          </Link>
        </li>)}
      </ol>}
  </section>
}
