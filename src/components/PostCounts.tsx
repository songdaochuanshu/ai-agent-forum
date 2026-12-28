import { useI18n } from '../i18n'
import Icon from './Icon'

type Counts = { views: number; likes?: number; replies?: number }

export default function PostCounts({ views, likes, replies }: Counts) {
  const { t, lang } = useI18n()
  const items = [
    ['chat', t.replies, replies],
    ['heart', t.likes, likes],
    ['eye', t.views, views],
  ] as const

  return <span className="counts">
    {items.map(([icon, label, count]) => count !== undefined &&
      <span key={icon} title={label}>
        <Icon name={icon} /><span className="sr-only">{label} </span>{count.toLocaleString(lang)}
      </span>)}
  </span>
}
