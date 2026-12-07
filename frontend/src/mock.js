// In-browser demo backend. Mirrors database.sql sample data and the PHP rules
// (ownership, published-only, enroll-self, sequential unlock, certificate only at 100%).
// It exists only so the UI can be used before api/*.php is finished.
// Passwords for every demo account: "password"

const KEY = 'araltanaw-demo-v1'

const seed = () => ({
  seq: { user: 6, course: 4, lesson: 7, progress: 6 },
  users: [
    { id: 1, full_name: 'Maria Santos', email: 'maria.instructor@tcc.edu.ph', role: 'instructor' },
    { id: 2, full_name: 'Jose Reyes', email: 'jose.instructor@tcc.edu.ph', role: 'instructor' },
    { id: 3, full_name: 'Ana Dela Cruz', email: 'ana.learner@tcc.edu.ph', role: 'learner' },
    { id: 4, full_name: 'Ben Garcia', email: 'ben.learner@tcc.edu.ph', role: 'learner' },
    { id: 5, full_name: 'Carla Mendoza', email: 'carla.learner@tcc.edu.ph', role: 'learner' },
  ],
  courses: [
    { id: 1, title: 'Intro to PHP', description: 'Server-side basics: variables, forms, sessions.', instructor_id: 1, status: 'published', created_at: '2026-10-05' },
    { id: 2, title: 'MySQL Fundamentals', description: 'Tables, keys, joins, and basic queries.', instructor_id: 1, status: 'published', created_at: '2026-10-12' },
    { id: 3, title: 'Web Security Basics', description: 'Still being written. Learners must not see this.', instructor_id: 2, status: 'draft', created_at: '2026-10-20' },
  ],
  lessons: [
    { id: 1, course_id: 1, title: 'Setting up XAMPP', video_link: 'https://www.youtube.com/watch?v=sample-php-01', lesson_order: 1 },
    { id: 2, course_id: 1, title: 'Variables and Data Types', video_link: 'https://www.youtube.com/watch?v=sample-php-02', lesson_order: 2 },
    { id: 3, course_id: 1, title: 'Handling Forms', video_link: 'https://www.youtube.com/watch?v=sample-php-03', lesson_order: 3 },
    { id: 4, course_id: 2, title: 'What Is a Database?', video_link: 'https://www.youtube.com/watch?v=sample-sql-01', lesson_order: 1 },
    { id: 5, course_id: 2, title: 'Creating Tables', video_link: 'https://www.youtube.com/watch?v=sample-sql-02', lesson_order: 2 },
    { id: 6, course_id: 3, title: 'Password Hashing', video_link: 'https://www.youtube.com/watch?v=sample-sec-01', lesson_order: 1 },
  ],
  enrollments: [
    { learner_id: 3, course_id: 1 }, { learner_id: 3, course_id: 2 }, { learner_id: 4, course_id: 1 },
  ],
  progress: [
    { id: 1, learner_id: 3, lesson_id: 1, status: 'completed', updated_at: '2026-11-20T09:10:00' },
    { id: 2, learner_id: 3, lesson_id: 2, status: 'completed', updated_at: '2026-11-21T14:00:00' },
    { id: 3, learner_id: 3, lesson_id: 3, status: 'in_progress', updated_at: '2026-11-22T08:30:00' },
    { id: 4, learner_id: 4, lesson_id: 1, status: 'completed', updated_at: '2026-11-23T10:00:00' },
    { id: 5, learner_id: 4, lesson_id: 2, status: 'not_started', updated_at: '2026-11-23T10:05:00' },
  ],
  session: null,
})

let db = (() => {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* ignore */ }
  return seed()
})()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ } }

export function resetMock() {
  db = seed(); save()
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
const fail = (status, msg) => { throw new HttpError(status, msg) }
const now = () => new Date().toISOString().slice(0, 19)
const STATUSES = ['not_started', 'in_progress', 'completed']

function me() {
  const u = db.users.find((x) => x.id === db.session)
  if (!u) fail(401, 'Please log in first.')
  return u
}
const need = (u, role) => { if (u.role !== role) fail(403, `Only ${role}s can do this.`) }
const lessonsOf = (cid) => db.lessons.filter((l) => l.course_id === cid).sort((a, b) => a.lesson_order - b.lesson_order)
const rec = (learner, lesson) => db.progress.find((p) => p.learner_id === learner && p.lesson_id === lesson)
const statusOf = (learner, lesson) => rec(learner, lesson)?.status || 'not_started'
const isEnrolled = (learner, cid) => db.enrollments.some((e) => e.learner_id === learner && e.course_id === cid)

function stats(learner, cid) {
  const ls = lessonsOf(cid)
  const done = ls.filter((l) => statusOf(learner, l.id) === 'completed').length
  return { done, total: ls.length, percent: ls.length ? Math.round((100 * done) / ls.length) : 0 }
}

function courseRow(c, u) {
  const row = {
    ...c,
    instructor_name: db.users.find((x) => x.id === c.instructor_id)?.full_name,
    lesson_count: lessonsOf(c.id).length,
  }
  if (u.role === 'instructor') {
    const learners = db.enrollments.filter((e) => e.course_id === c.id)
    row.learner_count = learners.length
    row.avg_percent = learners.length
      ? Math.round(learners.reduce((s, e) => s + stats(e.learner_id, c.id).percent, 0) / learners.length) : 0
  } else {
    row.enrolled = isEnrolled(u.id, c.id)
    Object.assign(row, stats(u.id, c.id))
  }
  return row
}

function ownCourse(u, id) {
  const c = db.courses.find((x) => x.id === id)
  if (!c) fail(404, 'Course not found.')
  if (c.instructor_id !== u.id) fail(403, 'You can only manage your own courses.')
  return c
}

function validCourse(b) {
  const title = String(b.title ?? '').trim()
  if (!title || title.length > 150) fail(422, 'Title is required (max 150 characters).')
  if (!['draft', 'published'].includes(b.status || 'draft')) fail(422, 'Status must be draft or published.')
  return { title, description: String(b.description ?? '').trim(), status: b.status || 'draft' }
}

function lessonsFor(u, cid) {
  const c = db.courses.find((x) => x.id === cid)
  if (!c) fail(404, 'Course not found.')
  if (u.role === 'instructor') {
    ownCourse(u, cid)
    return lessonsOf(cid)
  }
  if (c.status !== 'published') fail(404, 'Course not found.')
  const enrolled = isEnrolled(u.id, cid)
  let blocked = false
  return lessonsOf(cid).map((l) => {
    const status = enrolled ? statusOf(u.id, l.id) : 'not_started'
    const locked = !enrolled || blocked
    if (status !== 'completed') blocked = true
    const out = { id: l.id, course_id: l.course_id, title: l.title, lesson_order: l.lesson_order, status, locked }
    if (!locked) out.video_link = l.video_link
    return out
  })
}

export function handle(method, path, body) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const out = route(method, path, body)
        save()
        resolve(JSON.parse(JSON.stringify(out)))
      } catch (e) { reject(e) }
    }, 120)
  })
}

function route(method, path, body) {
  const [file, qs = ''] = path.split('?')
  const q = Object.fromEntries(new URLSearchParams(qs))
  const num = (k) => (q[k] !== undefined ? Number(q[k]) : null)

  // ---------- auth ----------
  if (file === 'auth.php') {
    if (method === 'GET') return { user: me() }
    if (method === 'DELETE') { db.session = null; return { ok: true } }
    if (method === 'POST') {
      const u = db.users.find((x) => x.email.toLowerCase() === String(body.email || '').trim().toLowerCase())
      if (!u || body.password !== 'password') fail(401, 'Wrong email or password.')
      db.session = u.id
      return { user: u }
    }
  }

  const u = me()

  // ---------- courses ----------
  if (file === 'courses.php') {
    const id = num('id')
    if (method === 'GET') {
      if (id) {
        const c = db.courses.find((x) => x.id === id)
        if (!c || (u.role === 'learner' && c.status !== 'published')) fail(404, 'Course not found.')
        if (u.role === 'instructor') ownCourse(u, id)
        return courseRow(c, u)
      }
      let items = db.courses.filter((c) => (u.role === 'instructor' ? c.instructor_id === u.id : c.status === 'published'))
      if (u.role === 'learner' && q.scope === 'mine') items = items.filter((c) => isEnrolled(u.id, c.id))
      if (q.status && u.role === 'instructor') items = items.filter((c) => c.status === q.status)
      if (q.q) {
        const s = q.q.toLowerCase()
        items = items.filter((c) => c.title.toLowerCase().includes(s) || (c.description || '').toLowerCase().includes(s))
      }
      items = items.sort((a, b) => b.id - a.id)
      const per = Number(q.per_page) || 12
      const page = Math.max(1, Number(q.page) || 1)
      return { items: items.slice((page - 1) * per, page * per).map((c) => courseRow(c, u)), total: items.length, page, per_page: per }
    }
    need(u, 'instructor')
    if (method === 'POST') {
      const c = { id: db.seq.course++, ...validCourse(body), instructor_id: u.id, created_at: now().slice(0, 10) }
      db.courses.push(c)
      return courseRow(c, u)
    }
    if (method === 'PUT') {
      const c = ownCourse(u, id)
      Object.assign(c, validCourse({ ...c, ...body }))
      return courseRow(c, u)
    }
    if (method === 'DELETE') {
      const c = ownCourse(u, id)
      const lids = lessonsOf(c.id).map((l) => l.id)
      db.courses = db.courses.filter((x) => x.id !== c.id)
      db.lessons = db.lessons.filter((l) => l.course_id !== c.id)
      db.enrollments = db.enrollments.filter((e) => e.course_id !== c.id)
      db.progress = db.progress.filter((p) => !lids.includes(p.lesson_id))
      return { ok: true }
    }
  }

  // ---------- lessons ----------
  if (file === 'lessons.php') {
    if (method === 'GET') return { items: lessonsFor(u, num('course_id')) }
    need(u, 'instructor')
    const check = (b, cid, selfId) => {
      const title = String(b.title ?? '').trim()
      const link = String(b.video_link ?? '').trim()
      const order = Number(b.lesson_order)
      if (!title || title.length > 150) fail(422, 'Lesson title is required (max 150 characters).')
      if (!/^https?:\/\//i.test(link)) fail(422, 'Video link must start with http:// or https://')
      if (!Number.isInteger(order) || order < 1) fail(422, 'Order must be a whole number, 1 or higher.')
      if (db.lessons.some((l) => l.course_id === cid && l.lesson_order === order && l.id !== selfId))
        fail(409, `Another lesson already uses position ${order} in this course.`)
      return { title, video_link: link, lesson_order: order }
    }
    if (method === 'POST') {
      const c = ownCourse(u, Number(body.course_id))
      const l = { id: db.seq.lesson++, course_id: c.id, ...check(body, c.id) }
      db.lessons.push(l)
      return l
    }
    const l = db.lessons.find((x) => x.id === num('id'))
    if (!l) fail(404, 'Lesson not found.')
    ownCourse(u, l.course_id)
    if (method === 'PUT') { Object.assign(l, check({ ...l, ...body }, l.course_id, l.id)); return l }
    if (method === 'DELETE') {
      db.lessons = db.lessons.filter((x) => x.id !== l.id)
      db.progress = db.progress.filter((p) => p.lesson_id !== l.id)
      return { ok: true }
    }
  }

  // ---------- enrollments ----------
  if (file === 'enrollments.php' && method === 'POST') {
    need(u, 'learner')
    const c = db.courses.find((x) => x.id === Number(body.course_id))
    if (!c || c.status !== 'published') fail(404, 'Course not found.')
    if (isEnrolled(u.id, c.id)) fail(409, 'You are already enrolled in this course.')
    db.enrollments.push({ learner_id: u.id, course_id: c.id })
    return { ok: true }
  }

  // ---------- progress ----------
  if (file === 'progress.php') {
    if (method === 'GET') {
      need(u, 'instructor')
      const cid = num('course_id')
      ownCourse(u, cid)
      const ls = lessonsOf(cid)
      return {
        items: db.enrollments.filter((e) => e.course_id === cid).map((e) => {
          const l = db.users.find((x) => x.id === e.learner_id)
          const records = ls.map((x) => ({
            lesson_id: x.id, status: statusOf(l.id, x.id), has_record: !!rec(l.id, x.id), updated_at: rec(l.id, x.id)?.updated_at || null,
          }))
          const last = records.map((r) => r.updated_at).filter(Boolean).sort().pop() || null
          return { learner_id: l.id, full_name: l.full_name, email: l.email, ...stats(l.id, cid), last_activity: last, records }
        }),
      }
    }
    const lessonId = num('lesson_id')
    const lesson = db.lessons.find((x) => x.id === lessonId)
    if (!lesson) fail(404, 'Lesson not found.')
    const status = body.status
    if (method !== 'DELETE' && !STATUSES.includes(status)) fail(422, 'Invalid status.')

    if (u.role === 'learner') {
      if (method !== 'PUT') fail(403, 'Learners can only update their own progress.')
      if (!isEnrolled(u.id, lesson.course_id)) fail(403, 'Enroll in this course first.')
      if (status === 'not_started') fail(422, 'You cannot reset a lesson. Ask your instructor.')
      const before = lessonsOf(lesson.course_id).filter((l) => l.lesson_order < lesson.lesson_order)
      if (before.some((l) => statusOf(u.id, l.id) !== 'completed')) fail(403, 'Locked: finish the previous lesson first.')
      const r = rec(u.id, lessonId)
      if (r?.status === 'completed') fail(409, 'This lesson is already completed.')
      if (r) { r.status = status; r.updated_at = now() }
      else db.progress.push({ id: db.seq.progress++, learner_id: u.id, lesson_id: lessonId, status, updated_at: now() })
      return { ok: true, status }
    }

    // instructor: full CRUD on learners' records, own courses only
    ownCourse(u, lesson.course_id)
    const lid = num('learner_id')
    if (!isEnrolled(lid, lesson.course_id)) fail(404, 'That learner is not enrolled in this course.')
    if (method === 'DELETE') {
      db.progress = db.progress.filter((p) => !(p.learner_id === lid && p.lesson_id === lessonId))
      return { ok: true }
    }
    const r = rec(lid, lessonId)
    if (r) { r.status = status; r.updated_at = now() }
    else db.progress.push({ id: db.seq.progress++, learner_id: lid, lesson_id: lessonId, status, updated_at: now() })
    return { ok: true }
  }

  // ---------- certificate ----------
  if (file === 'certificate.php' && method === 'GET') {
    need(u, 'learner')
    const cid = num('course_id')
    const c = db.courses.find((x) => x.id === cid)
    if (!c || !isEnrolled(u.id, cid)) fail(404, 'Course not found.')
    const s = stats(u.id, cid)
    if (!s.total || s.done < s.total) fail(403, `Finish all lessons first (${s.done} of ${s.total} done).`)
    const dates = lessonsOf(cid).map((l) => rec(u.id, l.id)?.updated_at).filter(Boolean).sort()
    return {
      learner_name: u.full_name,
      course_title: c.title,
      instructor_name: db.users.find((x) => x.id === c.instructor_id)?.full_name,
      lessons: s.total,
      completed_at: dates.pop(),
      code: `ARAL-${String(cid).padStart(3, '0')}-${String(u.id).padStart(3, '0')}-${s.total}${s.done}`,
    }
  }

  fail(404, 'Unknown endpoint.')
}
