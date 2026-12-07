import { Bar, Icon, Link, Ring } from '../ui.jsx'

// Hue picked from the course id so every card has a steady, distinct cover.
const HUES = [162, 28, 205, 340, 95, 265]

export function Cover({ course, children }) {
  const h = HUES[course.id % HUES.length]
  return (
    <div className="cover" style={{ '--h': h }}>
      <span className="cover-glyph" aria-hidden="true">{course.title.charAt(0)}</span>
      {children}
    </div>
  )
}

export default function CourseCard({ course, onEnroll, busy }) {
  const c = course
  return (
    <article className="card course">
      <Cover course={c}>
        <span className="cover-count"><Icon name="film" size={14} /> {c.lesson_count} lesson{c.lesson_count === 1 ? '' : 's'}</span>
      </Cover>
      <div className="card-body">
        <h3>{c.title}</h3>
        <p className="muted clamp">{c.description || 'No description yet.'}</p>
        <p className="small muted">By {c.instructor_name}</p>

        {c.enrolled ? (
          <>
            <div className="prog-row">
              <Bar percent={c.percent} />
              <span className="small">{c.done}/{c.total}</span>
            </div>
            <Link to={`/course/${c.id}`} className="btn block">
              {c.percent === 100 ? <><Icon name="award" /> View course</> : c.done > 0 ? <><Icon name="play" size={15} /> Continue</> : <><Icon name="play" size={15} /> Start</>}
            </Link>
          </>
        ) : (
          <button className="btn block" onClick={() => onEnroll(c)} disabled={busy}>
            {busy ? 'Enrolling…' : 'Enroll'}
          </button>
        )}
      </div>
    </article>
  )
}

export function ProgressCard({ course }) {
  const c = course
  return (
    <Link to={`/course/${c.id}`} className="card row-card">
      <Ring percent={c.percent} size={64} />
      <div className="row-card-body">
        <h3>{c.title}</h3>
        <p className="muted small">{c.done} of {c.total} lessons · {c.instructor_name}</p>
        <Bar percent={c.percent} />
      </div>
      <Icon name="right" className="chev" />
    </Link>
  )
}
