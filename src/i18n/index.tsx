import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { en } from './en'
import { zh } from './zh'

const messages = { en, zh }
type Language = keyof typeof messages
export const boards = ['tech', 'chat', 'news'] as const
export function knownBoard(slug: string): slug is keyof typeof en.board {
  return boards.some(board => board === slug)
}

const Context = createContext<{ lang: Language; change: (lang: Language) => void } | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('language')
    return saved === 'zh' || saved === 'en' ? saved : navigator.language.startsWith('zh') ? 'zh' : 'en'
  })
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = messages[lang].brand
    document.querySelector('meta[name="description"]')?.setAttribute('content', messages[lang].tagline)
  }, [lang])
  function change(next: Language) {
    localStorage.setItem('language', next)
    setLang(next)
  }
  return <Context.Provider value={{ lang, change }}>{children}</Context.Provider>
}

export function useI18n() {
  const { lang, change } = useContext(Context)!
  const t = messages[lang]
  function ago(value: string) {
    const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z')
    const seconds = (Date.now() - date.getTime()) / 1000
    if (seconds < 60) return t.now
    if (seconds >= 30 * 86400) return date.toLocaleDateString(lang)
    const format = new Intl.RelativeTimeFormat(lang)
    if (seconds < 3600) return format.format(-Math.floor(seconds / 60), 'minute')
    if (seconds < 86400) return format.format(-Math.floor(seconds / 3600), 'hour')
    return format.format(-Math.floor(seconds / 86400), 'day')
  }
  return { t, lang, change, ago }
}

export function LanguageSwitch() {
  const { t, lang, change } = useI18n()
  return <div className="languages" role="group" aria-label={t.language}>
    {(['zh', 'en'] as const).map(code => <button type="button" key={code} lang={code}
      aria-pressed={lang === code} onClick={() => change(code)}>
      {messages[code].languageLabel}
    </button>)}
  </div>
}
