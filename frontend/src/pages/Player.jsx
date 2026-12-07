import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Empty, ErrorNote, Icon, Link, Loading, Pill, Ring, useToast } from '../ui.jsx'

function embedUrl(link = '') {
  try {
    const u = new URL(link)
    let id = ''
    if (u.hostname.includes('youtu.be')) id = u.pathname.slice(1)
    else if (u.hostname.includes('youtube.com')) id = u.searchParams.get('v') || u.pathname.split('/').pop()
    return /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null
  } catch { return null }
}

async function loadLessons(courseId) {
  const response = await api.get(`lessons.php?course_id=${courseId}`)
  if (!Array.isArray(response?.items)) throw new Error('The lessons API returned an invalid response.')
  return response.items
}

export default function Player({ id }) {
  const [course, setCourse] = useState(null)
  const [lessons, setLessons] = useState(null)
  const [sel, setSel] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const load = useCallback(async (keepSel) => {
    try {
      setError('')
      const [c, items] = await Promise.all([api.get(`courses.php?id=${id}`), loadLessons(id)])
      setCourse(c); setLessons(items)
      if (!keepSel) {
        const next = items.find((x) => !x.locked && x.status !== 'completed') || items[items.length - 1]
        setSel(next?.id ?? null)
      }
    } catch (e) { setError(e.message) }
  }, [id])
  useEffect(() => { load() }, [load])

  async function setStatus(lesson, status) {
    setBusy(true)
    try {
      await api.put(`progress.php?lesson_id=${lesson.id}`, { status })
      const l = await loadLessons(id)
      setLessons(l)
      setCourse(await api.get(`courses.php?id=${id}`))
      if (status === 'completed') {
        const nxt = l.find((x) => x.lesson_order > lesson.lesson_order && !x.locked)
        toast(nxt ? 'Lesson done! Next one unlocked.' : 'Lesson done!')
        if (nxt) setSel(nxt.id)
      }
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  async function open(l) {
    if (l.locked) return
    setSel(l.id)
    if (l.status === 'not_started') {
      try { await api.put(`progress.php?lesson_id=${l.id}`, { status: 'in_progress' }); load(true) }
      catch (e) { setError(e.message) }
    }
  }

  async function enroll() {
    setBusy(true)
    try { await api.post('enrollments.php', { course_id: id }); toast('Enrolled!'); load() }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  if (error && !course) {
    return (<><Link to="/learning" className="back"><Icon name="left" size={16} /> My learning</Link><ErrorNote>{error}</ErrorNote></>)
  }
  if (!course || !lessons) return <Loading />

  const current = lessons.find((l) => l.id === sel)
  const total = lessons.length
  const done = lessons.filter((l) => l.status === 'completed').length
  const percent = total ? Math.round((100 * done) / total) : 0
  const complete = total > 0 && done === total
  const embed = current && !current.locked ? embedUrl(current.video_link) : null

  return (
    <>
      <Link to="/learning" className="back"><Icon name="left" size={16} /> My learning</Link>
      <div className="page-head">
        <div>
          <h1>{course.title}</h1>
          <p className="muted">By {course.instructor_name}</p>
        </div>
        {course.enrolled && (
          <div className="head-prog">
            <Ring percent={percent} size={60} />
            <span className="small"><b>{done}</b> of {total}<br />lessons done</span>
          </div>
        )}
      </div>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>

      {!course.enrolled && (
        <div className="note info">
          <span>You're not enrolled yet. Enroll to unlock the first lesson.</span>
          <button className="btn sm" onClick={enroll} disabled={busy}>Enroll</button>
        </div>
      )}
      {complete && (
        <div className="banner">
          <Icon name="award" size={28} />
          <div><b>Course complete!</b><p>You finished all {total} lessons. Your certificate is ready.</p></div>
          <Link to={`/course/${id}/certificate`} className="btn light">Get certificate</Link>
        </div>
      )}

      {total === 0 ? <Empty icon="film" title="No lessons yet">The instructor hasn't added lessons to this course.</Empty> : (
        <div className="player">
          <section className="stage">
            <div className="video">
              {embed ? (
                <iframe src={embed} title={current.title} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
              ) : (
                <div className="video-ph">
                  <span className="play-ic"><Icon name={current?.locked ? 'lock' : 'play'} size={30} /></span>
                  <p>{current?.locked ? 'Locked' : current ? 'Video opens in a new tab' : 'Select a lesson'}</p>
                </div>
              )}
            </div>
            {current && (
              <div className="stage-info">
                <div className="stage-title">
                  <div>
                    <small className="muted">Lesson {current.lesson_order}</small>
                    <h2>{current.title}</h2>
                  </div>
                  <Pill status={current.status} />
                </div>
                {current.locked ? (
                  <p className="muted"><Icon name="lock" size={15} /> {course.enrolled ? 'Finish the previous lesson to unlock this one.' : 'Enroll to start this course.'}</p>
                ) : (
                  <div className="actions-row">
                    {!embed && (
                      <a className="btn ghost" href={current.video_link} target="_blank" rel="noopener noreferrer">
                        <Icon name="ext" size={16} /> Watch video
                      </a>
                    )}
                    {current.status === 'completed' ? (
                      <span className="done-tag"><Icon name="check" size={16} /> Completed</span>
                    ) : (
                      <button className="btn" onClick={() => setStatus(current, 'completed')} disabled={busy}>
                        <Icon name="check" size={16} /> {busy ? 'Saving…' : 'Mark as done'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <aside className="path card" aria-label="Lessons">
            <h3>Course path</h3>
            <ol>
              {lessons.map((l) => (
                <li key={l.id} className={`step ${l.status} ${l.locked ? 'locked' : ''} ${l.id === sel ? 'sel' : ''}`}>
                  <button onClick={() => open(l)} disabled={l.locked} aria-current={l.id === sel}>
                    <span className="node">
                      {l.status === 'completed' ? <Icon name="check" size={15} /> : l.locked ? <Icon name="lock" size={13} /> : l.lesson_order}
                    </span>
                    <span className="step-t"><b>{l.title}</b><small>{l.locked ? 'Locked' : l.status === 'completed' ? 'Completed' : l.status === 'in_progress' ? 'In progress' : 'Ready'}</small></span>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </>
  )
}
