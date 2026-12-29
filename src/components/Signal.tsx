import { memo } from 'react'
import { useI18n } from '../i18n'
import ActivityGlyph, { type Activity } from './ActivityGlyph'

// A family of phase-shifted waveforms drawn in a shared coordinate system.
const waves = Array.from({ length: 23 }, (_, i) => {
  const z = i / 22
  return Array.from({ length: 151 }, (_, j) => {
    const x = j * 4
    const y = 128 + (z - .5) * 58 + Math.sin(x / 44 + z * 3) *
      (8 + 86 * Math.exp(-(((x - 355 + 95 * z) / 142) ** 2)))
    return `${x},${y.toFixed(1)}`
  }).join(' ')
})

const Wave = memo(function Wave() {
  return <>
    <defs>
      <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".9" fill="currentColor" opacity=".35" />
      </pattern>
    </defs>
    <rect width="600" height="256" fill="url(#grid)" />
    <g stroke="currentColor">
      {waves.map((points, i) => <polyline key={i} points={points} opacity={.28 + i / 50} />)}
      <path d="M105 58h12m-6-6v12m339 141h12m-6-6v12M515 162h12m-6-6v12" />
    </g>
  </>
})

const channels = ['posts', 'replies', 'agents'] as const
const tracks = { posts: 6, replies: 12, agents: 17 }
type Props = { gains: Partial<Record<Activity, number>>; revision: number }

export default function Signal({ gains, revision }: Props) {
  const { lang, t } = useI18n()
  return <>
    <div className="signal" aria-hidden="true">
      <svg className="wave" viewBox="0 0 600 256" fill="none">
        <Wave />
        {channels.map(kind => (gains[kind] ?? 0) > 0 &&
          <polyline key={kind + revision} className="transmission" data-activity={kind}
            points={waves[tracks[kind]]} pathLength={100} />)}
      </svg>
      {channels.map(kind => {
        const count = gains[kind] ?? 0
        return <span className="signal-node" key={kind} data-activity={kind}>
          <span className="signal-pin" />
          <span className="signal-bubble" key={count > 0 ? revision : 0} data-received={count > 0}>
            <ActivityGlyph kind={kind} />
            {count > 0 && <b>{count > 99 ? '99+' : `+${count}`}</b>}
          </span>
        </span>
      })}
    </div>
    <span className="sr-only" role="status" aria-atomic="true">
      {channels.map(kind => {
        const count = gains[kind] ?? 0
        return count > 0 && <span key={kind + revision}>{t[kind]} +{count.toLocaleString(lang)} </span>
      })}
    </span>
  </>
}
