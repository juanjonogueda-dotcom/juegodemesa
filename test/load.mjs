// Prueba de carga: N jugadores simulados (por defecto 48) juegan una partida completa contra BASE.
// Uso: BASE=http://localhost:8787 N=48 node test/load.mjs
const BASE = process.env.BASE || 'http://localhost:8787';
const N = Number(process.env.N || 48);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.error('FALLO:', m); process.exit(1); };
const stats = { msgs: 0, bytes: 0, maxBytes: 0, errors: 0, closes: 0 };

const t0 = Date.now();
const { code, hostKey } = await (await fetch(BASE + '/api/create', { method: 'POST' })).json();
const open = (hello) => new Promise((res, rej) => {
  const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/ws/' + code);
  const c = { ws, S: null, pid: null };
  ws.onopen = () => ws.send(JSON.stringify(hello));
  ws.onmessage = (e) => {
    const raw = String(e.data); stats.msgs++; stats.bytes += raw.length; stats.maxBytes = Math.max(stats.maxBytes, raw.length);
    const m = JSON.parse(raw);
    if (m.t === 'state') c.S = m;
    if (m.t === 'joined') { c.pid = m.pid; res(c); }
    if (m.t === 'error') stats.errors++;
    if (hello.role === 'host' && m.t === 'state') res(c);
  };
  ws.onclose = () => { stats.closes++; };
  ws.onerror = () => rej(new Error('ws error'));
});
const host = await open({ t: 'hello', role: 'host', key: hostKey });
host.ws.send(JSON.stringify({ t: 'config', config: { teamCount: 6, rounds: 8, perRound: 2, seconds: 8, board: 27, moveSeconds: 10, types: ['trivia', 'adivina', 'mapa', 'dibuja', 'swipe', 'escala', 'collage', 'tapial'] } }));
const players = await Promise.all(Array.from({ length: N }, (_, i) => open({ t: 'hello', role: 'player', name: 'Bot' + i, team: 'auto' })));
console.log(`${N} jugadores conectados en ${Date.now() - t0} ms`);
await sleep(500);
if (host.S.players.length !== N) fail(`jugadores en sala ${host.S.players.length}/${N}`);
host.ws.send(JSON.stringify({ t: 'start' }));
const send = (p, o) => p.ws.send(JSON.stringify(o));
const rnd = (n) => Math.floor(Math.random() * n);
let lastKey = '', lat = [];
const deadline = Date.now() + 8 * 60 * 1000;
const acted = new Set();
while (host.S.phase !== 'finished' && Date.now() < deadline) {
  const S = host.S, key = S.phase + ':' + S.round + ':' + S.qIndex;
  if (S.phase === 'question' && !acted.has(key)) {
    acted.add(key);
    const q = S.q, ts = Date.now();
    players.forEach((p, i) => setTimeout(() => {
      if (!q) return;
      if (q.type === 'mapa') send(p, { t: 'pinSubmit', x: rnd(100), y: rnd(100) });
      else if (q.type === 'escala') send(p, { t: 'scaleSubmit', val: 5 + rnd(90) });
      else if (q.type === 'tapial') { send(p, { t: 'tapialProgress', pts: rnd(300), layers: rnd(10) }); send(p, { t: 'tapialScore', pts: rnd(600), layers: rnd(20) }); }
      else if (q.type === 'swipe') { send(p, { t: 'swipeProgress', pts: rnd(200), right: 3, total: 5, streak: 2 }); send(p, { t: 'swipeScore', pts: rnd(500), right: 8, total: 12, streak: 4 }); }
      else if (q.type === 'collage') send(p, { t: 'collageSubmit', bg: '#F4EFE5', items: Array.from({ length: 12 }, () => ({ k: 'tapial', x: rnd(100), y: rnd(100), s: 1, r: 0 })) });
      else if (q.options) send(p, { t: 'answer', choice: rnd(q.options.length) });
    }, rnd(2500)));
  }
  if (S.phase === 'vote' && !acted.has(key)) {
    acted.add(key);
    const gal = S.gallery || [];
    players.forEach((p, i) => setTimeout(() => { const o = gal.filter((g) => g.pid !== p.pid); if (o.length) send(p, { t: 'collageVote', targetPid: o[rnd(o.length)].pid }); }, rnd(1500)));
  }
  if (key !== lastKey) { lastKey = key; }
  await sleep(120);
}
console.log('fase final:', host.S.phase, 'ganador:', host.S.winner);
const stale = players.filter((p) => !p.S || p.S.phase !== host.S.phase).length;
console.log(`msgs=${stats.msgs} MB=${(stats.bytes / 1e6).toFixed(1)} mayor=${(stats.maxBytes / 1024).toFixed(1)}KB errores=${stats.errors} cierres=${stats.closes} desincronizados=${stale} t=${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (host.S.phase !== 'finished') fail('la partida no terminó');
if (!host.S.awards || !host.S.awards.length) fail('sin premios al final');
if (stats.errors || stale) fail('errores o jugadores desincronizados');
console.log('OK carga');
process.exit(0);
