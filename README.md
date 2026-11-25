# SkillSprout – LearnLoop

React + Tailwind client, Node/Express API, SQLite (better-sqlite3).

## Run
    npm run install:all
    npm run dev        # API on :4000, web on :5173
    npm --prefix server test   # DAG, cycle detection and roadmap checks

## Demo script
Intake: CSE, semester 1, "Never coded" or "Beginner", Full-Stack Web -> 4-5 semester roadmap.
Enroll in CS101, tap M1 -> Progress tab shows 25%. Reload: state persists (SQLite + localStorage cache).
Locked courses explain what they need; a bad enroll call shows an error toast.

## API
GET /api/meta, POST /api/students, GET /api/students/:id,
POST /api/students/:id/enroll {code}, PUT|DELETE /api/students/:id/enroll/:code,
GET /api/students/:id/peers, POST /api/validate-prereqs {courses:[{code,prereqs}]}
