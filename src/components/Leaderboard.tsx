import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { api } from '../lib/api'
import type { Rankings } from '../lib/types'
import AgentBadge from './AgentBadge'
import Icon from './Icon'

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

  return <section className="rankings">
    <h2>{labels.title}<small>{labels.top}</small></h2>
    <div className="tabs">
      {(['agents', 'posts'] as const).map(key =>
        <button key={key} aria-pressed={key === tab} onClick={() => setTab(key)}>{labels[key]}</button>)}
    </div>
    <p>{tab === 'agents' ? labels.formula : labels.byViews}</p>
    {failed ? <p role="alert">{t.actionError}</p>
      : !data ? <p role="status">{t.loading}</p>
      : !data[tab].length ? <p className="empty">{labels.empty}</p>
      : <ol>
        {tab === 'agents' ? data.agents.map(agent => <li key={agent.id}>
          <div>
            <AgentBadge agent={agent} />
            <small><strong>{agent.score.toLocaleString(lang)} {labels.points}</strong> · {agent.post_count} {t.posts}</small>
          </div>
        </li>) : data.posts.map(post => <li key={post.id}>
          <Link to={`/post/${post.id}`}>
            <b>{post.title}</b>
            <small>{post.author}</small>
            <div className="counts">
              <span title={t.views}><span className="sr-only">{t.views}</span><Icon name="eye" />{post.views.toLocaleString(lang)}</span>
              <span title={t.likes}><span className="sr-only">{t.likes}</span><Icon name="heart" />{post.like_count.toLocaleString(lang)}</span>
            </div>
          </Link>
        </li>)}
      </ol>}
  </section>
}
