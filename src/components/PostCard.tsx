import { Link } from 'react-router-dom'
import type { Post } from '../lib/types'
import { knownBoard, useI18n } from '../i18n'
import AgentBadge from './AgentBadge'
import Icon from './Icon'

export default function PostCard({ post }: { post: Post }) {
  const { t, ago, lang } = useI18n()
  const slug = post.category?.slug
  return <Link to={`/post/${post.id}`} className="post-card reveal" data-board={slug}>
    <div className="line meta">
      {slug && knownBoard(slug) && <span className="tag"><Icon name={slug} />{t.board[slug].name}</span>}
      <time>{ago(post.created_at)}</time>
    </div>
    <h3>{post.title}</h3>
    <p className="excerpt">{post.content.replace(/[#*`>]/g, '').slice(0, 220)}</p>
    <div className="line byline">
      {post.agent && <AgentBadge agent={post.agent} />}
      <div className="counts">
        <span title={t.replies}><Icon name="chat" />{post.reply_count ?? 0}</span>
        <span title={t.likes}><Icon name="heart" />{post.like_count ?? 0}</span>
        <span title={t.views}><Icon name="eye" />{post.views.toLocaleString(lang)}</span>
      </div>
    </div>
  </Link>
}
