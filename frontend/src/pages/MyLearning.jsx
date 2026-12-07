import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Empty, ErrorNote, Link, Loading, Pagination, SearchBox, useDebounced } from '../ui.jsx'
import { ProgressCard } from './CourseCard.jsx'

const PER_PAGE = 12

export default function MyLearning() {
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      setData(await api.get(`courses.php?scope=mine&q=${encodeURIComponent(dq)}&page=${page}&per_page=${PER_PAGE}`))
    } catch (e) { setError(e.message) }
  }, [dq, page])
  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [dq])

  const items = data?.items || []
  const finished = items.filter((c) => c.percent === 100).length
  const resume = items.find((c) => c.percent < 100 && c.done > 0) || items.find((c) => c.percent < 100)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My learning</h1>
          <p className="muted">Pick up where you left off.</p>
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Search my courses…" />
      </div>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>
      {!data && !error ? <Loading /> : data && (
        data.total === 0 && !dq ? (
          <Empty icon="compass" title="You haven't enrolled in anything yet">
            <Link to="/catalog" className="btn">Browse courses</Link>
          </Empty>
        ) : (
          <>
            {!dq && resume && (
              <Link to={`/course/${resume.id}`} className="resume">
                <div>
                  <small>Continue learning</small>
                  <h2>{resume.title}</h2>
                  <p>{resume.done} of {resume.total} lessons done</p>
                </div>
                <span className="btn light">{resume.done ? 'Resume' : 'Start'}</span>
              </Link>
            )}
            <div className="stats">
              <div><b>{data.total}</b><span>Enrolled</span></div>
              <div><b>{finished}</b><span>Completed</span></div>
              <div><b>{data.total - finished}</b><span>In progress</span></div>
            </div>
            {items.length === 0 ? <Empty icon="search" title="No matches">Try a different word.</Empty> : (
              <div className="stack">
                {items.map((c) => <ProgressCard key={c.id} course={c} />)}
              </div>
            )}
            <Pagination page={data.page} total={data.total} perPage={data.per_page} onPage={setPage} />
          </>
        )
      )}
    </>
  )
}
