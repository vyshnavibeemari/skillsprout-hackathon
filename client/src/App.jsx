import { useEffect, useState } from 'react';
import { api } from './api.js';
import Intake from './Intake.jsx';
import Roadmap from './Roadmap.jsx';
import Catalog from './Catalog.jsx';
import Progress from './Progress.jsx';

const ID = 'skillsprout.studentId', CACHE = 'skillsprout.state', META = 'skillsprout.meta';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

export default function App() {
  const [meta, setMeta] = useState(() => read(META));
  const [state, setState] = useState(null);
  const [view, setView] = useState('roadmap');
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);

  const toast = (msg, kind = 'info') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  };
  const apply = (s) => { setState(s); localStorage.setItem(CACHE, JSON.stringify(s)); localStorage.setItem(ID, s.student.id); return s; };

  useEffect(() => {
    api.meta().then((m) => { setMeta(m); localStorage.setItem(META, JSON.stringify(m)); }).catch(() => toast('Cannot reach the server. Showing saved data.', 'error'));
    const id = localStorage.getItem(ID);
    if (!id) return;
    api.student(id).then(apply).catch((e) => {
      if (e.status === 404) { localStorage.removeItem(ID); localStorage.removeItem(CACHE); return; }
      setState(read(CACHE)); // offline: fall back to the last saved state
    });
  }, []);

  const act = async (fn) => {
    setBusy(true);
    try { apply(await fn()); }
    catch (e) { toast(e.data?.missing?.length ? `${e.message} Missing: ${e.data.missing.join(', ')}` : e.message, 'error'); }
    finally { setBusy(false); }
  };
  const id = state?.student.id;
  const actions = {
    onEnroll: (code) => act(() => api.enroll(id, code)).then(() => toast(`Enrolled in ${code}`)),
    onModules: (code, n) => act(() => api.modules(id, code, n)),
    onDrop: (code) => act(() => api.drop(id, code)),
  };

  if (!meta) return <p className="p-8">Loading SkillSprout... Start the API with <code>npm run server</code> if this stays here.</p>;
  const tabs = [['roadmap', 'Roadmap'], ['catalog', 'Catalog'], ['progress', 'Progress']];
  return (
    <>
      <div className="print:hidden">
        {!state ? <Intake meta={meta} busy={busy} onSubmit={(f) => act(() => api.create(f))} /> : (
          <main className="mx-auto max-w-6xl px-4 py-6">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-forest">{state.student.name}'s roadmap</h1>
                <p className="text-slate-700">{state.student.track}, {state.student.branch}, starting semester {state.student.semester}</p>
              </div>
              <button className="text-sm underline" onClick={() => { localStorage.removeItem(ID); localStorage.removeItem(CACHE); setState(null); }}>Start over</button>
            </header>
            <nav className="mt-5 flex gap-1 border-b border-forest/20" aria-label="Sections">
              {tabs.map(([k, l]) => (
                <button key={k} onClick={() => setView(k)} aria-current={view === k} className={`px-4 py-2 font-medium ${view === k ? 'border-b-4 border-forest text-forest' : 'text-slate-600'}`}>{l}</button>
              ))}
            </nav>
            <div className="mt-6">
              {view === 'roadmap' && <Roadmap state={state} {...actions} />}
              {view === 'catalog' && <Catalog courses={meta.courses} statuses={state.statuses} onEnroll={actions.onEnroll} />}
              {view === 'progress' && <Progress state={state} />}
            </div>
          </main>
        )}
      </div>
      {state && <Advisor state={state} />}
      <div className="fixed bottom-4 right-4 left-4 z-10 flex flex-col items-end gap-2 print:hidden" aria-live="polite">
        {toasts.map((t) => <div key={t.id} role="status" className={`max-w-sm rounded-md px-4 py-2 shadow-lg ${t.kind === 'error' ? 'bg-[#8a2b1d] text-white' : 'bg-ink text-white'}`}>{t.msg}</div>)}
      </div>
    </>
  );
}

// Visible only when printing or saving as PDF.
function Advisor({ state }) {
  const s = state.student;
  return (
    <section className="hidden p-10 print:block">
      <h1 className="font-display text-3xl font-extrabold">Academic roadmap: advisor sign-off</h1>
      <p className="mt-2">{s.name}, {s.branch}, track {s.track}, starting semester {s.semester}</p>
      {state.semesters.map((sem) => (
        <div key={sem.semester} className="mt-5 break-inside-avoid">
          <h2 className="font-semibold">Semester {sem.semester} ({sem.credits} credits)</h2>
          <ul className="ml-5 list-disc">{sem.courses.map((c) => <li key={c.code}>{c.code} {c.title}, {c.credits} cr ({c.status})</li>)}</ul>
        </div>
      ))}
      <p className="mt-16 border-t border-black pt-1 w-72">Advisor signature and date</p>
    </section>
  );
}
