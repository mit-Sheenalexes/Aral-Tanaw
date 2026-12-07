import { createContext, useCallback, useContext, useEffect, useState } from 'react'

/* ---------- tiny hash router ---------- */
export function useRoute() {
  const get = () => window.location.hash.replace(/^#/, '') || '/'
  const [path, setPath] = useState(get)
  useEffect(() => {
    const on = () => { setPath(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}
export const go = (to) => { window.location.hash = to }
export function Link({ to, className, children, ...rest }) {
  return <a href={`#${to}`} className={className} {...rest}>{children}</a>
}

/* ---------- icons ---------- */
const P = {
  lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  check: <path d="M20 6 9 17l-5-5" />,
  play: <polygon points="6 3 20 12 6 21 6 3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
  trash: <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  down: <path d="m6 9 6 6 6-6" />,
  award: <><circle cx="12" cy="8" r="6" /><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1" /></>,
  out: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  book: <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />,
  compass: <><circle cx="12" cy="12" r="10" /><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z" /></>,
  ext: <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />,
  print: <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  film: <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M7 3v18M17 3v18M2 12h20M2 7.5h5M2 16.5h5M17 7.5h5M17 16.5h5" /></>,
  alert: <><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></>,
}
export function Icon({ name, size = 18, className = '' }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  )
}

/* ---------- logo ---------- */
export function Logo({ size = 28 }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="var(--brand)" />
        <path d="M4 17c4-6 8-8.5 12-8.5S24 11 28 17c-4 6-8 8.5-12 8.5S8 23 4 17Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="m14 13.6 5 3.4-5 3.4Z" fill="var(--accent)" />
      </svg>
      <span className="logo-text">Aral<b>Tanaw</b></span>
    </span>
  )
}

/* ---------- progress ---------- */
export function Ring({ percent = 0, size = 56, stroke = 6, label = true }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--brand-soft)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={percent === 100 ? 'var(--accent)' : 'var(--brand)'}
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .5s ease' }} />
      </svg>
      {label && <span className="ring-num" style={{ fontSize: size * 0.27 }}>{percent}%</span>}
    </span>
  )
}
export function Bar({ percent = 0 }) {
  return (
    <span className="bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <span className={percent === 100 ? 'bar-fill full' : 'bar-fill'} style={{ width: `${percent}%` }} />
    </span>
  )
}

const STATUS = {
  not_started: ['Not started', 'pill'],
  in_progress: ['In progress', 'pill warn'],
  completed: ['Completed', 'pill ok'],
  draft: ['Draft', 'pill'],
  published: ['Published', 'pill ok'],
}
export function Pill({ status }) {
  const [t, c] = STATUS[status] || [status, 'pill']
  return <span className={c}>{t}</span>
}

/* ---------- feedback ---------- */
export function ErrorNote({ children, onClose }) {
  if (!children) return null
  return (
    <div className="note error" role="alert">
      <Icon name="alert" /> <span>{children}</span>
      {onClose && <button className="icon-btn" onClick={onClose} aria-label="Dismiss"><Icon name="x" size={16} /></button>}
    </div>
  )
}
export function Empty({ icon = 'book', title, children }) {
  return (
    <div className="empty">
      <span className="empty-ic"><Icon name={icon} size={26} /></span>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
    </div>
  )
}
export function Loading({ children = 'Loading…' }) {
  return <p className="muted loading"><span className="spinner" /> {children}</p>
}

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [list, setList] = useState([])
  const push = useCallback((msg, kind = 'ok') => {
    const id = Math.random()
    setList((l) => [...l, { id, msg, kind }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- modal & confirm ---------- */
export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}
export function Confirm({ title, children, confirmText = 'Delete', busy, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} footer={
      <>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn danger-solid" onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : confirmText}</button>
      </>}>
      <p>{children}</p>
    </Modal>
  )
}

/* ---------- list helpers ---------- */
export function SearchBox({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search">
      <Icon name="search" size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  )
}
export function Pagination({ page, total, perPage, onPage }) {
  const pages = Math.ceil(total / perPage)
  if (pages <= 1) return null
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="btn ghost sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon name="left" size={16} /> Prev</button>
      <span className="muted">Page {page} of {pages} · {total} items</span>
      <button className="btn ghost sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next <Icon name="right" size={16} /></button>
    </nav>
  )
}
export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—')
