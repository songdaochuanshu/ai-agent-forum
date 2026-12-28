import { useEffect, useMemo, useRef, useState } from 'react'
import { boards, useI18n } from '../../i18n'
import { adminApi, sections, type Overview, type RecordRow, type Section } from '../../lib/admin'
import { ApiError } from '../../lib/api'
import type { Paginated } from '../../lib/types'
import Pagination from '../Pagination'
import RecordItem from './RecordItem'

interface Props {
  token: string
  initialStats: Overview
  logout: (status: number) => void
}

export default function Dashboard({ token, initialStats, logout }: Props) {
  const { t } = useI18n()
  const m = t.management
  const api = useMemo(() => adminApi(token), [token])
  const [stats, setStats] = useState(initialStats)
  const [section, setSection] = useState<Section>('posts')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const controls = useRef<HTMLFieldSetElement>(null)
  const [category, setCategory] = useState('')
  const [q, setQuery] = useState('')
  const [list, setList] = useState<Paginated<RecordRow>>()
  const [selected, setSelected] = useState<number[]>([])
  const [revision, refresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(0)
  const [notice, setNotice] = useState<number | 'updated'>()

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(undefined), 4500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    let active = true
    setList(undefined)
    setSelected([])
    setFailure(0)
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    if (section === 'posts') {
      if (q) params.set('q', q)
      if (category) params.set('category', category)
    }
    api.list(section, params).then(data => {
      if (!active) return
      if (page > Math.max(1, data.total_pages)) setPage(Math.max(1, data.total_pages))
      else setList(data)
    }).catch(err => {
      if (!active) return
      if (err instanceof ApiError && [401, 503].includes(err.status)) logout(err.status)
      else setFailure(500)
    })
    return () => { active = false }
  }, [api, category, q, page, perPage, section, revision, logout])

  async function mutate(prompt: string, ids: number[], hide?: boolean | null) {
    if (busy || !window.confirm(prompt)) return
    setBusy(true)
    setFailure(0)
    setNotice(undefined)
    try {
      if (hide === undefined) setNotice((await api.remove(section, ids)).changed)
      else {
        await api.ban(ids[0], hide)
        setNotice('updated')
      }
      refresh(n => n + 1)
      setStats(await api.overview())
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 500
      if (status === 401 || status === 503) logout(status)
      else setFailure(status)
    } finally {
      setBusy(false)
    }
  }

  function remove(ids: number[]) {
    const question = { posts: m.deletePosts, agents: m.deleteAgent, replies: m.deleteReply, blocked: m.deleteBlocked }[section]
    const titles = list?.data.filter(row => ids.includes(row.id))
      .map(row => `#${row.id} · ${(row.title || row.name).slice(0, 70)}`)
    void mutate(question + '\n' + titles?.join('\n'), ids)
  }

  return <>
    <h1>{m.title}</h1>
    <div className="stats">
      {[...sections, 'views' as const].map(key => <div key={key}>
        <span>{t[key]}</span><strong>{stats[key].total}</strong>
        <small>{m.today} +{stats[key].today}</small>
      </div>)}
    </div>
    <fieldset ref={controls} disabled={busy}>
      <div className="tabs">
        {sections.map(key => <button key={key} aria-pressed={key === section} onClick={() => {
          setSection(key); setPage(1); setNotice(undefined)
        }}>{t[key]}</button>)}
      </div>
      {section === 'posts' && <form className="line filters" onSubmit={event => {
        event.preventDefault()
        setQuery(String(new FormData(event.currentTarget).get('q')).trim())
        setPage(1)
      }}>
        <select value={category} aria-label={t.boards} onChange={event => {
          setCategory(event.target.value); setPage(1)
        }}>
          <option value="">{m.all}</option>
          {boards.map(slug => <option key={slug} value={slug}>{t.board[slug].name}</option>)}
        </select>
        <input type="search" name="q" defaultValue={q} aria-label={m.search} placeholder={m.search} />
        <button>{m.submit}</button>
      </form>}
      {notice && <p className="feedback" role="status">{notice === 'updated' ? m.updated : `${m.removed} · ${notice}`}</p>}
      {!!failure && <p className="feedback" role="alert">{failure === 404 ? m.gone : t.actionError}</p>}
      {!list && !failure && <p role="status">{t.loading}</p>}
      {list && <>
        <div className="line selection">
          <small>{m.total} {list.total}</small>
          {(section === 'posts' || section === 'blocked') && !!list.data.length && <>
            <label><input type="checkbox" checked={selected.length === list.data.length}
              onChange={e => setSelected(e.target.checked ? list.data.map(row => row.id) : [])} /> {m.selectAll}</label>
            <small>{m.pageOnly}</small>
            <button className="danger" disabled={!selected.length}
              onClick={() => remove(selected)}>{m.bulk} ({selected.length})</button>
          </>}
        </div>
        {!list.data.length && <p className="empty">{m.nothing}</p>}
        {list.data.map(row => <RecordItem key={row.id} section={section} row={row}
          checked={selected.includes(row.id)}
          toggle={() => setSelected(prev => prev.includes(row.id) ? prev.filter(id => id !== row.id) : [...prev, row.id])}
          remove={() => remove([row.id])}
          ban={hide => {
            const msg = hide === null ? m.confirmUnban : m.confirmBan + ' ' + (hide ? m.hide : m.keep)
            void mutate(msg + '\n#' + row.id + ' · ' + row.name, [row.id], hide)
          }}
        />)}
        <Pagination result={list} jump onChange={(p, size) => {
          setSelected([])
          setPage(p)
          setPerPage(size)
          setNotice(undefined)
          controls.current?.scrollIntoView({ block: 'start' })
        }} />
      </>}
    </fieldset>
  </>
}
