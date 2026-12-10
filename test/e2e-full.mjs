// Prueba E2E completa de TBE Party: verifica assets, tablero /tablero/, los 5 microjuegos
// (trivia, adivina, collage + votacion, tapial, vf), dado digital, ruleta de eventos y tablero 27 casillas.
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.error('FALLO:', m); process.exit(1); };

// 1. Verificar rutas estaticas e imagenes del tablero
const staticPaths = [
  '/',
  '/style.css',
  '/app.js',
  '/minigames.js',
  '/tablero/',
  '/tablero/board-data.json',
  '/tablero/board-svg.js',
  '/tablero/qr.js',
  '/tablero/city-drawing-tbe.jpg',
  '/tablero/guia-monitos-barro.jpg',
  '/tablero/mockup-mesa-tbe.jpg',
];
for (const p of staticPaths) {
  const res = await fetch(BASE + p);
  if (!res.ok) fail(`HTTP ${res.status} en ${p}`);
}
console.log('OK: todas las rutas estaticas e imagenes del tablero respondieron 200');

// 2. Crear sala y conectar Host + 6 jugadores
const createRes = await fetch(BASE + '/api/create', { method: 'POST' });
if (!createRes.ok) fail('api/create fallo: ' + createRes.status);
const { code, hostKey } = await createRes.json();
console.log('Sala creada:', code);

const open = (hello) => new Promise((res) => {
  const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/ws/' + code);
  const c = { ws, S: null, pid: null, errs: [] };
  ws.onopen = () => ws.send(JSON.stringify(hello));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') c.S = m;
    if (m.t === 'joined') c.pid = m.pid;
    if (m.t === 'error') c.errs.push(m.message);
  };
  setTimeout(() => res(c), 350);
});

const host = await open({ t: 'hello', role: 'host', key: hostKey });
host.ws.send(JSON.stringify({
  t: 'config',
  config: {
    teamCount: 3,
    rounds: 5,
    perRound: 1,
    seconds: 15,
    board: 27,
    moveSeconds: 30,
    types: ['trivia', 'adivina', 'collage', 'tapial', 'vf'],
  },
}));

const players = [];
for (let i = 0; i < 6; i++) {
  players.push(await open({ t: 'hello', role: 'player', name: 'Arq' + (i + 1), team: 'auto' }));
}
await sleep(350);
if (host.S.players.length !== 6) fail('esperaba 6 jugadores, hay ' + host.S.players.length);
if (!host.S.loopBoard) fail('esperaba loopBoard=true para board=27');

host.ws.send(JSON.stringify({ t: 'start' }));
await sleep(350);

// --- Ronda 1: TRIVIA ---
if (host.S.roundType !== 'trivia' || host.S.phase !== 'question') fail('R1 esperaba trivia/question, hay ' + host.S.roundType + '/' + host.S.phase);
if (host.S.q.answer !== undefined) fail('R1 filtro respuesta');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 4 })));
await sleep(350);
if (host.S.phase !== 'reveal' || host.S.q.answer === undefined) fail('R1 esperaba reveal con respuesta');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'roundResult') fail('R1 esperaba roundResult, hay ' + host.S.phase);
console.log('OK Ronda 1 (trivia):', host.S.result.ranking.map((r) => `${r.teamId}:${r.from}->${r.to}`).join(' | '));

// Probar Dado Digital + Ruleta de Eventos + Ajuste Manual durante pausa
host.ws.send(JSON.stringify({ t: 'dice', special: 'normal' }));
await sleep(200);
if (!host.S.lastDice || host.S.lastDice.value < 1 || host.S.lastDice.value > 6) fail('dado normal invalido');
host.ws.send(JSON.stringify({ t: 'event' }));
await sleep(200);
if (!host.S.lastEvent || !host.S.lastEvent.title) fail('ruleta de eventos no disparo');
const beforeManual = host.S.pos.t1;
host.ws.send(JSON.stringify({ t: 'manualMove', teamId: 't1', delta: 1 }));
await sleep(200);
if (host.S.pos.t1 === beforeManual) fail('manualMove no movio a t1');
console.log('OK Dado Digital (' + host.S.lastDice.value + '), Ruleta (' + host.S.lastEvent.title + ') y ajuste manual');

host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);

// --- Ronda 2: ADIVINA ---
if (host.S.roundType !== 'adivina' || host.S.phase !== 'question') fail('R2 esperaba adivina/question');
if (!Array.isArray(host.S.q.clues) || host.S.q.clues.length < 2) fail('R2 sin pistas');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 4 })));
await sleep(350);
if (host.S.phase !== 'reveal') fail('R2 esperaba reveal');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'roundResult') fail('R2 esperaba roundResult');
console.log('OK Ronda 2 (adivina con pistas)');

host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);

// --- Ronda 3: COLLAGE EXPRES + VOTACION EN VIVO ---
if (host.S.roundType !== 'collage' || host.S.phase !== 'question') fail('R3 esperaba collage/question, hay ' + host.S.roundType + '/' + host.S.phase);
players.forEach((p, i) => {
  p.ws.send(JSON.stringify({
    t: 'collageSubmit',
    bg: '#F4EFE5',
    items: [
      { k: 'tapial', x: 40 + i * 3, y: 60, s: 1.1, r: 0 },
      { k: 'palmera', x: 70, y: 40, s: 1, r: 12 },
    ],
  }));
});
await sleep(400);
if (host.S.phase !== 'vote') fail('R3 esperaba fase vote tras enviar collages, hay ' + host.S.phase);
if (!Array.isArray(host.S.gallery) || host.S.gallery.length !== 6) fail('R3 galeria incompleta');
if (host.S.gallery[0].author !== undefined) fail('R3 filtro autor durante votacion anonima');
// Probar voto anonimo (cada quien vota al siguiente jugador)
players.forEach((p, i) => {
  const target = players[(i + 1) % players.length].pid;
  p.ws.send(JSON.stringify({ t: 'collageVote', targetPid: target }));
});
await sleep(400);
if (host.S.phase !== 'reveal') fail('R3 esperaba reveal tras votos, hay ' + host.S.phase);
if (!host.S.gallery[0].author) fail('R3 reveal sin autor');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'roundResult') fail('R3 esperaba roundResult');
console.log('OK Ronda 3 (collage + galeria anonima + votacion + reveal)');

host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);

// --- Ronda 4: APILA EL TAPIAL (incluye progreso en vivo antes de terminar) ---
if (host.S.roundType !== 'tapial' || host.S.phase !== 'question') fail('R4 esperaba tapial/question');
players[0].ws.send(JSON.stringify({ t: 'tapialProgress', pts: 150, layers: 5 }));
players.slice(1).forEach((p, i) => {
  p.ws.send(JSON.stringify({ t: 'tapialScore', pts: 120 + i * 40, layers: 4 + i }));
});
await sleep(250);
// Aunque el anfitrion salte antes de que P0 termine, el progreso en vivo (150 pts) se conserva!
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(400);
if (host.S.phase !== 'reveal') fail('R4 esperaba reveal tras tapial');
if (!Array.isArray(host.S.tapialBoard) || host.S.tapialBoard.length !== 6) fail('R4 tapialBoard incompleto: ' + (host.S.tapialBoard?.length));
if (!host.S.tapialBoard.some((x) => x.pid === players[0].pid && x.pts === 150)) fail('R4 perdio progreso en vivo de P0');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'roundResult') fail('R4 esperaba roundResult');
console.log('OK Ronda 4 (Apila el Tapial)');

host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);

// --- Ronda 5: VERDADERO O FALSO -> FIN DE PARTIDA ---
if (host.S.roundType !== 'vf' || host.S.phase !== 'question') fail('R5 esperaba vf/question');
players.forEach((p, i) => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 2 })));
await sleep(350);
if (host.S.phase !== 'reveal') fail('R5 esperaba reveal');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'roundResult' || !host.S.finishing) fail('R5 esperaba roundResult con finishing=true');
host.ws.send(JSON.stringify({ t: 'next' }));
await sleep(350);
if (host.S.phase !== 'finished' || !host.S.winner) fail('esperaba finished con winner');
console.log('OK Ronda 5 (VF) y fin de partida! Ganador:', host.S.winner, 'Estrellas:', JSON.stringify(host.S.stars));
console.log('=== E2E COMPLETO 100% EXITOSO ===');
process.exit(0);
