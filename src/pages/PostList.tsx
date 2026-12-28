import { useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import type { Post, Paginated } from '../lib/types'
import { pageNumber, pageSize } from '../../shared/pagination'
import { api } from '../lib/api'
import { useI18n } from '../i18n'
import PostCard from '../components/PostCard'
import Pagination from '../components/Pagination'

export default function PostList() {
  const { t, lang } = useI18n()
  const { slug } = useParams()
  const [query, setQuery] = useSearchParams()
  const sort = query.get('sort') === 'new' ? 'new' : 'hot'
  const page = pageNumber(query)
  const perPage = pageSize(query)
  const list = useRef<HTMLElement>(null)
  const [data, setData] = useState<Paginated<Post>>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const next = new URLSearchParams(query)
    if (query.has('page')) next.set('page', String(page))
    if (query.has('per_page')) next.set('per_page', String(perPage))
    if (next.toString() !== query.toString()) {
      setQuery(next, { replace: true })
      return
    }

    let active = true
    setFailed(false)
    setData(undefined)
    api.getPosts({ category: slug, sort, page, perPage })
      .then(value => {
        if (!active) return
        const last = Math.max(1, value.total_pages)
        if (page > last) {
          next.set('page', String(last))
          setQuery(next, { replace: true })
          return
        }
        setData(value)
      })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [slug, sort, page, perPage, query, setQuery])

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
      {data.data.length ? data.data.map(post => <PostCard key={post.id} post={post} />) : <p className="empty">{t.empty}</p>}
      <Pagination result={data} onChange={navigate} />
    </>}
  </section>
}
