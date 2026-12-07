import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Bar, Confirm, Empty, ErrorNote, Icon, Link, Loading, Modal, Pagination, Pill, SearchBox, useDebounced, useToast } from '../ui.jsx'

const PER_PAGE = 12

export function CourseForm({ initial, onSaved, onClose }) {
  const [f, setF] = useState({ title: '', description: '', status: 'draft', ...initial })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!f.title.trim()) { setError('Title is required.'); return }
    setBusy(true)
    try {
      const body = { title: f.title, description: f.description, status: f.status }
      const saved = initial?.id ? await api.put(`courses.php?id=${initial.id}`, body) : await api.post('courses.php', body)
      onSaved(saved)
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <Modal title={initial?.id ? 'Edit course' : 'New course'} onClose={onClose}
      footer={<><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" form="course-form" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button></>}>
      <form id="course-form" onSubmit={submit} noValidate>
        <label className="field">Title
          <input value={f.title} onChange={set('title')} maxLength={150} autoFocus placeholder="e.g. Intro to PHP" />
        </label>
        <label className="field">Description
          <textarea rows={3} value={f.description || ''} onChange={set('description')} placeholder="What will learners get out of this course?" />
        </label>
        <label className="field">Status
          <select value={f.status} onChange={set('status')}>
            <option value="draft">Draft: only you can see it</option>
            <option value="published">Published: learners can enroll</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}

export default function Courses() {
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [all, setAll] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      setError('')
      const [d, a] = await Promise.all([
        api.get(`courses.php?q=${encodeURIComponent(dq)}&status=${status}&page=${page}&per_page=${PER_PAGE}`),
        api.get('courses.php?per_page=200'),
      ])
      setData(d); setAll(a.items)
    } catch (e) { setError(e.message) }
  }, [dq, status, page])
  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [dq, status])

  async function remove() {
    setBusy(true)
    try { await api.del(`courses.php?id=${del.id}`); toast('Course deleted'); setDel(null); load() }
    catch (e) { setError(e.message); setDel(null) }
    finally { setBusy(false) }
  }
  async function toggle(c) {
    try {
      await api.put(`courses.php?id=${c.id}`, { status: c.status === 'published' ? 'draft' : 'published' })
      toast(c.status === 'published' ? 'Moved to draft' : 'Course published')
      load()
    } catch (e) { setError(e.message) }
  }

  const learners = all ? all.reduce((s, c) => s + c.learner_count, 0) : 0
  const withLearners = all ? all.filter((c) => c.learner_count > 0) : []
  const avg = withLearners.length ? Math.round(withLearners.reduce((s, c) => s + c.avg_percent, 0) / withLearners.length) : 0

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My courses</h1>
          <p className="muted">Courses you own and how your learners are doing.</p>
        </div>
        <button className="btn" onClick={() => setForm({})}><Icon name="plus" size={16} /> New course</button>
      </div>

      {all && (
        <div className="stats four">
          <div><b>{all.length}</b><span>Courses</span></div>
          <div><b>{all.filter((c) => c.status === 'published').length}</b><span>Published</span></div>
          <div><b>{learners}</b><span>Enrollments</span></div>
          <div><b>{avg}%</b><span>Avg. completion</span></div>
        </div>
      )}

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search my courses…" />
        <div className="seg" role="group" aria-label="Filter by status">
          {[['', 'All'], ['published', 'Published'], ['draft', 'Draft']].map(([v, l]) => (
            <button key={v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>{l}</button>
          ))}
        </div>
      </div>

      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>
      {!data && !error ? <Loading /> : data && (
        data.items.length === 0 ? (
          <Empty icon="film" title={dq || status ? 'No courses match' : 'No courses yet'}>
            {dq || status ? 'Clear the search or filter.' : 'Create your first course to start adding lessons.'}
          </Empty>
        ) : (
          <>
            <div className="table-wrap">
              <table className="tbl courses-tbl">
                <thead><tr><th>Course</th><th>Status</th><th className="num">Lessons</th><th className="num">Learners</th><th>Avg. progress</th><th /></tr></thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id}>
                      <td data-l="Course">
                        <Link to={`/manage/${c.id}`} className="t-title">{c.title}</Link>
                        <div className="muted small clamp">{c.description}</div>
                      </td>
                      <td data-l="Status"><Pill status={c.status} /></td>
                      <td data-l="Lessons" className="num">{c.lesson_count}</td>
                      <td data-l="Learners" className="num">{c.learner_count}</td>
                      <td data-l="Avg. progress"><div className="prog-row"><Bar percent={c.avg_percent} /><span className="small">{c.avg_percent}%</span></div></td>
                      <td className="t-actions">
                        <Link to={`/manage/${c.id}`} className="btn ghost sm">Manage</Link>
                        <button className="btn ghost sm" onClick={() => toggle(c)}>{c.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                        <button className="icon-btn" onClick={() => setForm(c)} aria-label={`Edit ${c.title}`}><Icon name="edit" size={16} /></button>
                        <button className="icon-btn danger" onClick={() => setDel(c)} aria-label={`Delete ${c.title}`}><Icon name="trash" size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} total={data.total} perPage={data.per_page} onPage={setPage} />
          </>
        )
      )}

      {form && <CourseForm initial={form.id ? form : null} onClose={() => setForm(null)}
        onSaved={(c) => { toast(form.id ? 'Course updated' : 'Course created'); setForm(null); load() }} />}
      {del && <Confirm title="Delete course?" busy={busy} onConfirm={remove} onClose={() => setDel(null)}>
        "{del.title}" and all its lessons, enrollments and progress records will be permanently removed.
      </Confirm>}
    </>
  )
}
