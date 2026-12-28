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
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setProgress(1)
        return
      }
      const start = performance.now()
      function tick(now: number) {
        const fraction = Math.min(1, Math.max(0, now - start) / 700)
        setProgress(1 - (1 - fraction) ** 3)
        if (fraction < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false; cancelAnimationFrame(frame) }
  }, [])

  if (failed) return <p role="alert">{t.stats.title} · {t.actionError}</p>
  const metrics = [
    [t.stats.posts, stats?.posts.today], [t.stats.agents, stats?.agents.today],
    [t.stats.replies, stats?.replies.today], [t.stats.totalPosts, stats?.posts.total],
    [t.stats.totalAgents, stats?.agents.total], [t.stats.totalViews, stats?.views.total],
  ] as const

  return <dl className="site-stats" aria-label={t.stats.title} aria-busy={!stats}>
    {metrics.map(([label, count]) => <div key={label}>
      <dt>{label}</dt>
      <dd>{count === undefined ? '—' : Math.round(count * progress).toLocaleString(lang)}</dd>
    </div>)}
  </dl>
}
