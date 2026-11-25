const express = require('express');
const cors = require('cors');
const db = require('./db');
const { COURSES, TRACKS, BRANCHES } = require('./courses');
const { topoSort, buildRoadmap } = require('./dag');

const MODULES = 4; // modules per course
const HOURS = { Beginner: 1.5, Intermediate: 2, Advanced: 2.5 }; // weekly hours per credit
const byCode = Object.fromEntries(COURSES.map((c) => [c.code, c]));

const boot = topoSort(Object.fromEntries(COURSES.map((c) => [c.code, c.prereqs])));
if (!boot.ok) { console.error('Catalog problem:', boot.cycle.join(' -> '), boot.missing.join('; ')); process.exit(1); }

const app = express();
app.use(cors());
app.use(express.json());
const fail = (status, message, extra) => Object.assign(new Error(message), { status, extra });
const wrap = (fn) => (req, res) => {
  try { res.json(fn(req, res)); }
  catch (e) { res.status(e.status || 500).json({ error: e.message, ...(e.extra || {}) }); }
};

function buildState(id) {
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
  if (!student) throw fail(404, 'Student not found');
  const rows = db.prepare('SELECT course_code AS code, modules FROM enrollments WHERE student_id = ?').all(id);
  const prog = Object.fromEntries(rows.map((r) => [r.code, r.modules]));
  const plan = buildRoadmap(COURSES, student);
  const satisfied = new Set(plan.waived);
  rows.forEach((r) => r.modules >= MODULES && satisfied.add(r.code));

  const statusOf = (code) => {
    if (plan.waived.includes(code)) return 'waived';
    if (code in prog) return prog[code] >= MODULES ? 'completed' : 'enrolled';
    return byCode[code].prereqs.every((p) => satisfied.has(p)) ? 'unlocked' : 'locked';
  };
  const decorate = (code) => ({
    ...byCode[code], status: statusOf(code), modules: prog[code] || 0,
    missing: byCode[code].prereqs.filter((p) => !satisfied.has(p)),
  });
  const statuses = Object.fromEntries(COURSES.map((c) => [c.code, statusOf(c.code)]));
  const semesters = plan.semesters.map((s) => ({ ...s, courses: s.courses.map(decorate) }));

  const inPlan = new Set(plan.semesters.flatMap((s) => s.courses));
  const planCredits = plan.semesters.reduce((a, s) => a + s.credits, 0);
  const doneCredits = rows.filter((r) => r.modules >= MODULES && inPlan.has(r.code)).reduce((a, r) => a + byCode[r.code].credits, 0);
  const modulesDone = rows.reduce((a, r) => a + r.modules, 0);
  const active = rows.filter((r) => r.modules < MODULES);
  return {
    student, semesters, waived: plan.waived.map(decorate), statuses, satisfied: [...satisfied],
    progress: {
      enrolled: rows.length, completed: rows.length - active.length,
      milestonePct: rows.length ? Math.round((100 * modulesDone) / (MODULES * rows.length)) : 0,
      creditsDone: doneCredits, creditsPlanned: planCredits,
      creditPct: planCredits ? Math.round((100 * doneCredits) / planCredits) : 0,
      weeklyHours: active.reduce((a, r) => a + byCode[r.code].credits * HOURS[byCode[r.code].difficulty], 0),
    },
  };
}

app.get('/api/meta', wrap(() => ({ courses: COURSES, tracks: TRACKS, branches: BRANCHES, modulesPerCourse: MODULES })));

// Validate any user-supplied prerequisite graph before it is rendered.
app.post('/api/validate-prereqs', wrap((req) => {
  const list = Array.isArray(req.body.courses) ? req.body.courses : [];
  const r = topoSort(Object.fromEntries(list.map((c) => [c.code, c.prereqs || []])));
  return { ok: r.ok, cycle: r.cycle, missing: r.missing, order: r.order };
}));

app.post('/api/students', wrap((req, res) => {
  const { name, branch, semester, coding, track } = req.body;
  const sem = Number(semester);
  if (!name?.trim() || !BRANCHES.includes(branch) || !TRACKS.includes(track) ||
      !['none', 'beginner', 'intermediate', 'advanced'].includes(coding) || !(sem >= 1 && sem <= 8))
    throw fail(400, 'Please complete every field in the intake form.');
  const { lastInsertRowid } = db.prepare('INSERT INTO students (name, branch, semester, coding, track) VALUES (?,?,?,?,?)')
    .run(name.trim(), branch, sem, coding, track);
  res.status(201);
  return buildState(lastInsertRowid);
}));

app.get('/api/students/:id', wrap((req) => buildState(+req.params.id)));

app.post('/api/students/:id/enroll', wrap((req) => {
  const id = +req.params.id, code = req.body.code;
  const state = buildState(id);
  if (!byCode[code]) throw fail(404, `Unknown course ${code}`);
  const st = state.statuses[code];
  if (st === 'waived') throw fail(409, `${code} is already waived for your background.`);
  if (st === 'locked') {
    const missing = byCode[code].prereqs.filter((p) => !state.satisfied.includes(p));
    throw fail(409, `${code} is locked. Finish its prerequisites first.`, { missing });
  }
  db.prepare('INSERT OR IGNORE INTO enrollments (student_id, course_code) VALUES (?, ?)').run(id, code);
  return buildState(id);
}));

app.put('/api/students/:id/enroll/:code', wrap((req) => {
  const id = +req.params.id, n = Number(req.body.modules);
  if (!Number.isInteger(n) || n < 0 || n > MODULES) throw fail(400, `Modules must be between 0 and ${MODULES}.`);
  const r = db.prepare('UPDATE enrollments SET modules = ? WHERE student_id = ? AND course_code = ?').run(n, id, req.params.code);
  if (!r.changes) throw fail(404, 'Enroll in this course first.');
  return buildState(id);
}));

app.delete('/api/students/:id/enroll/:code', wrap((req) => {
  const id = +req.params.id;
  db.prepare('DELETE FROM enrollments WHERE student_id = ? AND course_code = ?').run(id, req.params.code);
  return buildState(id);
}));

// Peer study groups: same career track, ranked by shared enrolled courses.
app.get('/api/students/:id/peers', wrap((req) => {
  const id = +req.params.id;
  const me = buildState(id).student;
  const codes = (sid) => db.prepare('SELECT course_code c FROM enrollments WHERE student_id = ?').all(sid).map((r) => r.c);
  const mine = new Set(codes(id));
  return db.prepare('SELECT id, name, branch, semester FROM students WHERE track = ? AND id != ?').all(me.track, id)
    .map((p) => ({ ...p, shared: codes(p.id).filter((c) => mine.has(c)) }))
    .sort((a, b) => b.shared.length - a.shared.length).slice(0, 5);
}));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`SkillSprout API on http://localhost:${PORT}`));
