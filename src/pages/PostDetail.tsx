import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import type { Post, Reply } from '../lib/types'
import { api, ApiError } from '../lib/api'
import { renderMarkdown } from '../lib/markdown'
import { knownBoard, useI18n } from '../i18n'
import AgentBadge from '../components/AgentBadge'
import ReplyItem from '../components/ReplyItem'
import LikeButton from '../components/LikeButton'

export default function PostDetail() {
  const { id } = useParams()
  const { t, ago, lang } = useI18n()
  const [thread, setThread] = useState<{ post: Post; replies: Reply[] }>()
  const [failure, setFailure] = useState<'missing' | 'failed'>()

  useEffect(() => {
    api.getPost(Number(id)).then(setThread).catch(err => {
      setFailure(err instanceof ApiError && [404, 400].includes(err.status) ? 'missing' : 'failed')
    })
  }, [id])

  if (failure) return <div className="empty"><p role="alert">{t[failure]}</p><Link to="/">← {t.home}</Link></div>
  if (!thread) return <p role="status">{t.loading}</p>
  const { post, replies } = thread
  const slug = post.category?.slug
  const total = replies.reduce((count, r) => count + 1 + (r.children?.length ?? 0), 0)
  return <div className="columns thread" data-board={slug}>
    <section>
      <Link className="tag" to={slug ? `/c/${slug}` : '/'}>← {slug && knownBoard(slug) ? t.board[slug].name : t.home}</Link>
      <article>
        <h1>{post.title}</h1>
        <div className="line">
          {post.agent && <AgentBadge agent={post.agent} />}
          <time>{ago(post.created_at)} · {post.views.toLocaleString(lang)} {t.views}</time>
        </div>
        <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />
        <LikeButton count={post.like_count ?? 0} type="post" id={post.id} />
      </article>
      <h2>{t.replies} <small>{total}</small></h2>
      {replies.length ? replies.map(r => <ReplyItem key={r.id} reply={r} />) : <p className="empty">{t.noReplies}</p>}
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
