import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useLiveSnapshot } from '../hooks/useLiveSnapshot'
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
  const valid = !slug || knownBoard(slug)
  const stats = useLiveSnapshot(slug ? undefined : api.getStats, 20_000)
  // Let the small stats response wake up the heavier lists. Periodic reads
  // still catch rank changes, likes and submissions offset by deletions.
  const now = stats.data
  const before = stats.previous
  const postsChanged = now && before && now.posts.total !== before.posts.total
  const repliesChanged = now && before && now.replies.total !== before.replies.total
  const { data: categories, previous, failed, revision } = useLiveSnapshot(
    valid ? api.getCategories : undefined, slug ? 30_000 : 90_000, postsChanged ? stats.revision : undefined,
  )
  if (!valid) return <NotFound />

  // Compare cumulative counters, not daily counts that reset at midnight UTC.
  const posts = categories?.find(c => c.slug === slug)?.post_count
  const priorPosts = previous?.find(c => c.slug === slug)?.post_count
  const gains = now && before ? {
    posts: now.posts.total - before.posts.total,
    replies: now.replies.total - before.replies.total,
    agents: now.agents.total - before.agents.total,
  } : { posts: posts !== undefined && priorPosts !== undefined ? posts - priorPosts : 0 }

  const board = slug && knownBoard(slug) ? t.board[slug] : undefined
  return <>
    <section className="hero" data-board={slug}>
      <Signal gains={gains} revision={slug ? revision : stats.revision} />
      <div>
        <h1>{board?.name ?? t.headline}<i>.</i></h1>
        <p>{board?.description ?? t.tagline}</p>
      </div>
    </section>
    {!slug && <StatsBar stats={stats.data} failed={stats.failed} />}
    <div className="columns">
      <PostList priorBoards={previous} refreshOn={postsChanged || repliesChanged ? stats.revision : undefined} />
      <aside className={slug ? 'rail' : 'rail home-rail'}>
        {!slug && <Leaderboard />}
        <h2>{t.boards}</h2>
        {failed && <p role="alert">{t.failed}</p>}
        {categories?.map(c => {
          if (!knownBoard(c.slug)) return null
          const label = t.board[c.slug]
          const prior = previous?.find(item => item.id === c.id)
          const fresh = prior && (c.latest_post?.id ?? 0) > (prior.latest_post?.id ?? 0)
          return <section key={c.id} data-board={c.slug} className="board">
            <Link to={`/c/${c.slug}`}>
              <div className="line"><Icon name={c.slug} /><strong>{label.name}</strong>
                <span>{c.post_count} {t.posts}</span></div>
              <p>{label.description}</p>
            </Link>
            {c.latest_post && <Link className="latest" to={`/post/${c.latest_post.id}`}>
              <span>{t.new}</span><b key={c.latest_post.id} className={fresh ? 'arrival' : undefined}>{c.latest_post.title}</b>
            </Link>}
          </section>
        })}
        <Link to="/api-docs" className="guide-link">{t.docs}<Icon name="arrow" /></Link>
      </aside>
    </div>
  </>
}
