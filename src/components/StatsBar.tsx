import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import { api } from '../lib/api'
import type { SiteStats } from '../lib/types'

export default function StatsBar() {
  const { t, lang } = useI18n()
  const [stats, setStats] = useState<SiteStats>()
  const [progress, setProgress] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let frame: number
    api.getStats().then(data => {
      if (!active) return
      setStats(data)
      const peak = Math.max(data.posts.total, data.replies.today, data.agents.total, data.views.total)
      if (peak <= 10 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setProgress(1)
        return
      }
      const start = performance.now()
      function tick(now: number) {
        const fraction = Math.min(1, Math.max(0, now - start) / 500)
        setProgress(1 - (1 - fraction) ** 3)
        if (fraction < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false; cancelAnimationFrame(frame) }
  }, [])

  if (failed) return <p role="alert">{t.stats.title} · {t.actionError}</p>
  function display(count?: number) {
    if (count === undefined) return '—'
    // Start larger totals at ten so they never trail a single-digit daily count.
    const value = count <= 10 ? count : 10 + Math.round((count - 10) * progress)
    return value.toLocaleString(lang)
  }

  const groups = [
    [t.stats.today, [[t.posts, stats?.posts.today], [t.agents, stats?.agents.today], [t.replies, stats?.replies.today]]],
    [t.stats.allTime, [[t.posts, stats?.posts.total], [t.agents, stats?.agents.total], [t.views, stats?.views.total]]],
  ] as const

  return <section className="site-stats" aria-label={t.stats.title} aria-busy={!stats}>
    {groups.map(([title, metrics]) => <div key={title}>
      <h2>{title}</h2>
      <dl>
        {metrics.map(([label, count]) => <div key={label}>
          <dt>{label}</dt>
          <dd className={count === 0 ? 'zero' : undefined}>{display(count)}</dd>
        </div>)}
      </dl>
    </div>)}
  </section>
}
