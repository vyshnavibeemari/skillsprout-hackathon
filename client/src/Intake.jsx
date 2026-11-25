import { useState } from 'react';

const LEVELS = [
  ['none', 'Never coded', 'Start from the basics'],
  ['beginner', 'Beginner', 'Some tutorials or school projects'],
  ['intermediate', 'Intermediate', 'Comfortable with one language'],
  ['advanced', 'Advanced', 'Built real projects'],
];

export default function Intake({ meta, onSubmit, busy }) {
  const [f, setF] = useState({ name: '', branch: 'CSE', semester: 1, coding: 'none', track: 'Full-Stack Web' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const field = 'mt-1 w-full rounded-md border border-forest/30 bg-white px-3 py-2';
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold text-forest">Plan your semesters</h1>
      <p className="mt-2 max-w-prose text-slate-700">Tell us where you are and where you want to go. We build a course order where nothing unlocks before its prerequisites.</p>
      <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, semester: +f.semester }); }}>
        <label className="block text-sm font-medium">Your name
          <input required className={field} value={f.name} onChange={set('name')} placeholder="Asha Reddy" />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium">Branch
            <select className={field} value={f.branch} onChange={set('branch')}>{meta.branches.map((b) => <option key={b}>{b}</option>)}</select>
          </label>
          <label className="block text-sm font-medium">Current semester
            <select className={field} value={f.semester} onChange={set('semester')}>{[1,2,3,4,5,6,7,8].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Coding experience</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {LEVELS.map(([v, t, d]) => (
              <label key={v} className={`cursor-pointer rounded-md border p-3 ${f.coding === v ? 'border-forest bg-forest text-white' : 'border-forest/30 bg-white'}`}>
                <input type="radio" name="coding" className="sr-only" checked={f.coding === v} onChange={() => setF({ ...f, coding: v })} />
                <span className="block font-semibold">{t}</span><span className="block text-sm opacity-80">{d}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-medium">Career track
          <select className={field} value={f.track} onChange={set('track')}>{meta.tracks.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <button disabled={busy} className="w-full rounded-md bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? 'Building roadmap...' : 'Build my roadmap'}</button>
      </form>
    </main>
  );
}
