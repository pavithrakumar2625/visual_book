import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  Coffee,
  LayoutDashboard,
  Library as LibraryIcon,
  Menu,
  Plus,
  Search,
  Settings as SettingsIcon,
  X,
} from 'lucide-react'
import { api } from './api'
import { go, useRoute } from './hooks'
import { cx, ToastProvider } from './components/ui'
import Library from './components/Library'
import Reader from './components/Reader'
import Settings from './components/Settings'

export function Logo({ className, onClick }) {
  return (
    <a href="#/" onClick={onClick} aria-label="Visual Book dashboard" className={cx('brand-lockup', className)}>
      <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M7 11.5c6.6-2.3 12.2-1.4 17 2.4v24c-4.8-3.8-10.4-4.7-17-2.4z" fill="currentColor" opacity=".96" />
        <path d="M41 11.5c-6.6-2.3-12.2-1.4-17 2.4v24c4.8-3.8 10.4-4.7 17-2.4z" fill="currentColor" opacity=".7" />
        <path d="M24 14v24" fill="none" stroke="#00C9B7" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M12 18c3-.6 5.9-.1 8.5 1.3M36 18c-3-.6-5.9-.1-8.5 1.3" fill="none" stroke="#392116" strokeWidth="1.5" strokeLinecap="round" opacity=".45" />
      </svg>
      <span className="brand-wordmark">Visual <span>Book</span></span>
    </a>
  )
}

const NAV = [
  { label: 'Dashboard', href: '#/', icon: LayoutDashboard, match: (route) => !route.length },
  { label: 'Create Visual Book', href: '#/create', icon: Plus, match: (route) => route[0] === 'create' },
  { label: 'My Library', href: '#/library', icon: LibraryIcon, match: (route) => route[0] === 'library' },
]

function Sidebar({ route, mobileOpen, onNavigate }) {
  return (
    <>
      <div className={cx('sidebar-scrim', mobileOpen && 'is-visible')} onClick={onNavigate} aria-hidden="true" />
      <aside className={cx('app-sidebar', mobileOpen && 'is-open')} aria-label="Main navigation">
        <div className="sidebar-brand-row">
          <Logo onClick={onNavigate} />
          <button className="mobile-close" aria-label="Close navigation" onClick={onNavigate}><X size={19} /></button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {NAV.map(({ label, href, icon: Icon, match }) => {
            const active = match(route)
            return (
              <a key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={cx('sidebar-link', active && 'is-active')}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
                {label === 'Create Visual Book' && <ArrowUpRight className="sidebar-link-trailing" size={15} />}
              </a>
            )
          })}
          <div className="sidebar-link is-disabled" aria-disabled="true" title="Open a book from My Library to enter the Reading Room">
            <BookOpenCheck size={18} strokeWidth={1.8} />
            <span>Reading Room</span>
            <span className="sidebar-hint">Open a book</span>
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <BookOpen size={17} />
            <div><strong>Transform Books</strong><span>Into Visual Stories</span></div>
          </div>
          <a href="#/settings" onClick={onNavigate} aria-current={route[0] === 'settings' ? 'page' : undefined} className={cx('sidebar-link sidebar-settings', route[0] === 'settings' && 'is-active')}>
            <SettingsIcon size={18} strokeWidth={1.8} /><span>Settings</span>
          </a>
          <a className="sidebar-support" href="https://buymeacoffee.com/navz.co" target="_blank" rel="noopener noreferrer">
            <Coffee size={16} /><span>Support the project</span><ArrowUpRight size={13} />
          </a>
          <div className="sidebar-footer">A reading experience, reimagined.</div>
        </div>
      </aside>
    </>
  )
}

function Shell({ route, children, active, search, onSearch }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const showSearch = !['settings', 'create'].includes(route[0])

  useEffect(() => setMobileOpen(false), [route.join('/')])

  return (
    <div className="app-layout">
      <Sidebar route={route} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      <div className="app-workspace">
        <header className="app-topbar">
          <div className="topbar-leading">
            <button className="mobile-menu" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMobileOpen((open) => !open)}>
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span className="topbar-context">{route[0] === 'settings' ? 'Workspace settings' : route[0] === 'create' ? 'Create a visual book' : route[0] === 'library' ? 'Your collection' : 'Your reading studio'}</span>
          </div>
          <div className="topbar-actions">
            {showSearch && (
              <label className="search-box">
                <Search size={17} aria-hidden="true" />
                <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search your books" aria-label="Search your books" />
              </label>
            )}
            {active && (
              <a href="#/settings" className="model-status" title="Configure active models">
                <span className="model-status-dot" />
                <span className="model-status-label">{active.text} <span>·</span> {active.image}</span>
                <SettingsIcon size={15} />
              </a>
            )}
          </div>
        </header>
        <div className="page-content">{children}</div>
      </div>
    </div>
  )
}

export default function App() {
  const route = useRoute()
  const [active, setActive] = useState(null)
  const [tick, setTick] = useState(0)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (route[0] === 'book') return
    api
      .providers()
      .then((cat) => {
        const name = (kind) => cat[kind].find((p) => p.id === cat.active[kind])?.name || cat.active[kind]
        setActive({ text: name('text'), image: name('image') })
      })
      .catch(() => setActive(null))
  }, [route, tick])

  let page
  if (route[0] === 'book' && route[1]) page = <Reader id={route[1]} onBack={() => go('/library')} />
  else if (route[0] === 'settings') page = <Shell route={route} active={active}><Settings onSaved={() => setTick((t) => t + 1)} /></Shell>
  else {
    const view = route[0] === 'create' ? 'create' : route[0] === 'library' ? 'library' : 'dashboard'
    page = <Shell route={route} active={active} search={search} onSearch={setSearch}><Library view={view} search={search} onSearch={setSearch} /></Shell>
  }

  return <ToastProvider>{page}</ToastProvider>
}
