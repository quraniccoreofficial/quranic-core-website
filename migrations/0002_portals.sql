-- Quranic Core 0002: separate portals (admin / students / parents / teachers).
-- Additive only: no existing table is rebuilt or dropped, existing data is untouched.
-- Teacher logins are stored in `users` with kind='teacher'. The legacy CHECK on users.role cannot be
-- altered in SQLite, so such rows carry role='parent' in the column and the application reads kind first.
ALTER TABLE users ADD COLUMN kind TEXT;
ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN pw_generated_at TEXT;
ALTER TABLE users ADD COLUMN pw_emailed_at TEXT;
ALTER TABLE users ADD COLUMN pw_changed_at TEXT;
ALTER TABLE users ADD COLUMN last_login_at TEXT;
ALTER TABLE teachers ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_teachers_user ON teachers(user_id) WHERE user_id IS NOT NULL;
ALTER TABLE students ADD COLUMN assigned_teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL;
ALTER TABLE students ADD COLUMN assigned_at TEXT;

CREATE TABLE IF NOT EXISTS teacher_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
 teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
 requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 note TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','declined','replaced')),
 decision_note TEXT,
 assigned_teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL DEFAULT(datetime('now')),
 decided_at TEXT);
CREATE INDEX IF NOT EXISTS ix_treq_status ON teacher_requests(status,student_id);

CREATE TABLE IF NOT EXISTS messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
 teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
 sender_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 sender_role TEXT NOT NULL CHECK(sender_role IN('student','parent','teacher')),
 body TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT(datetime('now')),
 read_at TEXT);
CREATE INDEX IF NOT EXISTS ix_msg_thread ON messages(student_id,teacher_id,id);

CREATE TABLE IF NOT EXISTS homework(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
 teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
 enrollment_id INTEGER REFERENCES enrollments(id) ON DELETE SET NULL,
 title TEXT NOT NULL,
 details TEXT,
 due_on TEXT,
 status TEXT NOT NULL DEFAULT 'assigned' CHECK(status IN('assigned','submitted','checked')),
 submission TEXT,
 submitted_at TEXT,
 feedback TEXT,
 grade INTEGER,
 checked_at TEXT,
 created_at TEXT NOT NULL DEFAULT(datetime('now')));
CREATE INDEX IF NOT EXISTS ix_hw_student ON homework(student_id,status);

CREATE TABLE IF NOT EXISTS teacher_notes(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
 teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
 body TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT(datetime('now')));

CREATE TABLE IF NOT EXISTS materials(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL,
 description TEXT,
 course_slug TEXT,
 url TEXT,
 file_name TEXT,
 mime TEXT,
 data BLOB,
 active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT(datetime('now')));

-- Existing students that already have a teacher on an enrollment count as assigned.
UPDATE students SET assigned_teacher_id=(SELECT e.teacher_id FROM enrollments e WHERE e.student_id=students.id AND e.teacher_id IS NOT NULL ORDER BY e.id LIMIT 1),assigned_at=datetime('now') WHERE assigned_teacher_id IS NULL AND EXISTS(SELECT 1 FROM enrollments e WHERE e.student_id=students.id AND e.teacher_id IS NOT NULL);
