async function req(path, opts = {}) {
  const r = await fetch('/api' + path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Request failed'), { data, status: r.status });
  return data;
}
const body = (b) => JSON.stringify(b);
export const api = {
  meta: () => req('/meta'),
  student: (id) => req(`/students/${id}`),
  create: (b) => req('/students', { method: 'POST', body: body(b) }),
  enroll: (id, code) => req(`/students/${id}/enroll`, { method: 'POST', body: body({ code }) }),
  modules: (id, code, modules) => req(`/students/${id}/enroll/${code}`, { method: 'PUT', body: body({ modules }) }),
  drop: (id, code) => req(`/students/${id}/enroll/${code}`, { method: 'DELETE' }),
  peers: (id) => req(`/students/${id}/peers`),
};
