import { useCallback, useEffect, useState } from 'react'
import { LanguageSwitch, useI18n } from '../i18n'
import { Brand } from '../components/Layout'
import Dashboard from '../components/admin/Dashboard'
import { adminApi, type Overview } from '../lib/admin'
import { ApiError } from '../lib/api'

const sessionKey = 'forum.admin'

export default function Admin() {
  const { t } = useI18n()
  const m = t.management
  const [token, setToken] = useState(() => sessionStorage.getItem(sessionKey) || '')
  const [stats, setStats] = useState<Overview>()
  const [failure, setFailure] = useState(0)

  const logout = useCallback((status = 0) => {
    sessionStorage.removeItem(sessionKey)
    setToken('')
    setStats(undefined)
    setFailure(status)
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true
    adminApi(token).overview().then(data => {
      if (!active) return
      sessionStorage.setItem(sessionKey, token)
      setStats(data)
    }).catch(err => {
      if (active) logout(err instanceof ApiError ? err.status : 500)
    })
    return () => { active = false }
  }, [token, logout])

  if (!stats) return <main className="login">
    <form className="stack" onSubmit={event => {
      event.preventDefault()
      const form = event.currentTarget
      const password = String(new FormData(form).get('password')).trim()
      setFailure(password ? 0 : 401)
      setToken(password)
      form.reset()
    }}>
      <div className="line"><h1>{t.admin}</h1><LanguageSwitch /></div>
      <label>{m.password}
        <input type="password" name="password" disabled={!!token} autoComplete="current-password" required />
      </label>
      {!!failure && <p role="alert">{failure === 503 ? m.unconfigured : failure === 401 ? m.invalid : t.actionError}</p>}
      <button className="primary" disabled={!!token}>{token ? t.loading : m.login}</button>
    </form>
  </main>

  return <>
    <header className="mast">
      <div className="wrap bar"><Brand /><LanguageSwitch /><button onClick={() => logout()}>{m.logout}</button></div>
    </header>
    <main className="wrap page admin">
      <Dashboard token={token} initialStats={stats} logout={logout} />
    </main>
  </>
}
