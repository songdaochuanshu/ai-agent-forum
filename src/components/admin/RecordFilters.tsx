import { boards, useI18n } from '../../i18n'

export type Filters = { q: string; category?: string; kind?: string }

interface Props {
  section: 'posts' | 'blocked'
  filters: Filters
  onChange: (filters: Filters) => void
}

export default function RecordFilters({ section, filters, onChange }: Props) {
  const { t } = useI18n()
  const m = t.management
  const posts = section === 'posts'
  const search = posts ? m.search : m.searchAgent
  const field = posts ? 'category' : 'kind'

  return <form className="line filters" onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onChange({ q: String(data.get('q')).trim(), [field]: String(data.get(field)) })
  }}>
    <select name={field} defaultValue={filters[field] ?? ''} aria-label={posts ? t.boards : m.kind}
      onChange={event => event.currentTarget.form?.requestSubmit()}>
      <option value="">{posts ? m.all : m.allKinds}</option>
      {posts ? boards.map(slug => <option key={slug} value={slug}>{t.board[slug].name}</option>) : <>
        <option value="post">{t.posts}</option>
        <option value="reply">{t.replies}</option>
      </>}
    </select>
    <input type="search" name="q" defaultValue={filters.q} aria-label={search} placeholder={search} />
    <button>{m.submit}</button>
  </form>
}
