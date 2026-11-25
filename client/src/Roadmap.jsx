import { useState } from 'react';

export const STATUS = {
  completed: ['Completed', 'bg-forest text-white'],
  enrolled: ['In progress', 'bg-amber/15 text-[#7a4a05]'],
  unlocked: ['Unlocked', 'bg-sprout/40 text-forest'],
  locked: ['Locked', 'bg-mist text-slate-600'],
  waived: ['Waived', 'bg-mist text-forest'],
};
export const Chip = ({ s }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[s][1]}`}>{STATUS[s][0]}</span>;

export function CourseCard({ c, onEnroll, onModules, onDrop, modulesPer = 4 }) {
  return (
    <li className={`rounded-lg border p-3 ${c.status === 'locked' ? 'border-dashed border-slate-400 bg-white/50' : 'border-forest/25 bg-white'}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{c.code} <span className="font-normal">{c.title}</span></p>
          <p className="text-sm text-slate-600">{c.credits} credits, {c.difficulty}</p>
        </div>
        <Chip s={c.status} />
      </div>
      {c.status === 'locked' && c.missing.length > 0 && <p className="mt-2 text-sm text-slate-600">Needs {c.missing.join(', ')} first</p>}
      {c.status === 'unlocked' && <button onClick={() => onEnroll(c.code)} className="mt-2 rounded-md bg-forest px-3 py-1.5 text-sm font-medium text-white">Enroll</button>}
      {(c.status === 'enrolled' || c.status === 'completed') && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {Array.from({ length: modulesPer }, (_, i) => i + 1).map((i) => (
            <button key={i} aria-pressed={c.modules >= i} aria-label={`Module ${i}`} onClick={() => onModules(c.code, c.modules === i ? i - 1 : i)}
              className={`h-8 w-10 rounded-md border text-sm font-medium transition-colors ${c.modules >= i ? 'border-forest bg-forest text-white' : 'border-forest/40 bg-white'}`}>M{i}</button>
          ))}
          <button onClick={() => onDrop(c.code)} className="ml-auto text-sm text-slate-600 underline">Drop</button>
        </div>
      )}
    </li>
  );
}

function Semester({ s, defaultOpen, ...rest }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-xl border border-forest/20 bg-paper">
      {/* Vertical accordion on phones, always-open card from md up */}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3 text-left md:pointer-events-none">
        <span className="font-display text-xl font-extrabold">Semester {s.semester}</span>
        <span className="text-sm text-slate-600">{s.credits} credits</span>
      </button>
      <ul className={`space-y-2 px-3 pb-3 ${open ? 'block' : 'hidden md:block'}`}>
        {s.courses.map((c) => <CourseCard key={c.code} c={c} {...rest} />)}
      </ul>
    </section>
  );
}

export default function Roadmap({ state, ...rest }) {
  return (
    <div>
      {state.waived.length > 0 && <p className="mb-4 text-sm text-slate-700">Waived for your background: {state.waived.map((c) => c.code).join(', ')}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.semesters.map((s, i) => <Semester key={s.semester} s={s} defaultOpen={i === 0} {...rest} />)}
      </div>
    </div>
  );
}
