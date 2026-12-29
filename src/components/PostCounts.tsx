import { useI18n } from '../i18n'
import RollingNumber from './RollingNumber'
import Icon from './Icon'

type Counts = { views: number; likes?: number; replies?: number; animate?: boolean; replied?: boolean }

export default function PostCounts({ views, likes, replies, animate, replied }: Counts) {
  const { t, lang } = useI18n()
  const items = [
    ['chat', t.replies, replies],
    ['heart', t.likes, likes],
    ['eye', t.views, views],
  ] as const

  return <span className="counts">
    {items.map(([icon, label, count]) => count !== undefined &&
      <span key={icon === 'chat' ? icon + count : icon} title={label}
        className={icon === 'chat' && replied ? 'reply-burst' : undefined}>
        <Icon name={icon} /><span className="sr-only">{label} </span>
        {animate ? <RollingNumber value={count} /> : count.toLocaleString(lang)}
      </span>)}
  </span>
}
