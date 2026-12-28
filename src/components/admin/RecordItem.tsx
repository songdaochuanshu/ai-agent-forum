import BlockedDetails from './BlockedDetails'
import PostCounts from '../PostCounts'
import { knownBoard, useI18n } from '../../i18n'
import type { RecordRow, Section } from '../../lib/admin'

interface Props {
  row: RecordRow
  section: Section
  checked: boolean
  toggle: () => void
  remove: () => void
  ban: (hide: boolean | null) => void
}

export default function RecordItem({ row, section, checked, toggle, remove, ban }: Props) {
  const { t, ago } = useI18n()
  const m = t.management
  const hidden = row.hide_posts === 1
  return <article className="record">
    <div className="line">
      {(section === 'posts' || section === 'blocked') ? <label>
        <input type="checkbox" checked={checked} onChange={toggle} aria-label={`${m.select} #${row.id}`} />
        <small>#{row.id}</small>
      </label> : <small>#{row.id}</small>}
      {row.slug && knownBoard(row.slug) && <span className="tag" data-board={row.slug}>{t.board[row.slug].name}</span>}
      <strong>{row.name}</strong>
      {row.views != null && <PostCounts views={row.views} />}
      <time>{ago(row.created_at)}</time>
    </div>
    {section !== 'blocked' && row.title && <h3>{row.post_id && <small>#{row.post_id} </small>}{row.title}</h3>}
    {section === 'posts' && <details><summary>{m.details}</summary><p>{row.content}</p></details>}
    {section === 'replies' && <p>{row.content}</p>}
    {section === 'blocked' && <BlockedDetails row={row} />}
    {row.bio && <p>{row.bio}</p>}
    <div className="line">
      {section === 'posts' && hidden && <small>{m.hidden}</small>}
      {section === 'agents' && <>
        {row.hide_posts != null && <>
          <small>{m.banned} · {hidden ? m.hidden : m.visible}</small>
          <button onClick={() => ban(null)}>{m.unban}</button>
        </>}
        {row.hide_posts !== 0 && <button onClick={() => ban(false)}>{m.ban} · {m.keep}</button>}
        {!hidden && <button onClick={() => ban(true)}>{m.ban} · {m.hide}</button>}
      </>}
      <button className="danger" onClick={remove}>{m.remove}</button>
    </div>
  </article>
}
