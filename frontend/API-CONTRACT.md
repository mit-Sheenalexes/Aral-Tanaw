# API the AralTanaw UI expects (build these in `api/*.php`)

All responses are JSON. Errors: `{ "error": "message" }` with 401/403/404/409/422 (the UI shows `error` as-is).
Every endpoint must check the session role in PHP. `frontend/src/mock.js` is a working reference of each rule.

## API base URL

The frontend reads `VITE_API_BASE_URL` at build time. Leave it empty for a same-origin `/api` deployment; local Vite development proxies that path to the PHP server. For staging, set it to the API base including `/api` and without a trailing slash, for example `https://staging.example.edu/araltanaw/api`, before running `npm run build`.

If the staging API is on a different origin, configure it to allow the frontend origin and credentialed requests so PHP session cookies work. `VITE_` values are included in browser code; never put passwords or other secrets in them.

| File | Method | Who | Does |
| --- | --- | --- | --- |
| `auth.php` | GET | any | `{ user: {id, full_name, email, role} }` or 401 |
| | POST `{email, password}` | any | `password_verify`, start session, return `{ user }` |
| | DELETE | any | logout |
| `courses.php` | GET `?q=&status=&scope=mine&page=&per_page=` | both | `{ items, total, page, per_page }`. Instructor: own courses only. Learner: published only (`scope=mine` = enrolled). |
| | GET `?id=` | both | one course |
| | POST / PUT `?id=` / DELETE `?id=` | instructor, owner only | `{title, description, status}` |
| `lessons.php` | GET `?course_id=` | both | `{ items }`. **Learner rows add `status` and `locked`; omit `video_link` when locked.** |
| | POST / PUT `?id=` / DELETE `?id=` | instructor, owner only | `{course_id, title, video_link, lesson_order}`; duplicate order -> 409 |
| `enrollments.php` | POST `{course_id}` | learner | published courses only; twice -> 409 |
| `progress.php` | GET `?course_id=` | instructor, owner | `{ items: [{learner_id, full_name, email, done, total, percent, last_activity, records:[{lesson_id, status, has_record, updated_at}]}] }` |
| | PUT `?lesson_id=` `{status}` | learner | own record; **403 if any earlier lesson is not completed**; cannot un-complete |
| | PUT / DELETE `?lesson_id=&learner_id=` | instructor, owner | full CRUD on records |
| `certificate.php` | GET `?course_id=` | learner | 403 unless completed = total; returns `{learner_name, course_title, instructor_name, lessons, completed_at, code}` |

Course rows include `instructor_name`, `lesson_count`. Instructor rows add `learner_count`, `avg_percent`.
Learner rows add `enrolled`, `done`, `total`, `percent`.

Demo mode turns on only when `auth.php` does not answer with JSON; once your PHP works it is never used.
