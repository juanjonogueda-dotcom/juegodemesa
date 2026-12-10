'use strict';
// Tatiana Bilbao ESTUDIO — Editorial Mobile-First Multiplayer Client (ES / EN)
const $app = document.getElementById('app');
const qs = new URLSearchParams(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const SS = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: (k) => { try { sessionStorage.removeItem(k); } catch {} },
};
const MG = window.TBEMinigames;

let ws = null, S = null, offset = 0, toast = '', closed = false;
let ctx = { mode: 'home', code: '', info: null };
let lastKey = '';
let boardData = null;
let draftName = LS.get('jm:name') || '';
let lang = LS.get('jm:lang') === 'en' ? 'en' : 'es';
let activeWidget = { key: '', autoFinish: null };
let prevDiceAt = 0, prevEventAt = 0, prevPhase = '';

const I18N = {
  es: {
    edition: 'Edición Navidad · 27 Proyectos',
    boardGame: 'Juego de Mesa',
    homeSub: 'Tablero físico de barro y microjuegos simultáneos inspirados en tatianabilbao.com.',
    joinTitle: 'Unirse a una sala',
    codePh: 'CÓDIGO',
    enterPhone: '+ Entrar con mi celular',
    hostTitle: 'Anfitrión',
    createRoom: '+ Crear sala nueva',
    openBoard: '+ Tablero 60 × 60 cm',
    joinRoom: 'Unirse a partida',
    room: 'Sala',
    yourName: 'Nombre',
    pickTeam: 'Equipo (monito de barro)',
    auto: 'Automático',
    enterGame: '+ Entrar al juego',
    changeRoom: '+ Cambiar de sala',
    connecting: 'Conectando a la sala…',
    writeName: 'Escribe tu nombre para entrar.',
    kicked: 'El anfitrión te retiró de la sala.',
    expired: 'La sala expiró por inactividad.',
    confirmReset: '¿Reiniciar la partida?',
    reset: 'Reiniciar',
    audioOn: 'Audio',
    audioOff: 'Silencio',
    scanSub: 'Escanea el código o entra a',
    teamsHeading: 'Equipos',
    playersWord: 'jugadores',
    startBtn: '+ Empezar partida',
    settings: 'Ajustes de la partida',
    cfgTeams: 'Equipos',
    cfgRounds: 'Rondas',
    cfgPerRound: 'Preguntas / ronda',
    cfgSeconds: 'Segundos',
    cfgBoard: 'Casillas (27 = TBE)',
    cfgPause: 'Pausa tablero (s)',
    cfgTeamPrefix: 'Equipo',
    activeMinigames: 'Microjuegos activos',
    round: 'Ronda',
    time: 'Tiempo',
    voting: 'Votación',
    nextIn: 'Siguiente en',
    movePause: 'Pausa para mover piezas',
    voted: 'Votaron',
    ready: 'Listos',
    results: 'Resultados',
    nextNow: '+ Siguiente',
    skipStep: '+ Saltar paso',
    moveHeading: 'Mover los monitos de barro',
    moveDesc: 'Avancen o retrocedan en el tablero físico. Si caen en Evento o requieren dado, úsalos abajo.',
    roundRanking: 'Ranking de la ronda',
    colPos: '#',
    colTeam: 'Equipo',
    colMove: 'Mov.',
    diceNormal: '+ Dado (1–6)',
    diceTapial: '+ Tapial (1–3)',
    diceObra: '+ Obra (4–8)',
    diceLblNormal: 'Dado TBE · 1–6',
    diceLblTapial: 'Dado Tapial · 1–3',
    diceLblObra: 'Dado Obra · 4–8',
    eventBtn: '+ Ruleta Evento',
    seeWinner: '+ Ver ganador final',
    nextRound: '+ Siguiente ronda',
    winnerEyebrow: 'Gran Inauguración · Equipo Ganador',
    winnerDesc: 'Campeones de la partida',
    awardsTitle: 'Premios de la oficina',
    award_mvp: 'Arquitecto/a estrella',
    award_humo: 'Premio Humo (el render que nunca cargó)',
    award_medio: 'Premio Medianía Estructural (ni fu ni fa)',
    goldenModels: 'Maquetas de Oro',
    playAgain: '+ Jugar otra partida',
    youAreIn: 'Estás dentro',
    waitingHost: 'Esperando a que el anfitrión inicie la partida.',
    switchTeam: 'Cambiar de equipo',
    playersTitle: 'Jugadores en sala',
    answerSent: 'Respuesta registrada. Esperando al resto…',
    noAnswer: 'Sin respuesta',
    correct: 'Correcto',
    wrong: 'Incorrecto',
    yourTeam: 'Tu equipo',
    advance: '+',
    retreat: '−',
    stay: '0',
    spaceWord: 'Casilla',
    nowAtSpace: 'Casilla actual',
    didNotPlay: 'Tu equipo no participó en esta ronda.',
    moveOnTable: 'Mueve tu monito de barro sobre el tablero físico.',
    yourTeamWon: 'Ganó tu equipo.',
    otherTeamWon: 'Ganó otro equipo.',
    boardTitle: 'Tablero TBE',
    openBoardDrawer: '+ Ver tablero en vivo (27 casillas)',
    activeStar: '★ Hito activo:',
    starEarned: '★ +1 Maqueta de Oro',
    collageTag: 'Microjuego creativo · Collage Exprés',
    collageWaitHost: 'Cada participante está componiendo su collage en su celular.',
    collageSent: 'Collage enviado',
    collageWaitVote: 'Esperando a que todos entreguen para abrir la votación.',
    voteTitle: 'Votación — Elige el mejor collage',
    voteDone: 'Voto registrado. Esperando al resto…',
    votePrompt: 'Selecciona la propuesta más interesante (no puedes votar por la tuya).',
    voteHost: 'Los participantes están votando desde su celular.',
    workNum: 'Obra ',
    yours: ' · tuya',
    voteBtn: '+ Votar',
    galleryResults: 'Galería del taller · Resultados',
    votesWord: 'votos',
    tapialTag: 'Microjuego de habilidad · Apila el Tapial',
    tapialHost: 'Todos están apilando su muro de tierra compactada en tiempo real.',
    tapialDone: 'Muro completado',
    layersWord: 'pisos',
    tapialWait: 'Esperando a que termine el resto del grupo…',
    tapialTop: 'Mejores muros de tapial',
    tapialEmpty: 'Nadie alcanzó a apilar bloques en esta ronda.',
    mapTag: 'Ubicación · Dónde en el Mundo',
    mapHost: 'Cada jugador está colocando su pin sobre el mapa.',
    mapSent: 'Ubicación registrada',
    mapWait: 'Esperando a que los demás coloquen su pin…',
    mapResults: 'Precisión en el mapa',
    sketchTag: 'Dibujo en vivo · Trazo a Mano',
    sketchSecret: 'Te toca dibujar (sin letras ni números)',
    sketchArtist: 'Arquitecto en turno:',
    sketchWait: 'Observa el trazo en vivo y adivina el proyecto:',
    sketchYouDrew: 'Tu dibujo fue adivinado por',
    swipeTag: 'Velocidad · Cambio de Programa',
    swipeHost: 'Todos están aprobando o rechazando criterios de obra en 22 s.',
    swipeDone: 'Mazo completado',
    swipeTop: 'Mejores criterios de obra',
    swipeEmpty: 'Nadie completó tarjetas en esta ronda.',
    scaleTag: 'Proporción · Ojo de Escala',
    scaleHost: 'Todos están calibrando la proporción arquitectónica sin cotas.',
    scaleSent: 'Medida registrada',
    scaleWait: 'Esperando al resto del taller…',
    scaleResults: 'Precisión de escala',
  },
  en: {
    edition: 'Christmas Edition · 27 Projects',
    boardGame: 'Board Game',
    homeSub: 'Physical clay-pawn board game & live phone minigames inspired by tatianabilbao.com.',
    joinTitle: 'Join a room',
    codePh: 'CODE',
    enterPhone: '+ Join on my phone',
    hostTitle: 'Host',
    createRoom: '+ Create new room',
    openBoard: '+ 60 × 60 cm Board',
    joinRoom: 'Join match',
    room: 'Room',
    yourName: 'Name',
    pickTeam: 'Team (clay pawn)',
    auto: 'Automatic',
    enterGame: '+ Enter game',
    changeRoom: '+ Change room',
    connecting: 'Connecting to room…',
    writeName: 'Enter your name to join.',
    kicked: 'The host removed you from the room.',
    expired: 'This room expired due to inactivity.',
    confirmReset: 'Reset the match?',
    reset: 'Reset',
    audioOn: 'Sound',
    audioOff: 'Muted',
    scanSub: 'Scan the QR code or visit',
    teamsHeading: 'Teams',
    playersWord: 'players',
    startBtn: '+ Start match',
    settings: 'Match settings',
    cfgTeams: 'Teams',
    cfgRounds: 'Rounds',
    cfgPerRound: 'Questions / round',
    cfgSeconds: 'Seconds',
    cfgBoard: 'Spaces (27 = TBE)',
    cfgPause: 'Board pause (s)',
    cfgTeamPrefix: 'Team',
    activeMinigames: 'Active minigames',
    round: 'Round',
    time: 'Time',
    voting: 'Voting',
    nextIn: 'Next in',
    movePause: 'Pause to move pawns',
    voted: 'Voted',
    ready: 'Ready',
    results: 'Results',
    nextNow: '+ Next',
    skipStep: '+ Skip step',
    moveHeading: 'Move the clay pawns',
    moveDesc: 'Move forward or back on the physical board. Use the digital die or event wheel below when needed.',
    roundRanking: 'Round ranking',
    colPos: '#',
    colTeam: 'Team',
    colMove: 'Move',
    diceNormal: '+ Die (1–6)',
    diceTapial: '+ Earth (1–3)',
    diceObra: '+ Studio (4–8)',
    diceLblNormal: 'TBE Die · 1–6',
    diceLblTapial: 'Rammed-Earth Die · 1–3',
    diceLblObra: 'Studio Die · 4–8',
    eventBtn: '+ Event Wheel',
    seeWinner: '+ See final winner',
    nextRound: '+ Next round',
    winnerEyebrow: 'Grand Opening · Winning Team',
    winnerDesc: 'Match champions',
    awardsTitle: 'Office awards',
    award_mvp: 'Starchitect',
    award_humo: 'Smoke Prize (the render that never loaded)',
    award_medio: 'Structural Mediocrity Prize (so-so)',
    goldenModels: 'Golden Models',
    playAgain: '+ Play another match',
    youAreIn: 'You are in',
    waitingHost: 'Waiting for the host to start the match.',
    switchTeam: 'Switch team',
    playersTitle: 'Players in room',
    answerSent: 'Answer recorded. Waiting for everyone else…',
    noAnswer: 'No answer',
    correct: 'Correct',
    wrong: 'Incorrect',
    yourTeam: 'Your team',
    advance: '+',
    retreat: '−',
    stay: '0',
    spaceWord: 'Space',
    nowAtSpace: 'Current space',
    didNotPlay: 'Your team did not play this round.',
    moveOnTable: 'Move your clay pawn on the physical board.',
    yourTeamWon: 'Your team won.',
    otherTeamWon: 'Another team won.',
    boardTitle: 'TBE Board',
    openBoardDrawer: '+ View live board (27 spaces)',
    activeStar: '★ Active Milestone:',
    starEarned: '★ +1 Golden Model',
    collageTag: 'Creative minigame · Express Collage',
    collageWaitHost: 'Everyone is composing their collage on their phone.',
    collageSent: 'Collage submitted',
    collageWaitVote: 'Waiting for everyone else before voting opens.',
    voteTitle: 'Voting — Pick the best collage',
    voteDone: 'Vote recorded. Waiting for everyone else…',
    votePrompt: 'Select the strongest proposal (you cannot vote for your own).',
    voteHost: 'Participants are voting on their phones.',
    workNum: 'Work ',
    yours: ' · yours',
    voteBtn: '+ Vote',
    galleryResults: 'Studio Gallery · Results',
    votesWord: 'votes',
    tapialTag: 'Skill minigame · Stack the Rammed Earth',
    tapialHost: 'Everyone is stacking their rammed-earth wall live.',
    tapialDone: 'Wall complete',
    layersWord: 'layers',
    tapialWait: 'Waiting for everyone else to finish…',
    tapialTop: 'Tallest rammed-earth walls',
    tapialEmpty: 'Nobody stacked blocks this round.',
    mapTag: 'Geography · Where in the World',
    mapHost: 'Everyone is dropping their pin on the map.',
    mapSent: 'Location locked',
    mapWait: 'Waiting for everyone else to place their pin…',
    mapResults: 'Map accuracy',
    sketchTag: 'Live Drawing · Hand Sketch',
    sketchSecret: 'Your turn to sketch (no letters or numbers)',
    sketchArtist: 'Sketching now:',
    sketchWait: 'Watch the live ink lines and guess the project:',
    sketchYouDrew: 'Your sketch was guessed by',
    swipeTag: 'Speed · Brief Swipe',
    swipeHost: 'Everyone is approving or rejecting project criteria in 22 s.',
    swipeDone: 'Deck complete',
    swipeTop: 'Sharpest design judgment',
    swipeEmpty: 'Nobody swiped cards this round.',
    scaleTag: 'Proportion · Scale Eye',
    scaleHost: 'Everyone is judging architectural proportion with no ruler.',
    scaleSent: 'Proportion locked',
    scaleWait: 'Waiting for the rest of the studio…',
    scaleResults: 'Scale precision',
  },
};
const L = (k) => (I18N[lang] && I18N[lang][k]) || I18N.es[k] || k;
const pickLang = (es, en) => (lang === 'en' && en ? en : es);

fetch('/tablero/board-data.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (d) { boardData = d; if (S) render(true); }
}).catch(() => {});

// ---------- Network ----------
async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Error de red');
  return j;
}
function connect(hello) {
  closed = false;
  clearTimeout(connect.t);
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/api/ws/${ctx.code}`);
  ws.onopen = () => ws.send(JSON.stringify(hello()));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'stroke') { MG && MG.pushLiveStroke(m.stroke); return; }
    if (m.t === 'strokeClear') { MG && MG.clearLiveSketch(); return; }
    if (m.t === 'joined') { SS.set('jm:pid:' + ctx.code, m.pid); return; }
    if (m.t === 'error') {
      toast = m.message;
      if (m.fatal) { closed = true; if (ctx.mode === 'player') SS.del('jm:pid:' + ctx.code); ctx.mode = ctx.mode === 'host' ? 'home' : 'join'; }
      return render(true);
    }
    if (m.t === 'state') {
      S = m;
      offset = m.now - Date.now();
      toast = '';
      handleAudioCues(m);
      render();
    }
  };
  ws.onclose = (e) => {
    if (closed || e.code === 4000 || e.code === 4001) {
      if (e.code === 4000) { SS.del('jm:pid:' + ctx.code); toast = L('kicked'); ctx.mode = 'join'; }
      if (e.code === 4001) { toast = L('expired'); ctx.mode = 'home'; }
      return render(true);
    }
    connect.t = setTimeout(() => connect(hello), 1500);
  };
}
const send = (o) => ws && ws.readyState === 1 && ws.send(JSON.stringify(o));
const nowS = () => Date.now() + offset;

function handleAudioCues(m) {
  if (!MG) return;
  if (m.lastDice && m.lastDice.at !== prevDiceAt) { prevDiceAt = m.lastDice.at; MG.SFX.dice(); }
  if (m.lastEvent && m.lastEvent.at !== prevEventAt) { prevEventAt = m.lastEvent.at; MG.SFX.star(); }
  if (m.phase !== prevPhase) {
    if (m.phase === 'reveal' && m.role === 'player' && m.you && m.you.answer && m.q && m.q.answer !== undefined) {
      if (m.you.answer.choice === m.q.answer) MG.SFX.good();
      else MG.SFX.bad();
    } else if (m.phase === 'roundResult' && m.result && m.result.ranking.some((r) => r.earnedStar)) {
      MG.SFX.star();
    }
    prevPhase = m.phase;
  }
}

// ---------- Actions ----------
async function createRoom() {
  try {
    const { code, hostKey } = await api('/api/create', { method: 'POST' });
    LS.set('jm:host:' + code, hostKey);
    history.replaceState(null, '', `?host=${code}`);
    startHost(code);
  } catch (e) { toast = e.message; render(true); }
}
function startHost(code) {
  ctx = { mode: 'host', code };
  connect(() => ({ t: 'hello', role: 'host', key: LS.get('jm:host:' + code) }));
  render(true);
}
async function openJoin(code) {
  code = code.toUpperCase().trim();
  try {
    ctx = { mode: 'join', code, info: await api('/api/room/' + code) };
    toast = '';
    history.replaceState(null, '', `?c=${code}`);
    const pid = SS.get('jm:pid:' + code);
    if (pid) return doJoin(pid);
  } catch (e) { toast = e.message; ctx = { mode: 'home', code: '' }; }
  render(true);
}
let pickedTeam = 'auto';
function doJoin(pid) {
  const nameEl = document.getElementById('name');
  const name = pid ? '' : (nameEl ? nameEl.value : draftName).trim();
  if (!pid && !name) { toast = L('writeName'); return render(true); }
  if (name) { draftName = name; LS.set('jm:name', name); }
  ctx.mode = 'player';
  connect(() => ({ t: 'hello', role: 'player', pid: SS.get('jm:pid:' + ctx.code) || undefined, name, team: pickedTeam }));
  render(true);
}

document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'name') draftName = e.target.value;
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if (a === 'create') createRoom();
  else if (a === 'open') openJoin(document.getElementById('code').value);
  else if (a === 'join') doJoin();
  else if (a === 'pickteam') { pickedTeam = v; if (ctx.mode === 'player') send({ t: 'team', team: v }); else render(true); }
  else if (a === 'answer') { MG && MG.SFX.tap(); send({ t: 'answer', choice: Number(v) }); }
  else if (a === 'vote') { MG && MG.SFX.good(); send({ t: 'collageVote', targetPid: v }); }
  else if (a === 'dice') { send({ t: 'dice', special: v || 'normal' }); }
  else if (a === 'event') { send({ t: 'event' }); }
  else if (a === 'manual') { send({ t: 'manualMove', teamId: el.dataset.team, delta: Number(v) }); }
  else if (a === 'mute') { MG && MG.SFX.toggleMute(); render(true); }
  else if (a === 'lang') { lang = lang === 'es' ? 'en' : 'es'; LS.set('jm:lang', lang); render(true); }
  else if (['start', 'next', 'reset'].includes(a)) { if (a !== 'reset' || confirm(L('confirmReset'))) send({ t: a }); }
  else if (a === 'kick') send({ t: 'kick', pid: v });
  else if (a === 'home') { location.href = '/'; }
});

document.addEventListener('change', (e) => {
  if (!e.target.closest('#cfg')) return;
  const f = document.getElementById('cfg');
  const val = (n) => f.elements[n].value;
  const teamCount = Number(val('teamCount'));
  const teams = [];
  for (let i = 0; i < teamCount; i++) { const n = f.elements['tn' + i]; teams.push({ name: n ? n.value : undefined }); }
  const types = [...f.querySelectorAll('input[name=types]:checked')].map((x) => x.value);
  send({ t: 'config', config: { teamCount, teams, rounds: val('rounds'), perRound: val('perRound'), seconds: val('seconds'), board: val('board'), moveSeconds: val('moveSeconds'), types } });
});

// ---------- View Helpers ----------
const teamOf = (id) => S.config.teams.find((t) => t.id === id) || { name: '?', color: '#000000' };
const teamName = (t) => pickLang(t.name, t.nameEn);
const tileOf = (idx) => (boardData && boardData.tiles[idx]) || { id: idx + 1, name: `${L('spaceWord')} ${idx + 1}`, nameEn: `Space ${idx + 1}` };
const tileName = (tl) => pickLang(tl.name, tl.nameEn);
const catOf = (id) => (boardData && boardData.categories && boardData.categories.find((c) => c.id === id)) || { name: '', nameEn: '', color: '#000000' };
const normStr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function tileForQuestion(q) {
  if (!q || !boardData || !boardData.tiles) return null;
  const ansText = (Array.isArray(q.options) && q.answer !== undefined) ? q.options[q.answer] : '';
  const hay = normStr([ansText, q.secret, q.secretEn, q.prompt, q.explain].filter(Boolean).join(' '));
  if (!hay) return null;
  let best = null;
  let bestLen = 0;
  for (const tl of boardData.tiles) {
    if (!tl.image) continue;
    const keys = [tl.name, tl.nameEn, tl.project, tl.projectEn]
      .map(normStr)
      .filter((k) => k.length >= 5);
    for (const k of keys) {
      if (hay.includes(k) && k.length > bestLen) {
        best = tl;
        bestLen = k.length;
      }
    }
  }
  return best;
}

function projectPlateHTML(tl) {
  if (!tl || !tl.image) return '';
  const cat = catOf(tl.category);
  const loc = pickLang(tl.location, tl.locationEn);
  const yr = pickLang(tl.year, tl.yearEn);
  const catLbl = pickLang(cat.name, cat.nameEn);
  const meta = [catLbl, yr, loc].filter(Boolean).join(' · ');
  return `<div class="project-plate">
    <img src="${esc(tl.image)}" alt="${esc(tileName(tl))}" style="--cat:${cat.color || '#000000'}" loading="lazy">
    <div class="project-plate-meta">
      <span class="kicker">${L('spaceWord')} ${String(tl.id).padStart(2, '0')}</span>
      <b><span style="color:${cat.inkColor || cat.color || '#000000'};font-style:normal">+ </span>${esc(tileName(tl))}</b>
      ${meta ? `<small>${esc(meta)}</small>` : ''}
    </div>
  </div>`;
}
const chip = (t, on, act) => `<button class="chip ${on ? 'on' : ''}" style="--c:${t.color}" ${act || ''}><span class="dot" style="--c:${t.color}"></span><i>${esc(teamName(t))}</i></button>`;
const teamTag = (t) => `<span class="row" style="gap:7px"><span class="dot" style="--c:${t.color}"></span><i>${esc(teamName(t))}</i></span>`;

function bottomBarHTML(leftHtml, rightHtml) {
  return `<nav class="bottom-bar"><div class="bottom-bar-inner">
    <div class="bar-item">${leftHtml}</div>
    <div class="bar-group">${rightHtml}</div>
  </div></nav>`;
}

const langBarBtn = () => `<button class="bar-btn" data-act="lang">+ ${lang === 'es' ? 'EN' : 'ES'}</button>`;
const audioBarBtn = () => `<button class="bar-btn" data-act="mute">+ ${MG && MG.SFX.isMuted() ? L('audioOff') : L('audioOn')}</button>`;

function boardHTML() {
  if (S.loopBoard && boardData && window.TBEBoardSVG) {
    const teamPositions = S.config.teams.map((t) => ({
      id: t.id,
      name: teamName(t),
      color: t.color,
      tileId: (S.pos[t.id] || 0) + 1,
    }));
    const svg = window.TBEBoardSVG.renderBoardSvg(boardData, {
      mode: 'art',
      lang,
      artHref: '/tablero/ciudad-imaginaria.webp',
      qrUrl: `${location.origin}/?c=${S.code}`,
      roomCode: S.code,
      activeStarTileId: (S.starTile ?? 10) + 1,
      teamPositions,
      interactive: false,
    });
    return `<div class="svg-board-wrap">${svg}</div>`;
  }
  const n = S.config.board;
  let h = '<div class="board">';
  for (let i = 0; i < n; i++) {
    const toks = S.config.teams.filter((t) => S.pos[t.id] === i).map((t) => `<span class="tok" style="--c:${t.color}" title="${esc(teamName(t))}"></span>`).join('');
    h += `<div class="cell ${i === n - 1 ? 'end' : ''}">${i === 0 ? 'S' : i === n - 1 ? '★' : i + 1}${toks}</div>`;
  }
  return h + '</div>';
}

function standingsHTML(withManualControls, collapsibleMobile) {
  const starTileInfo = S.loopBoard ? tileOf(S.starTile ?? 10) : null;
  const rows = S.config.teams.map((t) => {
    const idx = S.pos[t.id] || 0;
    const tl = S.loopBoard ? tileOf(idx) : null;
    const st = (S.stars && S.stars[t.id]) || 0;
    const ctrl = withManualControls
      ? `<span class="row" style="gap:4px">
          <button class="ghost small" data-act="manual" data-team="${t.id}" data-v="-1">−1</button>
          <button class="ghost small" data-act="manual" data-team="${t.id}" data-v="1">+1</button>
        </span>`
      : '';
    return `<div class="row between" style="padding:8px 0;border-bottom:1px solid #f0f0f0">
      <span class="row" style="gap:8px"><span class="dot" style="--c:${t.color}"></span><i>${esc(teamName(t))}</i> <span class="muted">${String(idx + 1).padStart(2, '0')}${tl ? ' · ' + esc(tileName(tl)) : ''}</span></span>
      <span class="row" style="gap:8px">${S.loopBoard ? `<span class="star-pill">★ ${st}</span>` : ''}${ctrl}</span>
    </div>`;
  }).join('');

  const inner = `
    <div class="row between" style="margin-bottom:8px">
      <span class="kicker">${L('boardTitle')}</span>
      ${starTileInfo ? `<span class="star-pill">${L('activeStar')} ${String(starTileInfo.id).padStart(2, '0')} · ${esc(tileName(starTileInfo))}</span>` : ''}
    </div>
    ${boardHTML()}
    <div style="margin-top:10px">${rows}</div>
  `;

  if (collapsibleMobile) {
    return `<details class="board-drawer"><summary><span>${L('openBoardDrawer')}</span><span class="muted">↓</span></summary>${inner}</details>`;
  }
  return `<div class="section">${inner}</div>`;
}

function teamsListHTML(withKick) {
  return `<div class="stack">${S.config.teams.map((t) => {
    const ps = S.players.filter((p) => p.team === t.id);
    return `<div class="team-box">
      <h3><span class="dot" style="--c:${t.color}"></span>${esc(teamName(t))} <span class="muted" style="font-style:normal;font-size:0.88rem">${ps.length}</span></h3>
      <div class="names">${ps.map((p) => `<span class="name ${p.connected ? '' : 'off'}">${esc(p.name)}${withKick ? ` <a data-act="kick" data-v="${p.id}" style="cursor:pointer;margin-left:4px">×</a>` : ''}</span>`).join('') || '<span class="muted">—</span>'}</div>
    </div>`;
  }).join('')}</div>`;
}

const timerHTML = () => {
  const lbl = S.phase === 'question' ? L('time') : S.phase === 'vote' ? L('voting') : S.phase === 'reveal' ? L('nextIn') : L('movePause');
  return `<div class="timer-wrap">
    <div class="timer-row"><span class="kicker">${lbl}</span><span class="timer" data-timer></span></div>
    <div class="bar" data-bar-wrap><i data-bar></i></div>
  </div>`;
};

const roundHeader = () => {
  const ty = S.types[S.roundType] || {};
  const tyLbl = pickLang(ty.label, ty.labelEn);
  return `<div class="top-meta">
    <span class="kicker">${L('round')} ${S.round + 1} / ${S.config.rounds}${S.q ? ` · ${esc(tyLbl || '')}` : ''}</span>
    <span class="muted italic">${S.q && S.qCount > 1 ? `${S.qIndex + 1} / ${S.qCount}` : `${L('room')} ${S.code}`}</span>
  </div>`;
};

function diceAndEventBannerHTML() {
  let out = '';
  if (S.lastDice && Date.now() + offset - S.lastDice.at < 45000) {
    const label = S.lastDice.special === 'tapial' ? L('diceLblTapial') : S.lastDice.special === 'obra' ? L('diceLblObra') : L('diceLblNormal');
    out += `<div class="banner-dice"><span class="kicker">${label}</span><span class="dice-num">${S.lastDice.value}</span></div>`;
  }
  if (S.lastEvent && Date.now() + offset - S.lastEvent.at < 60000) {
    out += `<div class="banner-event"><span class="kicker">+ ${L('eventBtn').replace('+ ', '')}</span><h3><i>${esc(pickLang(S.lastEvent.title, S.lastEvent.titleEn))}</i></h3><p class="muted">${esc(pickLang(S.lastEvent.desc, S.lastEvent.descEn))}</p></div>`;
  }
  return out;
}

// ---------- Minigame Views ----------
function questionHTML(interactive) {
  const q = S.q, reveal = S.phase === 'reveal';
  const my = S.you && S.you.answer;
  const qPrompt = pickLang(q.prompt, q.promptEn);
  const qHint = pickLang(q.hint, q.hintEn);
  const qExplain = pickLang(q.explain, q.explainEn);
  const qClues = (lang === 'en' && Array.isArray(q.cluesEn)) ? q.cluesEn : q.clues;
  const qOptions = (lang === 'en' && Array.isArray(q.optionsEn)) ? q.optionsEn : q.options;

  if (q.type === 'collage') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="section flush">
          <span class="kicker">${L('collageTag')}</span>
          <div class="prompt"><i>${esc(qPrompt)}</i></div>
          <p class="muted">${esc(qHint || L('collageWaitHost'))}</p>
        </div>`;
      }
      if (my && my.submitted) {
        return `<div class="section framed center"><h2><i>${L('collageSent')}</i></h2><p class="muted">${L('collageWaitVote')}</p></div>`;
      }
      return `<div class="section flush">
        <div class="prompt" style="font-size:1.25rem"><i>${esc(qPrompt)}</i></div>
        <div id="collage-mount" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>`;
    }
    if (S.phase === 'vote') {
      const list = S.gallery || [];
      const myPid = S.you && S.you.id;
      const myVote = S.you && S.you.voted;
      return `<div class="section flush">
        <h2><i>${L('voteTitle')}</i></h2>
        <p class="muted">${interactive ? (myVote ? L('voteDone') : L('votePrompt')) : L('voteHost')}</p>
        <div class="gallery-grid">
          ${list.map((c, idx) => {
            const isMine = myPid && c.pid === myPid;
            const canVote = interactive && !myVote && (!isMine || list.length === 1);
            return `<div class="gallery-card ${myVote === c.pid ? 'voted' : ''}">
              <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
              <div class="row between">
                <span class="kicker">${L('workNum')}${idx + 1}${isMine ? L('yours') : ''}</span>
                ${canVote ? `<button class="small primary" data-act="vote" data-v="${c.pid}">${L('voteBtn')}</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }
    const sorted = (S.gallery || []).slice().sort((a, b) => (b.votes || 0) - (a.votes || 0));
    return `<div class="section flush">
      <h2><i>${L('galleryResults')}</i></h2>
      <div class="gallery-grid">
        ${sorted.map((c, i) => {
          const tm = teamOf(c.team);
          return `<div class="gallery-card ${i === 0 ? 'winner' : ''}">
            <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
            <div class="row between"><i>${i === 0 ? '★ ' : ''}${esc(c.author)}</i><span class="muted">${c.votes || 0} ${L('votesWord')}</span></div>
            <div class="row between"><span class="muted" style="font-size:0.86rem">${esc(teamName(tm))}</span><span class="kicker">+${c.pts || 0} pts</span></div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  if (q.type === 'mapa') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="section flush">
          <span class="kicker">${L('mapTag')}</span>
          <div class="prompt"><i>${esc(qPrompt)}</i></div>
          <p class="muted">${L('mapHost')}</p>
        </div>`;
      }
      if (my) {
        return `<div class="section framed center">
          <span class="kicker">${L('mapSent')}</span>
          <p class="muted italic">${L('mapWait')}</p>
        </div>`;
      }
      return `<div class="section flush">
        <div class="prompt" style="font-size:1.3rem"><i>${esc(qPrompt)}</i></div>
        <div id="map-mount"></div>
      </div>`;
    }
    const res = S.mapResults || [];
    const placeLbl = pickLang(q.place, q.placeEn);
    return `<div class="section flush">
      <div class="row between"><span class="kicker">${L('mapResults')}</span><span class="muted italic">${esc(placeLbl || '')}</span></div>
      <div class="map-wrap">${MG.renderMapRevealSvg(q.mapScope, q.tx, q.ty, res, lang, placeLbl)}</div>
      ${projectPlateHTML(tileForQuestion(q))}
      ${qExplain ? `<p class="explain-note">${esc(qExplain)}</p>` : ''}
      ${res.slice(0, 6).map((r, i) => `<div class="rank">
        <div class="pos">${i + 1}</div>
        <div class="who"><span class="row" style="gap:6px"><span class="dot" style="--c:${r.color}"></span><i>${esc(r.name)}</i></span><small>${esc(teamName(teamOf(r.team)))}</small></div>
        <div class="move">+${r.pts}</div>
      </div>`).join('')}
    </div>`;
  }

  if (q.type === 'escala') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="section flush">
          <span class="kicker">${L('scaleTag')}</span>
          <div class="prompt"><i>${esc(qPrompt)}</i></div>
          <div class="scale-wrap" style="max-width:360px;margin:8px auto 0">${MG.renderScaleSvg(q.scene, 50, null, null)}</div>
          <p class="muted">${L('scaleHost')}</p>
        </div>`;
      }
      if (my) {
        return `<div class="section framed center">
          <span class="kicker">${L('scaleSent')}</span>
          <p class="muted italic">${L('scaleWait')}</p>
        </div>`;
      }
      return `<div class="section flush">
        <div class="prompt" style="font-size:1.25rem"><i>${esc(qPrompt)}</i></div>
        <div id="scale-mount"></div>
      </div>`;
    }
    const res = S.scaleResults || [];
    const unitLbl = pickLang(q.unitLabel, q.unitLabelEn);
    return `<div class="section flush">
      <span class="kicker">${L('scaleResults')}</span>
      <div class="scale-wrap" style="max-width:360px;margin:0 auto">${MG.renderScaleSvg(q.scene, q.target, q.target, res)}</div>
      ${unitLbl ? `<p class="muted center italic">${esc(unitLbl)}</p>` : ''}
      ${projectPlateHTML(tileForQuestion(q))}
      ${qExplain ? `<p class="explain-note">${esc(qExplain)}</p>` : ''}
      ${res.slice(0, 6).map((r, i) => `<div class="rank">
        <div class="pos">${i + 1}</div>
        <div class="who"><span class="row" style="gap:6px"><span class="dot" style="--c:${r.color}"></span><i>${esc(r.name)}</i></span><small>${r.val}% (Δ ${r.err}%)</small></div>
        <div class="move">+${r.pts}</div>
      </div>`).join('')}
    </div>`;
  }

  if (q.type === 'swipe') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="section flush">
          <span class="kicker">${L('swipeTag')}</span>
          <div class="prompt"><i>${esc(qPrompt)}</i></div>
          <p class="muted">${L('swipeHost')}</p>
        </div>`;
      }
      if (my) {
        return `<div class="section framed center">
          <span class="kicker">${L('swipeDone')}</span>
          <div class="move-big up">${my.right || 0} / ${my.total || 8}</div>
          <p class="muted">+${my.pts || 0} pts · ${L('tapialWait')}</p>
        </div>`;
      }
      return `<div class="section flush">
        <div class="prompt" style="font-size:1.2rem"><i>${esc(qPrompt)}</i></div>
        <div id="swipe-mount"></div>
      </div>`;
    }
    const board = S.skillBoard || [];
    return `<div class="section flush">
      <h2><i>${L('swipeTop')}</i></h2>
      ${board.length ? board.slice(0, 8).map((b, i) => `<div class="rank">
        <div class="pos">${i + 1}</div>
        <div class="who"><i>${esc(b.name)}</i><small>${esc(teamName(teamOf(b.team)))} · ${b.right || 0}/${b.total || 8}${b.streak >= 2 ? ` · ×${b.streak}` : ''}</small></div>
        <div class="move">+${b.pts}</div>
      </div>`).join('') : `<p class="muted">${L('swipeEmpty')}</p>`}
    </div>`;
  }

  if (q.type === 'dibuja') {
    const isDrawer = interactive && S.you && S.you.isDrawer;
    const artistName = S.drawer ? S.drawer.name : '—';
    const secretTxt = pickLang(q.secret, q.secretEn);
    if (S.phase === 'question') {
      if (isDrawer) {
        return `<div class="section flush">
          <span class="kicker" style="color:var(--density)">${L('sketchSecret')}</span>
          <div class="prompt" style="font-size:1.4rem"><i>${esc(secretTxt || '')}</i></div>
          <div id="sketch-pad-mount"></div>
        </div>`;
      }
      const letters = ['A', 'B', 'C', 'D'];
      const opts = interactive ? (qOptions || []).map((o, i) => {
        let cls = 'opt';
        if (my && my.choice === i) cls += ' chosen';
        const attr = !my ? `data-act="answer" data-v="${i}"` : '';
        return `<button class="${cls}" ${attr} ${my ? 'disabled' : ''}><span class="opt-idx">${letters[i]}.</span><span>${esc(o)}</span></button>`;
      }).join('') : '';
      return `<div class="section flush">
        <div class="row between"><span class="kicker">${L('sketchTag')}</span><span class="muted italic">${L('sketchArtist')} ${esc(artistName)}</span></div>
        <div id="sketch-view-mount"></div>
        ${interactive ? `<div class="opts">${opts}</div>` : `<p class="muted center italic">${L('sketchWait')}</p>`}
      </div>`;
    }
    // Reveal for dibuja
    const rightAns = (qOptions && q.answer !== undefined) ? qOptions[q.answer] : (secretTxt || '');
    return `<div class="section flush">
      <div class="row between"><span class="kicker">${L('sketchArtist')} ${esc(artistName)}</span><span class="star-pill">${esc(rightAns)}</span></div>
      <div id="sketch-view-mount"></div>
      ${isDrawer && my ? `<p class="muted center">${L('sketchYouDrew')} ${my.guessedBy || 0} · +${my.pts || 0} pts</p>` : ''}
      ${projectPlateHTML(tileForQuestion(q))}
      ${qExplain ? `<p class="explain-note">${esc(qExplain)}</p>` : ''}
    </div>`;
  }

  if (q.type === 'tapial') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="section flush">
          <span class="kicker">${L('tapialTag')}</span>
          <div class="prompt"><i>${esc(qPrompt)}</i></div>
          <p class="muted">${L('tapialHost')}</p>
        </div>`;
      }
      if (my) {
        return `<div class="section framed center">
          <span class="kicker">${L('tapialDone')}</span>
          <div class="move-big up">${my.layers || 0} <span style="font-size:1.3rem">${L('layersWord')}</span></div>
          <p class="muted">+${my.pts || 0} pts · ${L('tapialWait')}</p>
        </div>`;
      }
      return `<div class="section flush">
        <div class="prompt" style="font-size:1.25rem"><i>${esc(qPrompt)}</i></div>
        <div id="tapial-mount"></div>
      </div>`;
    }
    const board = S.tapialBoard || [];
    return `<div class="section flush">
      <h2><i>${L('tapialTop')}</i></h2>
      ${board.length ? board.slice(0, 8).map((b, i) => {
        const tm = teamOf(b.team);
        return `<div class="rank">
          <div class="pos">${i + 1}</div>
          <div class="who"><i>${esc(b.name)}</i><small>${esc(teamName(tm))} · ${b.layers} ${L('layersWord')}</small></div>
          <div class="move">+${b.pts}</div>
        </div>`;
      }).join('') : `<p class="muted">${L('tapialEmpty')}</p>`}
    </div>`;
  }

  // Trivia / Adivina / VF
  const letters = ['A', 'B', 'C', 'D'];
  const clues = qClues ? `<div class="clues">${qClues.map((c, i) => `<div class="clue ${reveal ? '' : 'hidden'}" data-clue="${i}">${esc(c)}</div>`).join('')}</div>` : '';
  const opts = (qOptions || []).map((o, i) => {
    let cls = 'opt';
    if (reveal) cls += i === q.answer ? ' right' : my && my.choice === i ? ' wrong' : ' dim';
    else if (my && my.choice === i) cls += ' chosen';
    const attr = interactive && !my && !reveal ? `data-act="answer" data-v="${i}"` : '';
    const idxTag = (qOptions || []).length > 2 ? `<span class="opt-idx">${letters[i] || i + 1}.</span>` : '';
    return `<button class="${cls}" ${attr} ${interactive && (my || reveal) ? 'disabled' : ''}>${idxTag}<span>${esc(o)}</span></button>`;
  }).join('');

  return `<div class="section flush">
    <div class="prompt">${esc(qPrompt)}</div>
    ${clues}
    <div class="opts ${(qOptions || []).length === 2 ? 'two' : ''}">${opts}</div>
    ${reveal ? projectPlateHTML(tileForQuestion(q)) : ''}
    ${reveal && qExplain ? `<p class="explain-note">${esc(qExplain)}</p>` : ''}
  </div>`;
}

function rankingHTML(mineTeam) {
  const r = S.result;
  return `<div class="index-head"><span>${L('colPos')}</span><span>${L('colTeam')}</span><span>${L('colMove')}</span></div>` +
    r.ranking.map((x) => {
      const t = teamOf(x.teamId);
      const mv = x.delta !== undefined ? x.delta : x.to - x.from;
      const tl = S.loopBoard ? tileOf(x.to) : null;
      const txt = pickLang(x.text, x.textEn);
      return `<div class="rank ${x.teamId === mineTeam ? 'mine' : ''}">
        <div class="pos">${x.rank + 1}</div>
        <div class="who">
          <div class="row" style="gap:8px">${teamTag(t)}${x.earnedStar ? `<span class="star-pill">${L('starEarned')}</span>` : ''}</div>
          <small>${x.score} pts · ${esc(txt)}${tl ? ` — ${String(tl.id).padStart(2, '0')} ${esc(tileName(tl))}` : ''}</small>
        </div>
        <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? '+' + mv : mv < 0 ? '−' + Math.abs(mv) : '0'}</div>
      </div>`;
    }).join('');
}

// ---------- Host Views (Desktop / TV) ----------
function hostLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  const c = S.config;
  const typeBoxes = Object.entries(S.types).map(([k, v]) => `<label class="chip" style="--c:#000"><input type="checkbox" name="types" value="${k}" ${c.types.includes(k) ? 'checked' : ''}> <i>${esc(pickLang(v.label, v.labelEn))}</i></label>`).join('');
  const num = (n, label, v, min, max) => `<label class="field">${label}<input type="number" name="${n}" value="${v}" min="${min}" max="${max}" inputmode="numeric"></label>`;
  return `<div class="grid2">
    <div class="section framed center" style="gap:14px">
      <span class="kicker">${L('scanSub')} ${esc(location.host)}</span>
      <div class="big-code">${S.code}</div>
      <img class="qr" alt="QR" src="${qrData(joinUrl)}">
      <p class="muted" style="word-break:break-all;font-size:0.88rem">${esc(joinUrl)}</p>
    </div>
    <div class="section flush">
      <div class="row between">
        <h2>${L('teamsHeading')} <span class="muted italic">(${S.players.length} ${L('playersWord')})</span></h2>
        <button class="primary" data-act="start" ${S.players.length ? '' : 'disabled'}>${L('startBtn')}</button>
      </div>
      ${teamsListHTML(true)}
    </div>
  </div>
  <form id="cfg" class="section" onsubmit="return false">
    <span class="kicker">${L('settings')}</span>
    <div class="cfg-grid">
      ${num('teamCount', L('cfgTeams'), c.teams.length, 2, 8)}
      ${num('rounds', L('cfgRounds'), c.rounds, 1, 20)}
      ${num('perRound', L('cfgPerRound'), c.perRound, 1, 6)}
      ${num('seconds', L('cfgSeconds'), c.seconds, 5, 60)}
      ${num('board', L('cfgBoard'), c.board, 10, 100)}
      ${num('moveSeconds', L('cfgPause'), c.moveSeconds, 10, 300)}
    </div>
    <div class="cfg-grid">${c.teams.map((t, i) => `<label class="field"><span><span class="dot" style="--c:${t.color}"></span> ${L('cfgTeamPrefix')} ${i + 1}</span><input type="text" name="tn${i}" value="${esc(t.name)}" maxlength="20"></label>`).join('')}</div>
    <div class="stack"><span class="kicker">${L('activeMinigames')}</span><div class="chips">${typeBoxes}</div></div>
  </form>`;
}

function hostView() {
  const p = S.phase;
  const head = `<div class="row between" style="padding-bottom:14px;border-bottom:1px solid var(--rule)">
    <div class="wordmark-inline">Tatiana Bilbao ESTUDIO <span class="muted italic">· ${L('boardGame')}</span></div>
    <span class="kicker">${L('room')} ${S.code}</span>
  </div>`;
  let body = '';
  if (p === 'lobby') body = hostLobby();
  else if (p === 'question' || p === 'vote' || p === 'reveal') {
    const total = S.players.filter((x) => x.connected).length;
    const statusTitle = p === 'vote' ? `${L('voted')} ${S.answered} / ${total}` : p === 'question' ? `${L('ready')} ${S.answered} / ${total}` : L('results');
    body = `${roundHeader()}${timerHTML()}
      <div class="grid2 grid-asymm">
        <div>${questionHTML(false)}</div>
        <div class="section flush">
          <div class="row between">
            <h3><i>${statusTitle}</i></h3>
            <button class="ghost small" data-act="next">${p === 'reveal' ? L('nextNow') : L('skipStep')}</button>
          </div>
          ${standingsHTML(false, false)}
        </div>
      </div>`;
  } else if (p === 'roundResult') {
    body = `${roundHeader()}${timerHTML()}
      <div class="row between">
        <div><h2><i>${L('moveHeading')}</i></h2><p class="muted">${L('moveDesc')}</p></div>
        <button class="primary" data-act="next">${S.finishing ? L('seeWinner') : L('nextRound')}</button>
      </div>
      ${diceAndEventBannerHTML()}
      <div class="grid2 grid-asymm">
        <div class="section flush">
          <span class="kicker">${L('roundRanking')}</span>
          ${rankingHTML()}
          <div class="row" style="margin-top:14px">
            <button class="accent-social small" data-act="dice" data-v="normal">${L('diceNormal')}</button>
            <button class="ghost small" data-act="dice" data-v="tapial">${L('diceTapial')}</button>
            <button class="ghost small" data-act="dice" data-v="obra">${L('diceObra')}</button>
            <button class="accent-event small" data-act="event">${L('eventBtn')}</button>
          </div>
        </div>
        ${standingsHTML(true, false)}
      </div>`;
  } else if (p === 'finished') {
    const w = teamOf(S.winner);
    body = `<div class="move-hero">
      <span class="kicker">${L('winnerEyebrow')}</span>
      <h1><span class="dot" style="--c:${w.color};width:16px;height:16px;margin-right:8px"></span><i>${esc(teamName(w))}</i></h1>
      <p class="muted">${L('winnerDesc')} · ${(S.stars && S.stars[w.id]) || 0} ${L('goldenModels')}</p>
      <button class="primary" style="margin-top:8px" data-act="reset">${L('playAgain')}</button>
    </div>
    ${awardsHTML()}
    ${standingsHTML(false, false)}`;
  }

  const bar = bottomBarHTML(
    `<a class="bar-btn" href="/tablero/" target="_blank">${L('openBoard')}</a>`,
    `${langBarBtn()}${audioBarBtn()}<button class="bar-btn" data-act="reset">+ ${L('reset')}</button>`
  );
  return head + body + bar;
}

// ---------- Player Views (Mobile-First) ----------
function awardsHTML() {
  const a = S.awards;
  if (!a || !a.length) return '';
  return `<div class="section flush"><span class="kicker">${L('awardsTitle')}</span>${a.map((x) => {
    const t = teamOf(x.team);
    return `<div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line,#ddd)"><span><span class="dot" style="--c:${t.color}"></span> <i>${esc(x.name)}</i><br><span class="muted" style="font-size:0.86rem">${L('award_' + x.key)}</span></span><b>${x.pts} pts</b></div>`;
  }).join('')}</div>`;
}

function playerView() {
  const me = S.you, t = teamOf(me.team), p = S.phase;
  const idx = S.pos[t.id] || 0;
  const tl = S.loopBoard ? tileOf(idx) : null;
  const barLeft = `<span class="dot" style="--c:${t.color}"></span><i>${esc(teamName(t))}</i>${tl ? `<span class="muted" style="font-size:0.86rem">· ${String(tl.id).padStart(2, '0')}</span>` : ''}`;
  const bar = bottomBarHTML(barLeft, `${langBarBtn()}${audioBarBtn()}`);

  if (p === 'lobby') {
    return `<div class="top-meta">
        <div class="wordmark-inline">Tatiana Bilbao ESTUDIO</div>
        <span class="kicker">${L('room')} ${S.code}</span>
      </div>
      <div class="section flush">
        <span class="kicker">${esc(me.name)}</span>
        <h1><i>${L('youAreIn')}</i></h1>
        <p class="muted">${L('waitingHost')}</p>
      </div>
      <div class="section">
        <span class="kicker">${L('switchTeam')}</span>
        <div class="chips">${S.config.teams.map((x) => chip(x, x.id === me.team, `data-act="pickteam" data-v="${x.id}"`)).join('')}</div>
      </div>
      <div class="section">
        <span class="kicker">${L('playersTitle')} (${S.players.length})</span>
        ${teamsListHTML(false)}
      </div>` + bar;
  }
  if (p === 'question' || p === 'vote') {
    const customTypes = ['collage', 'tapial', 'mapa', 'escala', 'swipe', 'dibuja'];
    const waitNote = p === 'question' && me.answer && !customTypes.includes(S.q.type)
      ? `<p class="muted center italic">${L('answerSent')}</p>` : '';
    return roundHeader() + timerHTML() + questionHTML(true) + waitNote + bar;
  }
  if (p === 'reveal') {
    let banner = '';
    const customReveal = ['collage', 'tapial', 'mapa', 'escala', 'swipe'];
    if (S.q && !customReveal.includes(S.q.type) && !(S.q.type === 'dibuja' && me.isDrawer)) {
      const a = me.answer, ok = a && a.choice === S.q.answer;
      banner = `<div class="verdict-row">
        <span class="verdict ${ok ? 'good' : 'bad'}">${!a ? L('noAnswer') : ok ? L('correct') : L('wrong')}</span>
        <span class="kicker" style="color:${ok ? 'var(--domesticity)' : 'var(--muted)'}">+${a ? (a.pts ?? 0) : 0} pts</span>
      </div>`;
    }
    return roundHeader() + banner + questionHTML(true) + bar;
  }
  if (p === 'roundResult') {
    const mine = S.result.ranking.find((x) => x.teamId === me.team);
    const mv = mine ? (mine.delta !== undefined ? mine.delta : mine.to - mine.from) : 0;
    const curTl = mine && S.loopBoard ? tileOf(mine.to) : null;
    const big = mine
      ? `<div class="move-hero">
          <span class="kicker">${L('yourTeam')} · ${esc(teamName(t))}</span>
          <div class="move-big ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? L('advance') + mv : mv < 0 ? L('retreat') + Math.abs(mv) : L('stay')}</div>
          <p class="muted">${esc(pickLang(mine.text, mine.textEn))}</p>
          ${curTl ? `<span class="star-pill">${L('spaceWord')} ${String(curTl.id).padStart(2, '0')} · ${esc(tileName(curTl))}</span>` : `<span class="kicker">${L('nowAtSpace')} ${mine.to + 1}</span>`}
        </div>${curTl ? projectPlateHTML(curTl) : ''}`
      : `<div class="section center"><p class="muted">${L('didNotPlay')}</p></div>`;
    return roundHeader() + timerHTML() + diceAndEventBannerHTML() + big +
      `<div class="section flush"><span class="kicker">${L('roundRanking')}</span>${rankingHTML(me.team)}</div>` +
      standingsHTML(false, true) +
      `<p class="muted center italic">${L('moveOnTable')}</p>` + bar;
  }
  if (p === 'finished') {
    const w = teamOf(S.winner);
    return `<div class="top-meta"><div class="wordmark-inline">Tatiana Bilbao ESTUDIO</div><span class="kicker">${L('room')} ${S.code}</span></div>
      <div class="move-hero">
        <span class="kicker">${L('winnerEyebrow')}</span>
        <h1><span class="dot" style="--c:${w.color};width:15px;height:15px;margin-right:8px"></span><i>${esc(teamName(w))}</i></h1>
        <p class="muted">${w.id === t.id ? L('yourTeamWon') : L('otherTeamWon')}</p>
      </div>` + awardsHTML() + standingsHTML(false, true) + bar;
  }
  return bar;
}

function homeView() {
  const bar = bottomBarHTML(
    `<a class="bar-btn" href="/tablero/">${L('openBoard')}</a>`,
    langBarBtn()
  );
  return `<div class="cat-strip">
      <span style="background:#f22100"></span><span style="background:#00a600"></span><span style="background:#ffce2f"></span><span style="background:#9625a6"></span>
      <span style="background:#a96800"></span><span style="background:#000000"></span><span style="background:#838383"></span><span style="background:#204aff"></span>
    </div>
    <div class="row between" style="align-items:flex-start">
      <div class="wordmark">Tatiana<br>Bilbao<br>ESTUDIO</div>
      <span class="kicker" style="text-align:right">${L('edition')}</span>
    </div>
    <img class="home-art" src="/tablero/ciudad-imaginaria.webp" alt="Tatiana Bilbao Estudio — Ciudad Imaginaria" onerror="this.style.display='none'">
    <p class="muted italic">${L('homeSub')}</p>
    <div class="section flush">
      <span class="kicker">${L('joinTitle')}</span>
      <input id="code" class="code" type="text" maxlength="4" placeholder="${L('codePh')}" autocomplete="off" autocapitalize="characters" value="${esc(qs.get('c') || '')}">
      <button class="primary" data-act="open">${L('enterPhone')}</button>
    </div>
    <div class="section">
      <span class="kicker">${L('hostTitle')}</span>
      <button class="ghost" data-act="create">${L('createRoom')}</button>
    </div>` + bar;
}

function joinView() {
  const teams = ctx.info.teams;
  const bar = bottomBarHTML(
    `<button class="bar-btn" data-act="home">${L('changeRoom')}</button>`,
    langBarBtn()
  );
  return `<div class="top-meta">
      <div class="wordmark-inline">Tatiana Bilbao ESTUDIO</div>
      <span class="kicker">${L('room')} ${ctx.code}</span>
    </div>
    <div class="section flush">
      <label class="field">${L('yourName')}<input id="name" type="text" maxlength="16" value="${esc(draftName)}" autocomplete="nickname"></label>
    </div>
    <div class="section">
      <span class="kicker">${L('pickTeam')}</span>
      <div class="chips">${chip({ name: L('auto'), nameEn: 'Automatic', color: '#838383' }, pickedTeam === 'auto', 'data-act="pickteam" data-v="auto"')}${teams.map((t) => chip(t, pickedTeam === t.id, `data-act="pickteam" data-v="${t.id}"`)).join('')}</div>
    </div>
    <button class="primary" data-act="join">${L('enterGame')}</button>` + bar;
}

function qrData(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(6, 2);
}

// ---------- Render & Interactive Minigame Mounting ----------
let lastSig = null;
// Firma de lo que realmente cambia la vista de un jugador. Con 40+ jugadores llegan estados cada ~150 ms;
// re-dibujar entonces borraba el boton justo cuando el dedo lo tocaba (toques perdidos) y reiniciaba animaciones.
function playerSig() {
  if (ctx.mode !== 'player' || !S || !S.you || toast) return null;
  const optionQ = S.phase === 'question' && S.q && Array.isArray(S.q.options) && S.q.type !== 'dibuja';
  if (!optionQ && S.phase !== 'vote') return null;
  return [S.code, S.phase, S.round, S.qIndex, S.q && S.q.id, JSON.stringify(S.you.answer), S.you.voted, S.you.team, lang, S.deadline].join('|');
}
let lastScreen = '';

function render(force) {
  const sig = playerSig();
  if (!force && sig && sig === lastSig) { tick(); return; }
  lastSig = sig;
  const isInteractiveQ = S && S.q && (
    (ctx.mode === 'player' && S.phase === 'question' && ['collage', 'tapial', 'mapa', 'escala', 'swipe'].includes(S.q.type) && !(S.you && S.you.answer)) ||
    (S.phase === 'question' && S.q.type === 'dibuja' && (ctx.mode === 'host' || (S.you && S.you.isDrawer)))
  );
  const widgetKey = isInteractiveQ
    ? `${ctx.mode}|${S.code}|${S.round}|${S.qIndex}|${S.q.id}|${lang}`
    : '';

  if (!force && widgetKey && widgetKey === activeWidget.key) {
    tick();
    return;
  }

  // Dynamic tatianabilbao.com category color on the fixed bottom bar for the player's team!
  let accent = '#000000';
  if (ctx.mode === 'player' && S && S.you) {
    const t = teamOf(S.you.team);
    if (t && t.color) accent = t.color === '#ffce2f' ? '#c99a00' : t.color;
  }
  document.documentElement.style.setProperty('--team-accent', accent);

  let html = '';
  $app.className = ctx.mode === 'host' ? 'host' : '';
  if (ctx.mode === 'home') html = homeView();
  else if (ctx.mode === 'join') html = joinView();
  else if (!S || S.code !== ctx.code) html = `<div class="section center"><p class="muted italic">${L('connecting')}</p></div>`;
  else html = ctx.mode === 'host' ? hostView() : playerView();
  if (toast) html = `<div class="toast">${esc(toast)}</div>` + html;

  const key = [ctx.mode, S && S.phase, S && S.round, S && S.qIndex, toast, lang].join('|');
  const ae = document.activeElement;
  const typing = ae && ae.tagName === 'INPUT' && ['text', 'number'].includes(ae.type) && document.hasFocus();
  if (!force && typing && $app.contains(ae) && key === lastKey) return;
  lastKey = key;
  $app.innerHTML = html;
  const screen = [ctx.mode, S && S.phase, S && S.round, S && S.qIndex].join('|');
  if (screen !== lastScreen) {
    lastScreen = screen;
    $app.classList.remove('enter'); void $app.offsetWidth; $app.classList.add('enter');
  }

  activeWidget = { key: '', autoFinish: null };
  if (S && S.q && MG) {
    if (widgetKey && S.q.type === 'collage') {
      const mount = document.getElementById('collage-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        const getCollage = MG.mountCollageEditor(mount, {
          initialPalette: S.q.palette,
          lang,
          onSubmit: (data) => { activeWidget.key = ''; send({ t: 'collageSubmit', bg: data.bg, items: data.items }); },
        });
        activeWidget.autoFinish = () => { const data = getCollage(); activeWidget.key = ''; send({ t: 'collageSubmit', bg: data.bg, items: data.items }); };
      }
    } else if (widgetKey && S.q.type === 'tapial') {
      const mount = document.getElementById('tapial-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        activeWidget.autoFinish = MG.mountTapialGame(mount, {
          theme: S.q.theme, lang,
          onProgress: ({ pts, layers }) => send({ t: 'tapialProgress', pts, layers }),
          onFinish: ({ pts, layers }) => { activeWidget.key = ''; send({ t: 'tapialScore', pts, layers }); },
        });
      }
    } else if (widgetKey && S.q.type === 'mapa') {
      const mount = document.getElementById('map-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        activeWidget.autoFinish = MG.mountMapGame(mount, {
          scope: S.q.mapScope, lang,
          onSubmit: ({ x, y }) => { activeWidget.key = ''; send({ t: 'pinSubmit', x, y }); },
        });
      }
    } else if (widgetKey && S.q.type === 'escala') {
      const mount = document.getElementById('scale-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        activeWidget.autoFinish = MG.mountScaleGame(mount, {
          scene: S.q.scene, lang,
          onSubmit: ({ val }) => { activeWidget.key = ''; send({ t: 'scaleSubmit', val }); },
        });
      }
    } else if (widgetKey && S.q.type === 'swipe') {
      const mount = document.getElementById('swipe-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        activeWidget.autoFinish = MG.mountSwipeGame(mount, {
          cards: S.q.cards || [],
          project: pickLang(S.q.project, S.q.projectEn),
          lang,
          onProgress: (st) => send({ t: 'swipeProgress', ...st }),
          onFinish: (st) => { activeWidget.key = ''; send({ t: 'swipeScore', ...st }); },
        });
      }
    } else if (S.q.type === 'dibuja') {
      const pad = document.getElementById('sketch-pad-mount');
      if (pad) {
        activeWidget.key = widgetKey;
        MG.mountSketchPad(pad, {
          lang,
          initialStrokes: S.strokes || [],
          onStroke: (st) => send({ t: 'drawStroke', ...st }),
          onClear: () => send({ t: 'drawClear' }),
        });
      }
      const viewer = document.getElementById('sketch-view-mount');
      if (viewer) {
        if (widgetKey) activeWidget.key = widgetKey;
        MG.mountSketchViewer(viewer, S.strokes || []);
      }
    }
  }
  tick();
}

function tick() {
  if (!S) return;
  const t = document.querySelector('[data-timer]');
  if (t && S.deadline) {
    const left = Math.max(0, S.deadline - nowS());
    const secs = Math.ceil(left / 1000);
    t.textContent = secs + ' s';
    const urgent = S.phase === 'question' && secs <= 5 && secs > 0;
    t.classList.toggle('urgent', urgent);
    const start = (S.phase === 'question' || S.phase === 'vote')
      ? S.qStart
      : S.phase === 'reveal'
      ? S.deadline - (S.q && S.q.type === 'collage' ? 8000 : 5000)
      : S.deadline - S.config.moveSeconds * 1000;
    const bar = document.querySelector('[data-bar]');
    const wrap = document.querySelector('[data-bar-wrap]');
    if (wrap) wrap.classList.toggle('urgent', urgent);
    if (bar) bar.style.width = Math.max(0, Math.min(100, (left / Math.max(1, S.deadline - start)) * 100)) + '%';

    if (activeWidget.autoFinish && left > 0 && left <= 900) {
      const fn = activeWidget.autoFinish;
      activeWidget.autoFinish = null;
      fn();
    }
  }
  if (S.phase === 'question' && S.q && S.q.clues) {
    const frac = (nowS() - S.qStart) / (S.config.seconds * 1000);
    document.querySelectorAll('[data-clue]').forEach((el) => {
      const i = Number(el.dataset.clue);
      el.classList.toggle('hidden', frac < i / S.q.clues.length);
    });
  }
}
setInterval(tick, 200);

// ---------- Init ----------
(function init() {
  const host = qs.get('host'), c = qs.get('c');
  if (host && LS.get('jm:host:' + host.toUpperCase())) return startHost(host.toUpperCase());
  if (c) return openJoin(c);
  render(true);
})();
