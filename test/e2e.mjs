// Prueba de humo: crea sala, 6 jugadores, juega una ronda completa contra `wrangler dev`.
// Uso: npm run dev (en otra terminal) y luego: BASE=http://localhost:8787 npm run e2e
const BASE = process.env.BASE || 'http://localhost:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.error('FALLO:', m); process.exit(1); };

const { code, hostKey } = await (await fetch(BASE + '/api/create', { method: 'POST' })).json();
console.log('sala', code);
const open = (hello) => new Promise((res) => {
  const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/ws/' + code);
  const c = { ws, S: null, pid: null };
  ws.onopen = () => ws.send(JSON.stringify(hello));
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'state') c.S = m; if (m.t === 'joined') c.pid = m.pid; if (m.t === 'error') console.log('err', m.message); };
  setTimeout(() => res(c), 300);
});
const host = await open({ t: 'hello', role: 'host', key: hostKey });
host.ws.send(JSON.stringify({ t: 'config', config: { teamCount: 3, rounds: 2, perRound: 2, seconds: 10, board: 12, moveSeconds: 10 } }));
const players = [];
for (let i = 0; i < 6; i++) players.push(await open({ t: 'hello', role: 'player', name: 'J' + i, team: 'auto' }));
await sleep(300);
if (host.S.players.length !== 6) fail('jugadores ' + host.S.players.length);
if (host.S.config.teams.length !== 3) fail('equipos');
host.ws.send(JSON.stringify({ t: 'start' }));
await sleep(300);
for (let q = 0; q < 2; q++) {
  if (host.S.phase !== 'question') fail('fase ' + host.S.phase);
  if (host.S.q.answer !== undefined) fail('filtra respuesta');
  players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 2 })));
  await sleep(400);
  if (host.S.phase !== 'reveal') fail('esperaba reveal, hay ' + host.S.phase);
  if (host.S.q.answer === undefined) fail('reveal sin respuesta');
  console.log('pregunta', q + 1, 'ok; respuesta correcta =', host.S.q.answer);
  host.ws.send(JSON.stringify({ t: 'next' }));
  await sleep(300);
}
if (host.S.phase !== 'roundResult') fail('esperaba roundResult, hay ' + host.S.phase);
console.log('ranking:', host.S.result.ranking.map((r) => `${r.teamId}:${r.score}pts ${r.from}->${r.to}`).join(' | '));
console.log('mensaje jugador:', players[0].S.result.ranking[0].text);
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(300);
if (host.S.phase !== 'question' || host.S.round !== 1) fail('ronda 2 no inició');
// Reconexión de un jugador
const p0 = players[0]; p0.ws.close(); await sleep(200);
const back = await open({ t: 'hello', role: 'player', pid: p0.pid });
if (back.S.you.id !== p0.pid) fail('reconexión');
// Timeout por alarma: nadie responde, a los 10 s pasa a reveal.
await sleep(10500);
if (host.S.phase !== 'reveal') fail('alarma no avanzó: ' + host.S.phase);
console.log('OK: alarma, reconexión y flujo completos');
process.exit(0);
