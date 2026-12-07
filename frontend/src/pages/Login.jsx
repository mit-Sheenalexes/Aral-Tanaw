import { useState } from 'react'
import { Icon, Logo } from '../ui.jsx'

const DEMOS = [
  { label: 'Learner', name: 'Ana Dela Cruz', email: 'ana.learner@tcc.edu.ph', note: '2 courses, partly done' },
  { label: 'Learner', name: 'Carla Mendoza', email: 'carla.learner@tcc.edu.ph', note: 'brand new' },
  { label: 'Instructor', name: 'Maria Santos', email: 'maria.instructor@tcc.edu.ph', note: '2 published courses' },
]

export default function Login({ onLogin, demo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e, em = email, pw = password) {
    e?.preventDefault()
    setError('')
    if (!em.trim() || !pw) { setError('Enter your email and password.'); return }
    setBusy(true)
    try { await onLogin(em, pw) }
    catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <div className="login">
      <section className="login-hero no-print">
        <Logo size={36} />
        <h1>Watch in order.<br />Finish what you start.</h1>
        <p>Lessons unlock one by one, your progress is saved for you, and a certificate waits at the end of every course.</p>
        <ul className="hero-points">
          <li><Icon name="lock" /> Lessons unlock in sequence</li>
          <li><Icon name="check" /> Progress tracked per lesson</li>
          <li><Icon name="award" /> Certificate when you finish</li>
        </ul>
      </section>

      <section className="login-card">
        <h2>Log in</h2>
        <p className="muted">Use your TCC account.</p>
        <form onSubmit={submit} noValidate>
          <label className="field">Email
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@tcc.edu.ph" autoFocus />
          </label>
          <label className="field">Password
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>

        <div className="demo-accts">
          <p className="muted small">Sample accounts (password: <code>password</code>)</p>
          {DEMOS.map((d) => (
            <button key={d.email} type="button" className="acct" onClick={() => submit(null, d.email, 'password')} disabled={busy}>
              <span className={`role-dot ${d.label.toLowerCase()}`}>{d.label[0]}</span>
              <span><b>{d.name}</b><small>{d.label} · {d.note}</small></span>
              <Icon name="right" size={16} />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
