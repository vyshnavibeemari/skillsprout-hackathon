import { useEffect, useState } from 'react';
import { api } from './api.js';

function Ring({ pct, label, sub }) {
  const r = 52, circ = 2 * Math.PI * r;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label={`${label}: ${pct}%`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#DDE5DF" strokeWidth="12" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#1F5E4B" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)} transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .5s' }} />
        <text x="60" y="68" textAnchor="middle" className="fill-ink font-display text-2xl font-extrabold">{pct}%</text>
      </svg>
      <figcaption className="mt-1 text-center"><span className="block font-semibold">{label}</span><span className="text-sm text-slate-600">{sub}</span></figcaption>
    </figure>
  );
}

export default function Progress({ state }) {
  const p = state.progress, [peers, setPeers] = useState([]);
  useEffect(() => { api.peers(state.student.id).then(setPeers).catch(() => setPeers([])); }, [state.student.id, p.enrolled]);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-around gap-6 rounded-xl border border-forest/20 bg-white p-6">
        <Ring pct={p.milestonePct} label="Milestones" sub={`${p.enrolled} enrolled, ${p.completed} finished`} />
        <Ring pct={p.creditPct} label="Credits" sub={`${p.creditsDone} of ${p.creditsPlanned} planned`} />
      </div>
      <section className="rounded-xl border border-forest/20 bg-white p-4">
        <h2 className="font-display text-xl font-extrabold">Weekly study load</h2>
        <p className="mt-1">{p.enrolled ? `About ${p.weeklyHours} hours a week for your active courses.` : 'Enroll in a course to see your weekly study hours.'}</p>
      </section>
      <section className="rounded-xl border border-forest/20 bg-white p-4">
        <h2 className="font-display text-xl font-extrabold">Study group matches</h2>
        {peers.length === 0 ? <p className="mt-1">No one else is on the {state.student.track} track yet.</p> : (
          <ul className="mt-2 space-y-1">{peers.map((x) => <li key={x.id}>{x.name}, {x.branch} sem {x.semester}: {x.shared.length ? `shares ${x.shared.join(', ')}` : 'same track, no shared courses yet'}</li>)}</ul>
        )}
      </section>
      <button onClick={() => window.print()} className="rounded-md bg-forest px-4 py-2 font-semibold text-white">Print advisor sign-off sheet</button>
    </div>
  );
}
