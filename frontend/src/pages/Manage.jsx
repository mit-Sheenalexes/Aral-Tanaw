import { Fragment, useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Bar, Confirm, Empty, ErrorNote, Icon, Link, Loading, Modal, Pill, fmtDate, go, useToast } from '../ui.jsx'
import { CourseForm } from './Courses.jsx'

export default function Manage({ id }) {
  const [course, setCourse] = useState(null)
  const [tab, setTab] = useState('lessons')
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  const toast = useToast()

  const load = useCallback(async () => {
    try { setError(''); setCourse(await api.get(`courses.php?id=${id}`)) }
    catch (e) { setError(e.message) }
  }, [id])
  useEffect(() => { load() }, [load])

  if (error && !course) return (<><Link to="/courses" className="back"><Icon name="left" size={16} /> My courses</Link><ErrorNote>{error}</ErrorNote></>)
  if (!course) return <Loading />

  async function removeCourse() {
    try { await api.del(`courses.php?id=${id}`); toast('Course deleted'); go('/courses') }
    catch (e) { setError(e.message); setDel(false) }
  }

  return (
    <>
      <Link to="/courses" className="back"><Icon name="left" size={16} /> My courses</Link>
      <div className="page-head">
        <div>
          <h1>{course.title} <Pill status={course.status} /></h1>
          <p className="muted">{course.description || 'No description.'}</p>
        </div>
        <div className="actions-row">
          <button className="btn ghost" onClick={() => setEdit(true)}><Icon name="edit" size={16} /> Edit</button>
          <button className="btn ghost danger" onClick={() => setDel(true)}><Icon name="trash" size={16} /> Delete</button>
        </div>
      </div>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'lessons'} className={tab === 'lessons' ? 'on' : ''} onClick={() => setTab('lessons')}>
          <Icon name="film" size={16} /> Lessons <span className="count">{course.lesson_count}</span>
        </button>
        <button role="tab" aria-selected={tab === 'learners'} className={tab === 'learners' ? 'on' : ''} onClick={() => setTab('learners')}>
          <Icon name="users" size={16} /> Learners <span className="count">{course.learner_count}</span>
        </button>
      </div>

      {tab === 'lessons' ? <Lessons courseId={id} onChange={load} /> : <Learners courseId={id} />}

      {edit && <CourseForm initial={course} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); toast('Course updated'); load() }} />}
      {del && <Confirm title="Delete course?" onConfirm={removeCourse} onClose={() => setDel(false)}>
        "{course.title}" and all its lessons, enrollments and progress records will be permanently removed.
      </Confirm>}
    </>
  )
}

/* ---------------- Lessons CRUD ---------------- */
function Lessons({ courseId, onChange }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    try { setError(''); setItems((await api.get(`lessons.php?course_id=${courseId}`)).items) }
    catch (e) { setError(e.message) }
  }, [courseId])
  useEffect(() => { load() }, [load])

  const nextOrder = items?.length ? Math.max(...items.map((l) => l.lesson_order)) + 1 : 1
  const refresh = () => { load(); onChange() }

  async function remove() {
    try { await api.del(`lessons.php?id=${del.id}`); toast('Lesson deleted'); setDel(null); refresh() }
    catch (e) { setError(e.message); setDel(null) }
  }

  return (
    <>
      <div className="section-head">
        <p className="muted">Learners watch lessons in this order. Each lesson unlocks when the one before it is done.</p>
        <button className="btn" onClick={() => setForm({ lesson_order: nextOrder })}><Icon name="plus" size={16} /> Add lesson</button>
      </div>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>
      {!items ? <Loading /> : items.length === 0 ? (
        <Empty icon="film" title="No lessons yet">Add your first lesson with a video link.</Empty>
      ) : (
        <ol className="lessons">
          {items.map((l) => (
            <li key={l.id} className="card lesson-row">
              <span className="node">{l.lesson_order}</span>
              <div className="lesson-main">
                <b>{l.title}</b>
                <a className="small link-url" href={l.video_link} target="_blank" rel="noopener noreferrer">{l.video_link}</a>
              </div>
              <button className="icon-btn" onClick={() => setForm(l)} aria-label={`Edit ${l.title}`}><Icon name="edit" size={16} /></button>
              <button className="icon-btn danger" onClick={() => setDel(l)} aria-label={`Delete ${l.title}`}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ol>
      )}
      {form && <LessonForm courseId={courseId} initial={form} onClose={() => setForm(null)}
        onSaved={() => { toast(form.id ? 'Lesson updated' : 'Lesson added'); setForm(null); refresh() }} />}
      {del && <Confirm title="Delete lesson?" onConfirm={remove} onClose={() => setDel(null)}>
        "{del.title}" and learners' progress on it will be removed.
      </Confirm>}
    </>
  )
}

function LessonForm({ courseId, initial, onSaved, onClose }) {
  const [f, setF] = useState({ title: '', video_link: '', ...initial })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const body = { title: f.title, video_link: f.video_link, lesson_order: Number(f.lesson_order) }
      if (initial.id) await api.put(`lessons.php?id=${initial.id}`, body)
      else await api.post('lessons.php', { ...body, course_id: courseId })
      onSaved()
    } catch (err) { setError(err.message); setBusy(false) }
  }
  return (
    <Modal title={initial.id ? 'Edit lesson' : 'Add lesson'} onClose={onClose}
      footer={<><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" form="lesson-form" disabled={busy}>{busy ? 'Saving…' : 'Save lesson'}</button></>}>
      <form id="lesson-form" onSubmit={submit} noValidate>
        <label className="field">Title
          <input value={f.title} onChange={set('title')} maxLength={150} autoFocus />
        </label>
        <label className="field">Video link
          <input type="url" value={f.video_link} onChange={set('video_link')} placeholder="https://www.youtube.com/watch?v=…" />
        </label>
        <label className="field">Position in course
          <input type="number" min="1" value={f.lesson_order} onChange={set('lesson_order')} />
          <small className="muted">1 is the first lesson. Two lessons can't share a position.</small>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}

/* ---------------- Learner progress (records CRUD) ---------------- */
const OPTS = [['not_started', 'Not started'], ['in_progress', 'In progress'], ['completed', 'Completed']]

function Learners({ courseId }) {
  const [rows, setRows] = useState(null)
  const [lessons, setLessons] = useState([])
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      setError('')
      const [p, l] = await Promise.all([api.get(`progress.php?course_id=${courseId}`), api.get(`lessons.php?course_id=${courseId}`)])
      setRows(p.items); setLessons(l.items)
    } catch (e) { setError(e.message) }
  }, [courseId])
  useEffect(() => { load() }, [load])

  const lessonOf = (id) => lessons.find((l) => l.id === id)

  async function setStatus(learner, lessonId, status) {
    try { await api.put(`progress.php?lesson_id=${lessonId}&learner_id=${learner.learner_id}`, { status }); toast('Progress updated'); load() }
    catch (e) { setError(e.message) }
  }
  async function reset(learner, lessonId) {
    try { await api.del(`progress.php?lesson_id=${lessonId}&learner_id=${learner.learner_id}`); toast('Record removed'); load() }
    catch (e) { setError(e.message) }
  }

  return (
    <>
      <p className="muted section-p">Completion is counted by the server from each learner's records. Click a learner to view or correct their records.</p>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>
      {!rows ? <Loading /> : rows.length === 0 ? (
        <Empty icon="users" title="No learners yet">Learners appear here after they enroll in this course.</Empty>
      ) : (
        <div className="table-wrap">
          <table className="tbl learners-tbl">
            <thead><tr><th>Learner</th><th>Progress</th><th className="num">Done</th><th>Last activity</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.learner_id}>
                  <tr className={open === r.learner_id ? 'open' : ''}>
                    <td data-l="Learner"><b>{r.full_name}</b><div className="muted small">{r.email}</div></td>
                    <td data-l="Progress"><div className="prog-row"><Bar percent={r.percent} /><span className="small">{r.percent}%</span></div></td>
                    <td data-l="Done" className="num">{r.done}/{r.total}</td>
                    <td data-l="Last activity">{fmtDate(r.last_activity)}</td>
                    <td className="t-actions">
                      {r.percent === 100 && <span className="pill ok"><Icon name="award" size={13} /> Certified</span>}
                      <button className="btn ghost sm" onClick={() => setOpen(open === r.learner_id ? null : r.learner_id)} aria-expanded={open === r.learner_id}>
                        Records <Icon name="down" size={15} className={open === r.learner_id ? 'flip' : ''} />
                      </button>
                    </td>
                  </tr>
                  {open === r.learner_id && (
                    <tr className="detail"><td colSpan={5}>
                      <ul className="recs">
                        {r.records.map((rc) => (
                          <li key={rc.lesson_id}>
                            <span className="muted">#{lessonOf(rc.lesson_id)?.lesson_order}</span>
                            <span className="rec-t">{lessonOf(rc.lesson_id)?.title}</span>
                            <select value={rc.status} onChange={(e) => setStatus(r, rc.lesson_id, e.target.value)} aria-label="Status">
                              {OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </select>
                            <button className="btn ghost sm danger" disabled={!rc.has_record} onClick={() => reset(r, rc.lesson_id)}>Delete record</button>
                          </li>
                        ))}
                      </ul>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
