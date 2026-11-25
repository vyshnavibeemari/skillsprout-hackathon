const { COURSES, TRACKS } = require('./courses');
const { topoSort, buildRoadmap } = require('./dag');
const assert = require('assert');
assert(COURSES.length >= 40);
assert(topoSort(Object.fromEntries(COURSES.map((c) => [c.code, c.prereqs]))).ok, 'catalog must be acyclic');
const loop = topoSort({ A: ['B'], B: ['C'], C: ['A'], D: [] });
assert(!loop.ok && loop.cycle.length === 4, 'cycle must be detected');
for (const track of TRACKS) for (const coding of ['none', 'beginner', 'intermediate', 'advanced']) {
  const r = buildRoadmap(COURSES, { semester: 1, coding, track });
  const seen = new Set(r.waived), by = Object.fromEntries(COURSES.map((c) => [c.code, c]));
  for (const s of r.semesters) { s.courses.forEach((c) => by[c].prereqs.forEach((p) => assert(seen.has(p), `${c} before ${p}`))); s.courses.forEach((c) => seen.add(c)); }
  console.log(track.padEnd(20), coding.padEnd(13), r.semesters.length, 'semesters');
}
console.log('all checks passed');
