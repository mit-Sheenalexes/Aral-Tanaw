import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { ErrorNote, Icon, Link, Loading, fmtDate, Logo } from '../ui.jsx'

// The data comes from certificate.php, which only answers once every lesson is completed.
export default function Certificate({ id }) {
  const [cert, setCert] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get(`certificate.php?course_id=${id}`)
      .then((result) => {
        if (!result?.learner_name || !result.course_title || !result.instructor_name || !result.completed_at || !result.code) {
          throw new Error('Certificate details are incomplete.')
        }
        setCert(result)
      })
      .catch((e) => setError(e.message))
  }, [id])

  if (error) {
    return (<><Link to={`/course/${id}`} className="back"><Icon name="left" size={16} /> Back to course</Link><ErrorNote>{error}</ErrorNote></>)
  }
  if (!cert) return <Loading />

  return (
    <>
      <div className="no-print cert-bar">
        <Link to={`/course/${id}`} className="back"><Icon name="left" size={16} /> Back to course</Link>
        <button className="btn" onClick={() => window.print()}><Icon name="print" size={16} /> Download / print PDF</button>
      </div>
      <div className="cert-wrap">
        <article className="cert">
          <div className="cert-frame">
            <Logo size={34} />
            <p className="cert-kicker">Certificate of Completion</p>
            <p className="muted">This certifies that</p>
            <h1 className="cert-name">{cert.learner_name}</h1>
            <p className="muted">has completed all {cert.lessons} lessons of</p>
            <h2 className="cert-course">{cert.course_title}</h2>
            <div className="cert-foot">
              <div><b>{fmtDate(cert.completed_at)}</b><small>Date completed</small></div>
              <span className="seal"><Icon name="award" size={34} /></span>
              <div><b>{cert.instructor_name}</b><small>Instructor</small></div>
            </div>
            <p className="cert-code">Certificate no. {cert.code}</p>
          </div>
        </article>
      </div>
    </>
  )
}
