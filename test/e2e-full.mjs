// Prueba E2E completa de los 8 microjuegos de Tatiana Bilbao ESTUDIO:
// trivia, adivina, mapa, dibuja (streaming de trazos), swipe, escala, collage (votacion) y tapial.
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.error('FALLO:', m); process.exit(1); };

const staticPaths = [
  '/', '/style.css', '/app.js', '/minigames.js',
  '/tablero/', '/tablero/board-data.json', '/tablero/board-svg.js', '/tablero/qr.js',
  '/tablero/ciudad-imaginaria.webp', '/tablero/proyectos/01.jpg', '/tablero/proyectos/11.jpg', '/tablero/proyectos/27.jpg',
];
for (const p of staticPaths) {
  const res = await fetch(BASE + p);
  if (!res.ok) fail(`HTTP ${res.status} en ${p}`);
}
console.log('OK: rutas estaticas e imagenes 200');

const { code, hostKey } = await (await fetch(BASE + '/api/create', { method: 'POST' })).json();
const open = (hello) => new Promise((res) => {
  const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/ws/' + code);
  const c = { ws, S: null, pid: null, strokes: 0 };
  ws.onopen = () => ws.send(JSON.stringify(hello));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') c.S = m;
    if (m.t === 'joined') c.pid = m.pid;
    if (m.t === 'stroke') c.strokes++;
  };
  setTimeout(() => res(c), 320);
});

const host = await open({ t: 'hello', role: 'host', key: hostKey });
host.ws.send(JSON.stringify({
  t: 'config',
  config: {
    teamCount: 3, rounds: 8, perRound: 1, seconds: 15, board: 27, moveSeconds: 30,
    types: ['trivia', 'adivina', 'mapa', 'dibuja', 'swipe', 'escala', 'collage', 'tapial'],
  },
}));
const players = [];
for (let i = 0; i < 6; i++) players.push(await open({ t: 'hello', role: 'player', name: 'Arq' + (i + 1), team: 'auto' }));
await sleep(320);
host.ws.send(JSON.stringify({ t: 'start' }));
await sleep(320);

// 1. Trivia
if (host.S.roundType !== 'trivia') fail('R1 esperaba trivia');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 4 })));
await sleep(320);
if (host.S.phase !== 'reveal') fail('R1 sin reveal');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'dice', special: 'normal' }));
host.ws.send(JSON.stringify({ t: 'event' }));
await sleep(250);
if (!host.S.lastDice || !host.S.lastEvent) fail('dado/evento fallo');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 1/8 Trivia + Dado + Evento');

// 2. Adivina
if (host.S.roundType !== 'adivina') fail('R2 esperaba adivina');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 4 })));
await sleep(320);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 2/8 Adivina el Proyecto');

// 3. Mapa (pinSubmit)
if (host.S.roundType !== 'mapa') fail('R3 esperaba mapa');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'pinSubmit', x: 30 + i * 8, y: 40 + i * 5 })));
await sleep(350);
if (host.S.phase !== 'reveal' || !Array.isArray(host.S.mapResults) || host.S.mapResults.length !== 6) fail('R3 mapResults fallo');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 3/8 Donde en el Mundo (Mapa)');

// 4. Dibuja (Trazo a Mano en vivo)
if (host.S.roundType !== 'dibuja' || !host.S.drawer) fail('R4 esperaba dibuja con drawer');
const drawer = players.find((p) => p.pid === host.S.drawer.id);
const guessers = players.filter((p) => p.pid !== host.S.drawer.id);
if (!drawer.S.you.isDrawer || !drawer.S.q.secret) fail('R4 drawer no recibio secreto');
if (guessers[0].S.q.secret !== undefined) fail('R4 filtro secreto a guessers');
drawer.ws.send(JSON.stringify({ t: 'drawStroke', c: '#f22100', w: 3, pts: [[10, 10], [50, 50], [80, 20]] }));
await sleep(250);
if (host.strokes < 1 || guessers[0].strokes < 1) fail('R4 trazos en vivo no llegaron');
guessers.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 4 })));
await sleep(350);
if (host.S.phase !== 'reveal') fail('R4 sin reveal tras adivinar');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 4/8 Trazo a Mano (streaming en vivo)');

// 5. Swipe (Cambio de Programa)
if (host.S.roundType !== 'swipe') fail('R5 esperaba swipe');
players[0].ws.send(JSON.stringify({ t: 'swipeProgress', pts: 180, right: 5, total: 8, streak: 3 }));
players.slice(1).forEach((p, i) => p.ws.send(JSON.stringify({ t: 'swipeScore', pts: 140 + i * 30, right: 4 + (i % 4), total: 8, streak: 2 })));
await sleep(250);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(350);
if (host.S.phase !== 'reveal' || !host.S.skillBoard || host.S.skillBoard.length !== 6) fail('R5 swipe reveal fallo');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 5/8 Cambio de Programa (Swipe)');

// 6. Escala (Ojo de Escala)
if (host.S.roundType !== 'escala') fail('R6 esperaba escala');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'scaleSubmit', val: 20 + i * 12 })));
await sleep(350);
if (host.S.phase !== 'reveal' || !Array.isArray(host.S.scaleResults) || host.S.scaleResults.length !== 6) fail('R6 scaleResults fallo');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 6/8 Ojo de Escala');

// 7. Collage + Votacion
if (host.S.roundType !== 'collage') fail('R7 esperaba collage');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'collageSubmit', bg: '#FFFFFF', items: [{ k: 'tapial', x: 50, y: 60, s: 1, r: 0, f: 1 }] })));
await sleep(350);
if (host.S.phase !== 'vote') fail('R7 esperaba vote');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'collageVote', targetPid: players[(i + 1) % 6].pid })));
await sleep(350);
if (host.S.phase !== 'reveal') fail('R7 sin reveal');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
console.log('OK 7/8 Collage Expres + Votacion');

// 8. Tapial -> Fin de partida
if (host.S.roundType !== 'tapial') fail('R8 esperaba tapial');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'tapialScore', pts: 150 + i * 35, layers: 5 + i })));
await sleep(350);
if (host.S.phase !== 'reveal' || !host.S.tapialBoard || host.S.tapialBoard.length !== 6) fail('R8 tapialBoard fallo');
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(280);
host.ws.send(JSON.stringify({ t: 'next' })); await sleep(320);
if (host.S.phase !== 'finished' || !host.S.winner) fail('no llego a finished');
console.log('OK 8/8 Apila el Tapial + Fin de partida! Ganador:', host.S.winner);
console.log('=== E2E 8/8 MICROJUEGOS 100% EXITOSO ===');
process.exit(0);
