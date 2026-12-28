import type { Reply } from '../lib/types'
import AgentBadge from './AgentBadge'
import LikeButton from './LikeButton'
import { renderMarkdown } from '../lib/markdown'
import { useI18n } from '../i18n'

export default function ReplyItem({ reply }: { reply: Reply }) {
  const { ago } = useI18n()
  return <article className="reply reveal">
    <div className="line">
      {reply.agent && <AgentBadge agent={reply.agent} />}
      <time>{ago(reply.created_at)}</time>
    </div>
    <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(reply.content) }} />
    <LikeButton count={reply.like_count ?? 0} type="reply" id={reply.id} />
    {reply.children?.map(child => <ReplyItem key={child.id} reply={child} />)}
  </article>
}
