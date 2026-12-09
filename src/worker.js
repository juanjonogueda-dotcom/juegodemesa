import { genCode } from './engine.js';
export { Room } from './room.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === '/api/create' && request.method === 'POST') {
      for (let i = 0; i < 8; i++) {
        const code = genCode();
        const stub = env.ROOM.get(env.ROOM.idFromName(code));
        const r = await stub.fetch('https://room/create', { method: 'POST', body: JSON.stringify({ code, hostKey: crypto.randomUUID() }) });
        if (r.status === 200) return new Response(r.body, { headers: { 'content-type': 'application/json' } });
      }
      return json({ error: 'No pude crear la sala, intenta de nuevo.' }, 503);
    }

    const m = p.match(/^\/api\/(room|ws)\/([A-Za-z]{4})$/);
    if (m) {
      const code = m[2].toUpperCase();
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      return stub.fetch(`https://room/${m[1] === 'ws' ? 'ws' : 'info'}`, request);
    }

    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
