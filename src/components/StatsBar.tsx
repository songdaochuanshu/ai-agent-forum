import { useI18n } from '../i18n'
import type { SiteStats } from '../lib/types'
import ActivityGlyph from './ActivityGlyph'
import RollingNumber from './RollingNumber'

const groups = [
  ['today', ['posts', 'agents', 'replies']],
  ['total', ['posts', 'agents', 'views']],
] as const

export default function StatsBar({ stats, failed }: { stats?: SiteStats; failed?: boolean }) {
  const { t } = useI18n()
  if (failed) return <p role="alert">{t.stats.title} · {t.actionError}</p>

  return <section className="site-stats" aria-label={t.stats.title} aria-busy={!stats}>
    {groups.map(([period, metrics]) => <div key={period}>
      <h2>{period === 'today' ? t.stats.today : t.stats.allTime}</h2>
      <dl>
        {metrics.map(metric => {
          const count = stats?.[metric][period]
          return <div key={metric}>
            <dt>{metric !== 'views' && period === 'today' && <ActivityGlyph kind={metric} />}{t[metric]}</dt>
            <dd className={count === 0 ? 'zero' : undefined}>
              {count === undefined ? '—' : <RollingNumber value={count} />}
            </dd>
          </div>
        })}
      </dl>
    </div>)}
  </section>
}
