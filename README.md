## My system: AralTanaw: Video Lessons with Progress

**Developer:** Sheen Alexes Laure (BSIT-3C)

### The problem in my own words
TCC currently stores recorded lectures in a disorganized shared folder where instructors have no visibility over who has actually watched or completed them. Students struggle to track their learning progress, and there is no structured way to ensure lessons are watched in order. This system fixes these pain points by providing an organized video lesson platform with automated progress tracking, ordered lesson unlocking, and completion verification.

### Roles
| Role | What they can do |
| --- | --- |
| Instructor | Manage only their own courses and view their learners' progress. |
| Learner | Enroll in courses, mark lessons done, and view only their own progress. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Users | id, full_name, email, password_hash, role, created_at |
| Courses | id, title, description, instructor_id, status, created_at |
| Lessons | id, course_id, title, video_link, lesson_order, created_at |
| Enrollments | id, learner_id, course_id, enrolled_at |
| Progress records | id, learner_id, lesson_id, status, updated_at |

### Key feature
The system calculates completion percentages per learner per course, ensures lessons are unlocked sequentially in order, and generates a downloadable certificate once all lessons are completed. This must be checked in PHP to prevent users from bypassing restrictions or forging completion records directly through frontend manipulation.

### Rules (who can do what)
- Instructors can only create, update, or delete courses and lessons that they own.
- Learners can only view published courses, enroll themselves, and update their own lesson progress.
- Every API endpoint strictly validates the user's role and permissions on the server side before executing any action.