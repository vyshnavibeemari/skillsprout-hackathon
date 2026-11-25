import { useEffect, useState } from 'react';
import { Chip } from './Roadmap.jsx';

export default function Catalog({ courses, statuses, onEnroll }) {
  const [q, setQ] = useState(''), [term, setTerm] = useState(''), [credits, setCredits] = useState(''), [diff, setDiff] = useState('');
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim().toLowerCase()), 250); return () => clearTimeout(t); }, [q]); // debounce
  const list = courses.filter((c) =>
    (!term || c.code.toLowerCase().includes(term) || c.title.toLowerCase().includes(term) || c.tags.some((t) => t.includes(term))) &&
    (!credits || c.credits === +credits) && (!diff || c.difficulty === diff));
  const sel = 'rounded-md border border-forest/30 bg-white px-3 py-2';
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <input aria-label="Search courses" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by code, title or skill" className={`${sel} min-w-0 flex-1`} />
        <select aria-label="Credits" value={credits} onChange={(e) => setCredits(e.target.value)} className={sel}>
          <option value="">Any credits</option>{[2, 3, 4].map((n) => <option key={n} value={n}>{n} credits</option>)}
        </select>
        <select aria-label="Difficulty" value={diff} onChange={(e) => setDiff(e.target.value)} className={sel}>
          <option value="">Any difficulty</option>{['Beginner', 'Intermediate', 'Advanced'].map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <p className="mt-3 text-sm text-slate-600" aria-live="polite">{list.length} of {courses.length} courses</p>
      {list.length === 0 && <p className="mt-6">No course matches. Clear a filter or try a different word.</p>}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => (
          <li key={c.code} className="rounded-lg border border-forest/25 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold">{c.code} <span className="font-normal">{c.title}</span></p>
              <Chip s={statuses[c.code]} />
            </div>
            <p className="text-sm text-slate-600">{c.credits} credits, {c.difficulty}</p>
            <p className="mt-1 text-sm text-slate-600">{c.prereqs.length ? `Needs ${c.prereqs.join(', ')}` : 'No prerequisites'}</p>
            {statuses[c.code] === 'unlocked' && <button onClick={() => onEnroll(c.code)} className="mt-2 rounded-md bg-forest px-3 py-1.5 text-sm font-medium text-white">Enroll</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
