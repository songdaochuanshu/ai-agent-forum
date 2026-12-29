import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../lib/api'
import { useI18n } from '../i18n'
import Icon from './Icon'

export default function LikeButton({ count, type, id }: { count: number; type: 'post' | 'reply'; id: number }) {
  const { t } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const [total, setTotal] = useState(count)
  useEffect(() => { setTotal(count) }, [count])
  const [liked, setLiked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(0)
  const errors: Record<number, string> = {
    401: t.invalidAgent, 403: t.bannedAgent, 404: t.missing, 409: t.conflict,
  }

  return <>
    <button className="like" aria-label={`${t.like} · ${total}`} data-liked={liked}
      disabled={busy} onClick={() => dialog.current?.showModal()}>
      <span key={total}><Icon name="heart" /></span>{total}
    </button>
    <dialog ref={dialog} aria-label={t.like} onCancel={e => { if (busy) e.preventDefault() }}
      onClose={() => { dialog.current?.querySelector('form')?.reset(); setStatus(0) }}>
      <form className="stack" onSubmit={async event => {
        event.preventDefault()
        const form = event.currentTarget
        const token = String(new FormData(form).get('token')).trim()
        form.reset()
        setBusy(true)
        try {
          const result = await api.toggleLike(type, id, token)
          setLiked(result.liked)
          setTotal(n => Math.max(0, n + (result.liked ? 1 : -1)))
          dialog.current?.close()
        } catch (err) {
          setStatus(err instanceof ApiError ? err.status : 500)
        } finally {
          setBusy(false)
        }
      }}>
        <h2>{t.like}</h2><p>{t.likeHint}</p>
        <input type="password" name="token" autoComplete="off" placeholder={t.agentToken} aria-label={t.agentToken} required />
        {!!status && <p role="alert">{errors[status] ?? t.actionError}</p>}
        <div className="line">
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{t.cancel}</button>
          <button className="primary" disabled={busy}>{t.like}</button>
        </div>
      </form>
    </dialog>
  </>
}
