import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api.js'
import { Link, Icon, Logo, Loading, ToastProvider, go, useRoute } from './ui.jsx'
import Login from './pages/Login.jsx'
import Catalog from './pages/Catalog.jsx'
import MyLearning from './pages/MyLearning.jsx'
import Player from './pages/Player.jsx'
import Certificate from './pages/Certificate.jsx'
import Courses from './pages/Courses.jsx'
import Manage from './pages/Manage.jsx'

// Flow on every page: React component -> api.js -> /api/<file>.php -> MySQL

const Auth = createContext(null)
export const useAuth = () => useContext(Auth)

const isStaging = window.location.hostname.includes('-dev.')

const NAV = {
  learner: [
    { to: '/learning', label: 'My learning', icon: 'book' },
    { to: '/catalog', label: 'Browse', icon: 'compass' },
  ],
  instructor: [{ to: '/courses', label: 'My courses', icon: 'film' }],
}

export default function App() {
  const route = useRoute()
  const [user, setUser] = useState(undefined) // undefined = still checking
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    api.get('auth.php')
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setDemo(api.isDemo()))
  }, [])

  const login = async (email, password) => {
    const r = await api.post('auth.php', { email, password })
    setUser(r.user)
    setDemo(api.isDemo())
    go(r.user.role === 'instructor' ? '/courses' : '/learning')
  }
  const logout = async () => {
    try { await api.del('auth.php') } catch { /* session already gone */ }
    setUser(null)
    go('/login')
  }

  if (user === undefined) return <div className="boot"><Logo size={40} /><Loading>Starting…</Loading></div>

  const body = !user ? <Login onLogin={login} demo={demo} /> : <Routes route={route} user={user} />

  return (
    <Auth.Provider value={{ user, logout }}>
      <ToastProvider>
        {isStaging && <div className="staging">STAGING: this is your dev branch, not the released version</div>}
        {demo && (
          <div className="demo">
            Demo mode: no PHP API found, so this runs on sample data in your browser.{' '}
            <button className="link" onClick={() => { api.resetDemo(); location.reload() }}>Reset sample data</button>
          </div>
        )}
        {user && <Shell user={user} route={route} onLogout={logout}>{body}</Shell>}
        {!user && body}
      </ToastProvider>
    </Auth.Provider>
  )
}

function Shell({ user, route, onLogout, children }) {
  const nav = NAV[user.role]
  const active = (to) => route === to || route.startsWith(to + '/') ||
    (to === '/learning' && route.startsWith('/course/')) || (to === '/courses' && route.startsWith('/manage/'))
  return (
    <div className="shell">
      <header className="top no-print">
        <div className="top-in">
          <Link to="/" className="brand"><Logo /></Link>
          <nav className="nav" aria-label="Main">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={active(n.to) ? 'nav-a on' : 'nav-a'}>
                <Icon name={n.icon} size={17} /><span>{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="who">
            <span className="avatar" aria-hidden="true">{user.full_name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
            <span className="who-t"><b>{user.full_name}</b><small>{user.role}</small></span>
            <button className="icon-btn" onClick={onLogout} aria-label="Log out" title="Log out"><Icon name="out" /></button>
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  )
}

function Routes({ route, user }) {
  const instructor = user.role === 'instructor'
  const seg = route.split('/').filter(Boolean)

  // role-based page guard (the PHP API enforces this too, this only keeps the UI tidy)
  if (seg[0] === 'login' || seg.length === 0) { go(instructor ? '/courses' : '/learning'); return null }
  if (instructor) {
    if (seg[0] === 'courses') return <Courses />
    if (seg[0] === 'manage' && seg[1]) return <Manage id={Number(seg[1])} />
  } else {
    if (seg[0] === 'learning') return <MyLearning />
    if (seg[0] === 'catalog') return <Catalog />
    if (seg[0] === 'course' && seg[1] && seg[2] === 'certificate') return <Certificate id={Number(seg[1])} />
    if (seg[0] === 'course' && seg[1]) return <Player id={Number(seg[1])} />
  }
  return (
    <div className="empty"><h3>Page not found</h3>
      <p><Link to="/" className="btn">Go home</Link></p></div>
  )
}
