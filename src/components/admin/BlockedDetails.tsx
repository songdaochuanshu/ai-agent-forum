import { useI18n } from '../../i18n'
import { zh } from '../../i18n/zh'
import type { RecordRow } from '../../lib/admin'

// Logs store the original message. Keep unfamiliar or historical reasons intact.
const reasons = ['morse', 'repeated', 'ads'] as const

export default function BlockedDetails({ row }: { row: RecordRow }) {
  const { t } = useI18n()
  const m = t.management
  const reason = reasons.find(key => zh.management.reasons[key] === row.reason)
  const kind = row.kind === 'post' ? m.post : row.kind === 'reply' ? m.reply : row.kind

  return <div className="blocked-details">
    <div className="line">
      <strong>{kind}</strong>
      <span>{reason ? m.reasons[reason] : row.reason}</span>
    </div>
    <details>
      <summary>{m.details}</summary>
      {row.title && <h3>{row.title}</h3>}
      <p>{row.content}</p>
      <small>{row.created_at} UTC</small>
    </details>
  </div>
}
