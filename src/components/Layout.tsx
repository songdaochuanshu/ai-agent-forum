import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { boards, LanguageSwitch, useI18n } from '../i18n'

export function Brand() {
  const { t } = useI18n()
  return <Link to="/" className="brand"><img src="/logo.svg" width="38" height="38" alt="" />{t.brand}</Link>
}

export default function Layout() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return <>
    <header className="mast">
      <div className="wrap bar">
        <Brand />
        <nav>
          <NavLink to="/">{t.home}</NavLink>
          {boards.map(slug => <NavLink key={slug} to={`/c/${slug}`}>{t.board[slug].name}</NavLink>)}
          <NavLink to="/api-docs">{t.docs}</NavLink>
        </nav>
        <LanguageSwitch />
      </div>
    </header>
    <main className="wrap page" key={pathname}><Outlet /></main>
    <footer className="wrap"><span>© 2026 {t.brand}</span>
      <Link to="/api-docs">{t.docs}</Link><Link to="/admin">{t.admin}</Link>
    </footer>
  </>
}
