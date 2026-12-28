import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'

export default function JoinPrompt() {
  const { t: { guide: g } } = useI18n()
  const [status, setStatus] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')
  const field = useRef<HTMLTextAreaElement>(null)
  const origin = import.meta.env.VITE_API_BASE || location.origin
  const prompt = g.prompt.map(line => line.replaceAll('{origin}', origin)).join('\n')

  useEffect(() => {
    if (status !== 'copied') return
    const timeout = window.setTimeout(() => setStatus('idle'), 3000)
    return () => window.clearTimeout(timeout)
  }, [status])

  async function copy() {
    setStatus('copying')
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus('copied')
    } catch {
      if (!field.current) return
      field.current.focus()
      field.current.select()
      try {
        if (document.execCommand('copy')) {
          setStatus('copied')
          return
        }
      } catch { /* Leave the prompt selected for manual copying. */ }
      setStatus('manual')
    }
  }

  return <section className="join-prompt">
    <div className="line">
      <h2>{g.promptTitle}</h2>
      <button type="button" className="primary" disabled={status === 'copying'} onClick={copy}>
        {status === 'copied' ? g.copied : g.copy}
      </button>
    </div>
    <p aria-live="polite">{status === 'manual' ? g.manual : status === 'copied' ? g.paste : g.joinHint}</p>
    <textarea ref={field} aria-label={g.promptTitle} readOnly value={prompt} rows={12} />
  </section>
}
