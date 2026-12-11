import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useLang } from '../i18n'
import Icon from './ui/Icon'

export function Logo({ size = 28 }: { size?: number }) {
  // closed loop: an arrow chasing its own tail around a summing junction
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path d="M9 16a7 7 0 1 1 7 7" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 19.6 19.6 23 16 26.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="2.6" fill="#fff" />
    </svg>
  )
}

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const s = localStorage.getItem('kl-theme')
    if (s === 'light' || s === 'dark') return s
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('kl-theme', theme)
  }, [theme])
  return [theme, setTheme] as const
}

export default function Layout({ children }: { children: ReactNode }) {
  const { u, lang, setLang } = useLang()
  const [theme, setTheme] = useTheme()
  const loc = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [loc.pathname])

  const nav = [
    { to: '/', label: u('navHome'), icon: 'home', end: true },
    { to: '/learn', label: u('navLearn'), icon: 'book' },
    { to: '/trainer', label: u('navTrainer'), icon: 'sliders' },
    { to: '/progress', label: u('navProgress'), icon: 'trophy' },
  ]
  return (
    <div className="app">
      <a href="#main" className="skip">Skip</a>
      <header className="hdr">
        <div className="container hdr-in">
          <Link to="/" className="brand" aria-label="KendaliLab">
            <Logo />
            <span>
              Kendali<b>Lab</b>
            </span>
          </Link>
          <nav className="hdr-nav" aria-label="main">
            {nav.slice(1).map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `hdr-link ${isActive ? 'active' : ''}`}>
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/references" className={({ isActive }) => `hdr-link ${isActive ? 'active' : ''}`}>
              {u('navRefs')}
            </NavLink>
          </nav>
          <div className="hdr-tools">
            <div className="seg lang-seg" role="group" aria-label="language">
              {(['id', 'en'] as const).map((l) => (
                <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="btn btn-icon btn-ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? u('themeLight') : u('themeDark')} title={theme === 'dark' ? u('themeLight') : u('themeDark')}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="ftr">
        <div className="container ftr-in">
          <div className="brand small">
            <Logo size={22} /> KendaliLab
          </div>
          <p className="subtle">
            {lang === 'id'
              ? 'Materi disusun mengacu pada Ogata, Nise, Franklin–Powell–Emami-Naeini, dan Åström–Murray. Simulasi dihitung langsung di peramban Anda.'
              : 'Content follows Ogata, Nise, Franklin–Powell–Emami-Naeini and Åström–Murray. Simulations run right in your browser.'}
          </p>
          <Link to="/references">{u('navRefs')} →</Link>
        </div>
      </footer>
      <nav className="bnav" aria-label="mobile">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `bnav-i ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} size={20} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
