// Kahn's algorithm over a prerequisite DAG, with cycle detection.
// prereqMap: { code: [prereq codes] }
function topoSort(prereqMap) {
  const indeg = {}, out = {}, missing = [];
  for (const c in prereqMap) { indeg[c] = 0; out[c] = []; }
  for (const c in prereqMap) {
    for (const p of prereqMap[c]) {
      if (!(p in prereqMap)) { missing.push(`${c} needs unknown course ${p}`); continue; }
      indeg[c]++; out[p].push(c);
    }
  }
  const queue = Object.keys(indeg).filter((c) => indeg[c] === 0);
  const level = {}; queue.forEach((c) => (level[c] = 0));
  const order = [];
  while (queue.length) {
    const c = queue.shift(); order.push(c);
    for (const n of out[c]) {
      level[n] = Math.max(level[n] ?? 0, level[c] + 1);
      if (--indeg[n] === 0) queue.push(n);
    }
  }
  const done = new Set(order);
  const rest = Object.keys(indeg).filter((c) => !done.has(c));
  return { ok: rest.length === 0 && missing.length === 0, order, level, missing, cycle: rest.length ? findCycle(prereqMap, rest) : [] };
}

// Every node left after Kahn's has an unprocessed prerequisite, so walking back finds a loop.
function findCycle(pm, rest) {
  const set = new Set(rest), seen = [];
  let cur = rest[0];
  while (!seen.includes(cur)) { seen.push(cur); cur = pm[cur].find((p) => set.has(p)); }
  return [...seen.slice(seen.indexOf(cur)), cur];
}

const LEVELS = { none: 0, beginner: 1, intermediate: 2, advanced: 3 };
const CREDIT_CAP = [18, 20, 21, 22]; // lighter loads for newcomers
const DIFF = { Beginner: 0, Intermediate: 1, Advanced: 2 };

// Picks core + track courses, pulls in every transitive prerequisite, then packs
// them into semesters so no course is scheduled before its prerequisites.
function buildRoadmap(courses, profile) {
  const byCode = Object.fromEntries(courses.map((c) => [c.code, c]));
  const lvl = LEVELS[profile.coding] ?? 0;
  const want = new Set(courses.filter((c) => c.core || c.tracks.includes(profile.track)).map((c) => c.code));
  const stack = [...want];
  while (stack.length) for (const p of byCode[stack.pop()].prereqs) if (!want.has(p)) { want.add(p); stack.push(p); }

  const pm = {}; want.forEach((c) => (pm[c] = byCode[c].prereqs));
  const sorted = topoSort(pm);
  if (!sorted.ok) throw Object.assign(new Error(`Circular prerequisites: ${sorted.cycle.join(' -> ')}`), { status: 422 });

  const waived = [...want].filter((c) => byCode[c].waiveAt !== null && lvl >= byCode[c].waiveAt);
  const done = new Set(waived);
  const pending = [...want].filter((c) => !done.has(c)).sort((a, b) =>
    sorted.level[a] - sorted.level[b] ||
    (lvl < 2 ? DIFF[byCode[a].difficulty] - DIFF[byCode[b].difficulty] : 0) ||
    Number(byCode[b].core) - Number(byCode[a].core) || a.localeCompare(b));

  const semesters = []; let sem = profile.semester;
  while (pending.length) {
    let credits = 0, hard = 0; const pick = [];
    for (const c of pending) {
      const co = byCode[c];
      if (!co.prereqs.every((p) => done.has(p)) || credits + co.credits > CREDIT_CAP[lvl]) continue;
      if (lvl === 0 && co.difficulty === 'Advanced' && hard >= 2) continue; // cold start: at most two hard courses
      pick.push(c); credits += co.credits; if (co.difficulty === 'Advanced') hard++;
    }
    if (!pick.length) break;
    pick.forEach((c) => { pending.splice(pending.indexOf(c), 1); });
    pick.forEach((c) => done.add(c));
    semesters.push({ semester: sem++, credits, courses: pick });
  }
  return { semesters, waived };
}

module.exports = { topoSort, buildRoadmap };
