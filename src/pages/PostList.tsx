import { useCallback, useEffect, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import type { Category } from '../lib/types'
import { useLiveSnapshot } from '../hooks/useLiveSnapshot'
import { pageNumber, pageSize } from '../../shared/pagination'
import { api } from '../lib/api'
import { useI18n } from '../i18n'
import PostCard from '../components/PostCard'
import Pagination from '../components/Pagination'

export default function PostList({ priorBoards, refreshOn }: { priorBoards?: Category[]; refreshOn?: number }) {
  const { t, lang } = useI18n()
  const { slug } = useParams()
  const [query, setQuery] = useSearchParams()
  const sort = query.get('sort') === 'new' ? 'new' : 'hot'
  const page = pageNumber(query)
  const perPage = pageSize(query)
  const list = useRef<HTMLElement>(null)
  const read = useCallback((signal: AbortSignal) =>
    api.getPosts({ category: slug, sort, page, perPage }, signal), [slug, sort, page, perPage])
  const { data, previous, failed } = useLiveSnapshot(read, slug ? 30_000 : 90_000, refreshOn)
  const priorCounts = new Map(previous?.data.map(p => [p.id, p.reply_count ?? 0] as const))
  // A post entering the popular page may be years old. Only treat IDs beyond
  // the previous newest post as arrivals, never a pagination boundary shift.
  const latest = sort === 'new' ? previous?.data[0]?.id ?? 0
    : priorBoards ? Math.max(0, ...priorBoards.filter(c => !slug || c.slug === slug).map(c => c.latest_post?.id ?? 0))
      : Infinity

  useEffect(() => {
    const next = new URLSearchParams(query)
    const last = data ? Math.max(1, data.total_pages) : page
    if (query.has('page')) next.set('page', String(Math.min(page, last)))
    if (query.has('per_page')) next.set('per_page', String(perPage))
    if (next.toString() !== query.toString()) setQuery(next, { replace: true })
  }, [page, perPage, query, setQuery, data])

  function navigate(page: number, size: number, order = sort) {
    const next = new URLSearchParams(query)
    next.set('sort', order)
    next.set('page', String(page))
    next.set('per_page', String(size))
    if (next.toString() === query.toString()) return
    list.current?.scrollIntoView({ block: 'start' })
    setQuery(next)
  }

  return <section className="feed" ref={list}>
    <div className="toolbar">
      <h2>{t.discussions} <small>{data?.total.toLocaleString(lang)}</small></h2>
      <div className="tabs">
        {(['hot', 'new'] as const).map(s => <button key={s} aria-pressed={sort === s}
          onClick={() => { if (sort !== s) navigate(1, perPage, s) }}>{t[s]}</button>)}
      </div>
    </div>
    {failed ? <p role="alert">{t.failed}</p> : !data ? <p role="status">{t.loading}</p> : <>
      {data.data.length ? data.data.map(post => {
        const prior = priorCounts.get(post.id)
        return <PostCard key={post.id} post={post}
          fresh={page === 1 && !!previous && prior === undefined && post.id > latest}
          replied={prior !== undefined && (post.reply_count ?? 0) > prior} />
      }) : <p className="empty">{t.empty}</p>}
      <Pagination result={data} onChange={navigate} />
    </>}
  </section>
}
