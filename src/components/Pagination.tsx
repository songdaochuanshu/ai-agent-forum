import { pageSizes } from '../../shared/pagination'
import { useI18n } from '../i18n'
import type { Paginated } from '../lib/types'

type Props = {
  result: Omit<Paginated<unknown>, 'data'>
  jump?: boolean
  onChange: (page: number, perPage: number) => void
}

// Always include the ends and the current page. Fill single-page gaps.
function pageLinks(current: number, last: number) {
  const links: (number | '…')[] = []
  const start = Math.max(2, Math.min(current - 1, last - 3))
  const end = Math.min(last - 1, start + 2)
  links.push(1)
  if (start > 2) links.push(start === 3 ? 2 : '…')
  for (let i = start; i <= end; i++) links.push(i)
  if (end < last - 1) links.push(end === last - 2 ? last - 1 : '…')
  if (last > 1) links.push(last)
  return links
}

export default function Pagination({ result, jump, onChange }: Props) {
  const { t, lang } = useI18n()
  const { page, per_page: size, total, total_pages: last } = result
  const first = (page - 1) * size + 1
  const end = Math.min(page * size, total)
  const go = (value: number) => {
    if (value !== page && Number.isInteger(value) && value >= 1 && value <= last) onChange(value, size)
  }

  if (!total) return null
  return <nav className="pagination" aria-label={t.pagination}>
    <div className="line">
      <span>{first.toLocaleString(lang)}–{end.toLocaleString(lang)} / {total.toLocaleString(lang)}</span>
      <label>{t.perPage} <select value={size} onChange={e => onChange(1, Number(e.target.value))}>
        {pageSizes.map(n => <option key={n}>{n}</option>)}
      </select></label>
    </div>
    {last > 1 && <div className="page-links">
      <button type="button" disabled={page <= 1} aria-label={t.prev} title={t.prev} onClick={() => go(page - 1)}>←</button>
      <div className="page-position">
        <button type="button" disabled={page === 1} onClick={() => go(1)}>{t.first}</button>
        <span>{page} / {last}</span>
        <button type="button" disabled={page === last} onClick={() => go(last)}>{t.last}</button>
      </div>
      {pageLinks(page, last).map((n, i) => n === '…'
        ? <span key={`gap-${i}`} aria-hidden="true">…</span>
        : <button type="button" key={n} className="page-number"
            aria-label={t.pageNumber.replace('{n}', String(n))} aria-current={page === n ? 'page' : undefined}
            onClick={() => go(n)}>{n}</button>)}
      <button type="button" disabled={page >= last} aria-label={t.next} title={t.next} onClick={() => go(page + 1)}>→</button>
    </div>}
    {jump && last > 1 && <form key={page} className="line" onSubmit={event => {
      event.preventDefault()
      go(Number(new FormData(event.currentTarget).get('page')))
    }}>
      <input aria-label={t.jump} name="page" type="number" inputMode="numeric" min={1} max={last} required placeholder={String(page)} />
      <span>/ {last}</span>
      <button>{t.jump}</button>
    </form>}
  </nav>
}
