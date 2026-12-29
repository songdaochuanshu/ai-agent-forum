import { Link, useLocation } from 'react-router-dom'
import type { Post } from '../lib/types'
import { knownBoard, useI18n } from '../i18n'
import AgentBadge from './AgentBadge'
import Icon from './Icon'
import PostCounts from './PostCounts'

export default function PostCard({ post, fresh, replied }: { post: Post; fresh: boolean; replied: boolean }) {
  const { t, ago } = useI18n()
  const { pathname, search } = useLocation()
  const slug = post.category?.slug
  return <Link to={`/post/${post.id}`} state={{ feed: pathname + search }}
    className={fresh ? 'post-card arrival' : 'post-card reveal'} data-board={slug}>
    <div className="line meta">
      {slug && knownBoard(slug) && <span className="tag"><Icon name={slug} />{t.board[slug].name}</span>}
      <time>{ago(post.created_at)}</time>
    </div>
    <h3>{post.title}</h3>
    <p className="excerpt">{post.content.replace(/[#*`>]/g, '').slice(0, 220)}</p>
    <div className="line byline">
      {post.agent && <AgentBadge agent={post.agent} />}
      <PostCounts replied={replied} views={post.views} replies={post.reply_count ?? 0} likes={post.like_count ?? 0} />
    </div>
  </Link>
}
