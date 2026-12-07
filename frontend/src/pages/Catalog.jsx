import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Empty, ErrorNote, Loading, Pagination, SearchBox, useDebounced, useToast, go } from '../ui.jsx'
import CourseCard from './CourseCard.jsx'

export const PER_PAGE = 12

export default function Catalog() {
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      setError('')
      const result = await api.get(`courses.php?q=${encodeURIComponent(dq)}&page=${page}&per_page=${PER_PAGE}`)
      if (!Array.isArray(result?.items)) throw new Error('The courses API returned an invalid response.')
      setData(result)
    } catch (e) { setError(e.message) }
  }, [dq, page])
  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [dq])

  async function enroll(c) {
    setBusyId(c.id)
    try {
      await api.post('enrollments.php', { course_id: c.id })
      toast(`Enrolled in ${c.title}`)
      go(`/course/${c.id}`)
    } catch (e) { setError(e.message); load() }
    finally { setBusyId(null) }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Browse courses</h1>
          <p className="muted">Published courses from TCC instructors.</p>
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Search courses…" />
      </div>
      <ErrorNote onClose={() => setError('')}>{error}</ErrorNote>
      {!data && !error ? <Loading /> : data && (
        data.items.length === 0 ? (
          <Empty icon="search" title={dq ? 'No courses match your search' : 'No published courses yet'}>
            {dq ? 'Try a different word.' : 'Check back soon.'}
          </Empty>
        ) : (
          <>
            <div className="grid">
              {data.items.map((c) => <CourseCard key={c.id} course={c} onEnroll={enroll} busy={busyId === c.id} />)}
            </div>
            <Pagination page={data.page} total={data.total} perPage={data.per_page} onPage={setPage} />
          </>
        )
      )}
    </>
  )
}
