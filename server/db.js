const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, 'skillsprout.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, branch TEXT NOT NULL, semester INTEGER NOT NULL,
  coding TEXT NOT NULL, track TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS enrollments (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  modules INTEGER NOT NULL DEFAULT 0,
  enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, course_code)
);`);
module.exports = db;
