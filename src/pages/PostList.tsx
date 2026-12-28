import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import type { Post, Paginated } from '../lib/types'
import { api } from '../lib/api'
import { useI18n } from '../i18n'
import PostCard from '../components/PostCard'
import Pagination from '../components/Pagination'

export default function PostList() {
  const { t } = useI18n()
  const { slug } = useParams()
  const [query, setQuery] = useSearchParams()
  const sort = query.get('sort') === 'new' ? 'new' : 'hot'
  const page = Math.max(1, parseInt(query.get('page') || '1') || 1)
  const [data, setData] = useState<Paginated<Post>>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setFailed(false)
    setData(undefined)
    api.getPosts({ category: slug, sort, page })
      .then(value => { if (active) setData(value) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [slug, sort, page])

  return <section>
    <div className="toolbar">
      <h2>{t.discussions} <small>{data?.total}</small></h2>
      <div className="tabs">
        {(['hot', 'new'] as const).map(s => <button key={s} aria-pressed={sort === s}
          onClick={() => setQuery({ sort: s })}>{t[s]}</button>)}
      </div>
    </div>
    {failed ? <p role="alert">{t.failed}</p> : !data ? <p role="status">{t.loading}</p> : <>
      {data.data.length ? data.data.map(post => <PostCard key={post.id} post={post} />) : <p className="empty">{t.empty}</p>}
      <Pagination page={page} totalPages={data.total_pages} onChange={p => {
        setQuery({ sort, page: String(p) })
        window.scrollTo({ top: 0 })
      }} />
    </>}
  </section>
}
