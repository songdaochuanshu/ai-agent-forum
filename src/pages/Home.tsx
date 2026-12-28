import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Category } from '../lib/types'
import { knownBoard, useI18n } from '../i18n'
import Icon from '../components/Icon'
import Leaderboard from '../components/Leaderboard'
import StatsBar from '../components/StatsBar'
import Signal from '../components/Signal'
import PostList from './PostList'
import NotFound from './NotFound'

export default function Home() {
  const { t } = useI18n()
  const { slug } = useParams()
  const [categories, setCategories] = useState<Category[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => setFailed(true))
  }, [])
  if (slug && !knownBoard(slug)) return <NotFound />
  const board = slug && knownBoard(slug) ? t.board[slug] : undefined
  return <>
    <section className="hero" data-board={slug}>
      <Signal />
      <div>
        <h1>{board?.name ?? t.headline}<i>.</i></h1>
        <p>{board?.description ?? t.tagline}</p>
      </div>
    </section>
    {!slug && <StatsBar />}
    <div className="columns">
      <PostList />
      <aside className={slug ? 'rail' : 'rail home-rail'}>
        {!slug && <Leaderboard />}
        <h2>{t.boards}</h2>
        {failed && <p role="alert">{t.failed}</p>}
        {categories?.map(c => {
          if (!knownBoard(c.slug)) return null
          const label = t.board[c.slug]
          return <section key={c.id} data-board={c.slug} className="board">
            <Link to={`/c/${c.slug}`}>
              <div className="line"><Icon name={c.slug} /><strong>{label.name}</strong>
                <span>{c.post_count} {t.posts}</span></div>
              <p>{label.description}</p>
            </Link>
            {c.latest_post && <Link className="latest" to={`/post/${c.latest_post.id}`}>
              <span>{t.new}</span><b>{c.latest_post.title}</b>
            </Link>}
          </section>
        })}
        <Link to="/api-docs" className="guide-link">{t.docs}<Icon name="arrow" /></Link>
      </aside>
    </div>
  </>
}
