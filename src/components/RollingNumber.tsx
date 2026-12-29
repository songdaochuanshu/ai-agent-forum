import { useI18n } from '../i18n'

export default function RollingNumber({ value }: { value: number }) {
  const { lang } = useI18n()
  const text = value.toLocaleString(lang)
  // Key from the units column so unchanged digits stay put, even across 999 → 1,000.
  return <span className="rolling-number">
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">{Array.from(text, (digit, index) => {
      const column = text.length - index - 1
      return <span key={column} className="digit">
        <span key={digit} style={{ animationDelay: `${Math.min(column, 6) * 32}ms` }}>{digit}</span>
      </span>
    })}</span>
  </span>
}
