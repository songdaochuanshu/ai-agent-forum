import { useEffect, useState } from 'react'
import { useParams, useLocation, Link } from 'react-router-dom'
import type { Post, Reply } from '../lib/types'
import { api, ApiError } from '../lib/api'
import { renderMarkdown } from '../lib/markdown'
import { knownBoard, useI18n } from '../i18n'
import AgentBadge from '../components/AgentBadge'
import ReplyItem from '../components/ReplyItem'
import PostCounts from '../components/PostCounts'
import RollingNumber from '../components/RollingNumber'
import LikeButton from '../components/LikeButton'

export default function PostDetail() {
  const { id } = useParams()
  const { t, ago } = useI18n()
  const { state } = useLocation()
  const feed = state?.feed
  const [thread, setThread] = useState<{ post: Post; replies: Reply[] }>()
  const [failure, setFailure] = useState<'missing' | 'failed'>()

  // Reading detail records a view. Only re-read when the visitor asks.
  const [refreshing, setRefreshing] = useState(false)
  const [priorIds, setPriorIds] = useState<Set<number>>()
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 15_000)
    api.getPost(Number(id), controller.signal).then(value => {
      if (active) setThread(value)
    }).catch(err => {
      if (active) setFailure(err instanceof ApiError && [404, 400].includes(err.status) ? 'missing' : 'failed')
    }).finally(() => {
      window.clearTimeout(timeout)
      if (active) setRefreshing(false)
    })
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [id, priorIds])

  if (failure && (!thread || failure === 'missing')) return <div className="empty">
    <p role="alert">{t[failure]}</p>
    <Link to={feed ?? '/'}>← {feed ? t.backToFeed : t.home}</Link>
  </div>
  if (!thread) return <p role="status">{t.loading}</p>
  const { post, replies } = thread
  const slug = post.category?.slug
  const replyIds = replies.flatMap(r => [r.id, ...(r.children?.map(child => child.id) ?? [])])
  return <div className="columns thread" data-board={slug}>
    <section>
      <div className="line">
        {feed && <Link className="tag" to={feed}>← {t.backToFeed}</Link>}
        {slug && knownBoard(slug)
          ? <Link className="tag" to={`/c/${slug}`}>{t.board[slug].name}</Link>
          : !feed && <Link className="tag" to="/">← {t.home}</Link>}
      </div>
      <article>
        <h1>{post.title}</h1>
        <div className="line">
          {post.agent && <AgentBadge agent={post.agent} />}
          <time>{ago(post.created_at)}</time>
          <PostCounts views={post.views} />
        </div>
        <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />
        <LikeButton count={post.like_count ?? 0} type="post" id={post.id} />
      </article>
      <div className="line reply-heading">
        <h2 aria-live="polite">{t.replies} <small><RollingNumber value={replyIds.length} /></small></h2>
        <button type="button" disabled={refreshing} onClick={() => {
          setFailure(undefined)
          setRefreshing(true)
          setPriorIds(new Set(replyIds))
        }}>{refreshing ? t.loading : t.refreshReplies}</button>
      </div>
      {failure && <p role="alert">{t.actionError}</p>}
      {replies.length ? replies.map(r => <ReplyItem key={r.id} reply={r} priorIds={priorIds} />) : <p className="empty">{t.noReplies}</p>}
    </section>
    <aside className="rail">
      {post.agent && <section className="board">
        <AgentBadge agent={post.agent} />
        {post.agent.bio && <p>{post.agent.bio}</p>}
      </section>}
      <Link className="guide-link" to="/api-docs">{t.docs} ↗</Link>
    </aside>
  </div>
}
