'use strict';
// Tatiana Bilbao ESTUDIO — Cliente multijugador bilingüe (ES / EN)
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
    edition: 'Edición Navidad',
    boardGame: 'Juego de Mesa',
    homeSub: 'Juego de Mesa — 27 proyectos de tatianabilbao.com · Monitos de barro + celulares',
    joinTitle: '+ Unirme a una sala',
    codePh: 'CÓDIGO',
    enterPhone: '+ Entrar con mi celular',
    hostTitle: '+ Anfitrión y Tablero Físico',
    createRoom: '+ Crear sala nueva',
    openBoard: '+ Abrir Tablero 60 × 60 cm en Español (Imprimir / Láser)',
    joinRoom: 'Unirse a partida',
    room: 'Sala',
    yourName: 'Tu nombre',
    pickTeam: 'Elige tu equipo (monito de barro)',
    auto: 'Automático',
    enterGame: '+ Entrar al juego',
    changeRoom: 'Cambiar de sala',
    connecting: 'Conectando a la sala…',
    writeName: 'Escribe tu nombre.',
    kicked: 'El anfitrión te sacó de la sala.',
    expired: 'La sala expiró.',
    confirmReset: '¿Reiniciar la partida?',
    reset: '+ Reiniciar',
    scanSub: 'Escanea con tu celular o entra a',
    openBoardSmall: '+ Tablero 60 × 60 cm (Imprimir / Láser)',
    teamsHeading: 'Equipos de Barro',
    playersWord: 'jugadores',
    startBtn: '▶ Empezar Juego',
    settings: 'Ajustes de la Partida',
    cfgTeams: 'Equipos (monitos)',
    cfgRounds: 'Rondas',
    cfgPerRound: 'Preguntas / ronda',
    cfgSeconds: 'Segundos (trivia)',
    cfgBoard: 'Casillas (27 = TBE)',
    cfgPause: 'Pausa tablero (s)',
    cfgTeamPrefix: 'Equipo',
    activeMinigames: 'Microjuegos activos',
    round: 'Ronda',
    time: 'Tiempo',
    voting: 'Votación',
    nextIn: 'Siguiente en',
    movePause: 'Pausa para mover monitos',
    voted: 'Votaron',
    ready: 'Listos',
    results: 'Resultados',
    nextNow: 'Siguiente ya ▸',
    skipStep: 'Saltar paso ▸',
    moveHeading: '🧱 ¡A mover los monitos de barro!',
    moveDesc: 'Avancen o retrocedan en el tablero físico. Si alguien cayó en Evento TBE o necesita dado, úsalos abajo.',
    roundRanking: 'Ranking de la Ronda',
    diceNormal: '🎲 Dado (1–6)',
    diceTapial: '🧱 Dado Tapial (1–3)',
    diceObra: '🚀 Dado Obra (4–8)',
    diceLblNormal: 'Dado TBE (1–6)',
    diceLblTapial: 'Dado Tapial (1–3)',
    diceLblObra: 'Dado Obra (4–8)',
    eventBtn: '✦ Ruleta Evento TBE',
    seeWinner: '🏆 Ver ganador final',
    nextRound: 'Siguiente ronda ▸',
    winnerEyebrow: '🏆 GRAN INAUGURACIÓN · EQUIPO GANADOR',
    winnerDesc: '¡El equipo campeón del estudio!',
    goldenModels: 'Maquetas de Oro',
    playAgain: '+ Jugar otra partida',
    youAreIn: '¡Estás dentro!',
    waitingHost: 'Esperando a que el anfitrión inicie la partida…',
    switchTeam: 'Elige tu equipo (monito de barro)',
    playersTitle: 'Jugadores',
    answerSent: 'Respuesta enviada. Esperando al resto…',
    noAnswer: 'Sin respuesta',
    correct: '¡Correcto!',
    wrong: 'Nop · +0',
    yourTeam: 'Tu equipo:',
    advance: 'Avanza +',
    retreat: 'Retrocede ',
    stay: 'Quieto',
    spaceWord: 'Casilla',
    nowAtSpace: 'Ahora en la casilla',
    didNotPlay: 'Tu equipo no jugó esta ronda.',
    moveOnTable: 'Muevan su monito de barro en la mesa.',
    yourTeamWon: '¡Ganó tu equipo!',
    otherTeamWon: 'Ganó otro equipo. ¡Revancha navideña!',
    boardTitle: 'Tablero TBE',
    circuit27: '(Circuito 27)',
    activeStar: '★ Hito activo:',
    starEarned: '🏆 +1 MAQUETA DE ORO',
    collageTag: '✂️ MICROJUEGO CREATIVO · COLLAGE EXPRÉS',
    collageWaitHost: 'Cada jugador está armando su collage arquitectónico en su celular.',
    collageSent: '✂️ ¡Collage enviado!',
    collageWaitVote: 'Esperando a que los demás terminen su obra para votar…',
    voteTitle: '🗳️ ¡Voten por el mejor Collage TBE!',
    voteDone: '¡Voto registrado! Esperando al resto…',
    votePrompt: 'Toca el collage más creativo (no puedes votar por el tuyo).',
    voteHost: 'Cada jugador está votando desde su celular.',
    workNum: 'Obra #',
    yours: ' (Tuya)',
    voteBtn: 'Votar',
    galleryResults: '🏆 Galería del Taller — Resultados',
    tapialTag: '🧱 MICROJUEGO DE HABILIDAD · APILA EL TAPIAL',
    tapialHost: 'Todos están levantando su muro de tierra compactada en tiempo real desde su celular.',
    tapialDone: '🧱 ¡Muro completado!',
    layersWord: 'pisos',
    tapialWait: 'Esperando a que los demás terminen su obra…',
    tapialTop: '🧱 Mejores Muros de Tapial',
    tapialEmpty: 'Nadie alcanzó a apilar bloques en esta ronda.',
  },
  en: {
    edition: 'Christmas Edition',
    boardGame: 'Board Game',
    homeSub: 'Board Game — 27 projects from tatianabilbao.com · Clay pawns + phones',
    joinTitle: '+ Join a room',
    codePh: 'CODE',
    enterPhone: '+ Join on my phone',
    hostTitle: '+ Host & Physical Board',
    createRoom: '+ Create new room',
    openBoard: '+ Open 60 × 60 cm Spanish Board (Print / Laser)',
    joinRoom: 'Join match',
    room: 'Room',
    yourName: 'Your name',
    pickTeam: 'Choose your team (clay pawn)',
    auto: 'Automatic',
    enterGame: '+ Enter game',
    changeRoom: 'Change room',
    connecting: 'Connecting to room…',
    writeName: 'Enter your name.',
    kicked: 'The host removed you from the room.',
    expired: 'This room has expired.',
    confirmReset: 'Reset the match?',
    reset: '+ Reset',
    scanSub: 'Scan with your phone or visit',
    openBoardSmall: '+ 60 × 60 cm Board (Print / Laser)',
    teamsHeading: 'Clay Pawn Teams',
    playersWord: 'players',
    startBtn: '▶ Start Game',
    settings: 'Match Settings',
    cfgTeams: 'Teams (pawns)',
    cfgRounds: 'Rounds',
    cfgPerRound: 'Questions / round',
    cfgSeconds: 'Seconds (trivia)',
    cfgBoard: 'Spaces (27 = TBE)',
    cfgPause: 'Board pause (s)',
    cfgTeamPrefix: 'Team',
    activeMinigames: 'Active minigames',
    round: 'Round',
    time: 'Time',
    voting: 'Voting',
    nextIn: 'Next in',
    movePause: 'Pause to move clay pawns',
    voted: 'Voted',
    ready: 'Ready',
    results: 'Results',
    nextNow: 'Next now ▸',
    skipStep: 'Skip step ▸',
    moveHeading: '🧱 Move your clay pawns!',
    moveDesc: 'Advance or step back on the physical board. Use the digital dice or TBE event wheel below when needed.',
    roundRanking: 'Round Ranking',
    diceNormal: '🎲 Die (1–6)',
    diceTapial: '🧱 Earth Die (1–3)',
    diceObra: '🚀 Studio Die (4–8)',
    diceLblNormal: 'TBE Die (1–6)',
    diceLblTapial: 'Rammed-Earth Die (1–3)',
    diceLblObra: 'Studio Die (4–8)',
    eventBtn: '✦ TBE Event Wheel',
    seeWinner: '🏆 See final winner',
    nextRound: 'Next round ▸',
    winnerEyebrow: '🏆 GRAND OPENING · WINNING TEAM',
    winnerDesc: 'Studio champions!',
    goldenModels: 'Golden Models',
    playAgain: '+ Play another match',
    youAreIn: 'You are in!',
    waitingHost: 'Waiting for the host to start the match…',
    switchTeam: 'Choose your team (clay pawn)',
    playersTitle: 'Players',
    answerSent: 'Answer sent. Waiting for everyone else…',
    noAnswer: 'No answer',
    correct: 'Correct!',
    wrong: 'Nope · +0',
    yourTeam: 'Your team:',
    advance: 'Advance +',
    retreat: 'Move back ',
    stay: 'Stay put',
    spaceWord: 'Space',
    nowAtSpace: 'Now on space',
    didNotPlay: 'Your team did not play this round.',
    moveOnTable: 'Move your clay pawn on the physical board.',
    yourTeamWon: 'Your team won!',
    otherTeamWon: 'Another team won. Holiday rematch!',
    boardTitle: 'TBE Board',
    circuit27: '(27-Space Loop)',
    activeStar: '★ Active Milestone:',
    starEarned: '🏆 +1 GOLDEN MODEL',
    collageTag: '✂️ CREATIVE MINIGAME · EXPRESS COLLAGE',
    collageWaitHost: 'Everyone is building their architectural collage on their phone.',
    collageSent: '✂️ Collage submitted!',
    collageWaitVote: 'Waiting for others to finish before voting…',
    voteTitle: '🗳️ Vote for the best TBE Collage!',
    voteDone: 'Vote recorded! Waiting for everyone else…',
    votePrompt: 'Tap the most creative collage (you cannot vote for your own).',
    voteHost: 'Everyone is voting from their phones.',
    workNum: 'Work #',
    yours: ' (Yours)',
    voteBtn: 'Vote',
    galleryResults: '🏆 Studio Gallery — Results',
    tapialTag: '🧱 SKILL MINIGAME · STACK THE RAMMED EARTH',
    tapialHost: 'Everyone is stacking their rammed-earth wall live on their phone.',
    tapialDone: '🧱 Wall complete!',
    layersWord: 'layers',
    tapialWait: 'Waiting for everyone else to finish…',
    tapialTop: '🧱 Tallest Rammed-Earth Walls',
    tapialEmpty: 'Nobody stacked blocks this round.',
  },
};
const L = (k) => (I18N[lang] && I18N[lang][k]) || I18N.es[k] || k;
const pickLang = (es, en) => (lang === 'en' && en ? en : es);

// Cargar metadatos del tablero arquitectonico TBE (27 casillas)
fetch('/tablero/board-data.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (d) { boardData = d; if (S) render(true); }
}).catch(() => {});

// ---------- Red ----------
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

// ---------- Acciones ----------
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

// ---------- Helpers de vista ----------
const teamOf = (id) => S.config.teams.find((t) => t.id === id) || { name: '?', color: '#999', emoji: '●' };
const teamName = (t) => pickLang(t.name, t.nameEn);
const tileOf = (idx) => (boardData && boardData.tiles[idx]) || { id: idx + 1, name: `${L('spaceWord')} ${idx + 1}`, nameEn: `Space ${idx + 1}` };
const tileName = (tl) => pickLang(tl.name, tl.nameEn);
const teamEmoji = (t) => (t && t.emoji && t.emoji !== '●' ? t.emoji + ' ' : '');
const chip = (t, on, act) => `<button class="chip ${on ? 'on' : ''}" ${act || ''}><span class="dot" style="--c:${t.color}"></span>${teamEmoji(t)}${esc(teamName(t))}</button>`;
const teamTag = (t) => `<span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span><b>${teamEmoji(t)}${esc(teamName(t))}</b></span>`;
const muteBtn = () => `<button class="ghost small" data-act="mute">${MG && MG.SFX.isMuted() ? '🔇' : '🔊'}</button>`;
const langBtn = () => `<button class="ghost small" data-act="lang" title="Español / English">${lang === 'es' ? 'ES / EN' : 'EN / ES'}</button>`;

function boardHTML() {
  if (S.loopBoard && boardData && window.TBEBoardSVG) {
    const teamPositions = S.config.teams.map((t) => ({
      id: t.id,
      name: teamName(t),
      color: t.color,
      emoji: t.emoji || '●',
      tileId: (S.pos[t.id] || 0) + 1,
    }));
    const svg = window.TBEBoardSVG.renderBoardSvg(boardData, {
      mode: 'art',
      lang,
      artHref: '/tablero/city-drawing-tbe.jpg',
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
    h += `<div class="cell ${i === n - 1 ? 'end' : ''}">${i === 0 ? 'S' : i === n - 1 ? '🏁' : i + 1}${toks}</div>`;
  }
  return h + '</div>';
}

function standingsHTML(withManualControls) {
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
    return `<div class="row between" style="width:100%;padding:6px 8px;border:1px solid var(--line);background:#fff">
      <span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span><b>${esc(teamName(t))}</b> <span class="muted">#${String(idx + 1).padStart(2, '0')}${tl ? ' · ' + esc(tileName(tl)) : ''}</span></span>
      <span class="row" style="gap:8px">${S.loopBoard ? `<span class="star-pill">🏆 ${st}</span>` : ''}${ctrl}</span>
    </div>`;
  }).join('');

  return `<div class="card">
    <div class="row between">
      <h3>${L('boardTitle')} ${S.loopBoard ? L('circuit27') : ''}</h3>
      ${starTileInfo ? `<span class="star-pill">${L('activeStar')} #${String(starTileInfo.id).padStart(2, '0')} ${esc(tileName(starTileInfo))}</span>` : ''}
    </div>
    ${boardHTML()}
    <div style="display:flex;flex-direction:column;gap:6px">${rows}</div>
  </div>`;
}

function teamsListHTML(withKick) {
  return `<div class="grid2">${S.config.teams.map((t) => {
    const ps = S.players.filter((p) => p.team === t.id);
    return `<div class="team-box"><h3><span class="dot" style="--c:${t.color}"></span>${teamEmoji(t)}${esc(teamName(t))} <span class="muted">${ps.length}</span></h3><div class="names">${ps.map((p) => `<span class="name ${p.connected ? '' : 'off'}">${esc(p.name)}${withKick ? ` <a data-act="kick" data-v="${p.id}" style="cursor:pointer">✕</a>` : ''}</span>`).join('') || '<span class="muted">—</span>'}</div></div>`;
  }).join('')}</div>`;
}

const timerHTML = () => {
  const lbl = S.phase === 'question' ? L('time') : S.phase === 'vote' ? L('voting') : S.phase === 'reveal' ? L('nextIn') : L('movePause');
  return `<div class="row between"><span class="muted">${lbl}</span><span class="timer" data-timer></span></div><div class="bar"><i data-bar></i></div>`;
};

const header = () => {
  const ty = S.types[S.roundType] || {};
  const tyLbl = pickLang(ty.label, ty.labelEn);
  const controls = ctx.mode === 'player' ? `${langBtn()}${muteBtn()}` : '';
  return `<div class="row between"><span class="mono">${L('room')} <b>${S.code}</b></span><span class="row" style="gap:8px"><span class="muted">${L('round')} ${S.round + 1}/${S.config.rounds}${S.q ? ` · ${ty.emoji || ''} ${esc(tyLbl || '')} ${S.qIndex + 1}/${S.qCount}` : ''}</span>${controls}</span></div>`;
};

function diceAndEventBannerHTML() {
  let out = '';
  if (S.lastDice && Date.now() + offset - S.lastDice.at < 45000) {
    const label = S.lastDice.special === 'tapial' ? L('diceLblTapial') : S.lastDice.special === 'obra' ? L('diceLblObra') : L('diceLblNormal');
    out += `<div class="card dice-banner center"><span class="mono">${label}</span><div style="font-size:2.8rem;font-weight:900;line-height:1">🎲 ${S.lastDice.value}</div></div>`;
  }
  if (S.lastEvent && Date.now() + offset - S.lastEvent.at < 60000) {
    out += `<div class="card event-banner"><h3>${esc(pickLang(S.lastEvent.title, S.lastEvent.titleEn))}</h3><p>${esc(pickLang(S.lastEvent.desc, S.lastEvent.descEn))}</p></div>`;
  }
  return out;
}

// ---------- Render de microjuegos ----------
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
        return `<div class="card hero">
          <span class="mono">${L('collageTag')}</span>
          <div class="prompt">${esc(qPrompt)}</div>
          <p class="muted">${esc(qHint || L('collageWaitHost'))}</p>
        </div>`;
      }
      if (my && my.submitted) {
        return `<div class="card center hero"><h2>${L('collageSent')}</h2><p class="muted">${L('collageWaitVote')}</p></div>`;
      }
      return `<div class="card">
        <div class="prompt">${esc(qPrompt)}</div>
        <p class="muted">${esc(qHint || '')}</p>
        <div id="collage-mount" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>`;
    }
    if (S.phase === 'vote') {
      const list = S.gallery || [];
      const myPid = S.you && S.you.id;
      const myVote = S.you && S.you.voted;
      return `<div class="card">
        <h3>${L('voteTitle')}</h3>
        <p class="muted">${interactive ? (myVote ? L('voteDone') : L('votePrompt')) : L('voteHost')}</p>
        <div class="gallery-grid">
          ${list.map((c, idx) => {
            const isMine = myPid && c.pid === myPid;
            const canVote = interactive && !myVote && (!isMine || list.length === 1);
            return `<div class="gallery-card ${myVote === c.pid ? 'voted' : ''}">
              <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
              <div class="row between">
                <span class="mono">${L('workNum')}${idx + 1}${isMine ? L('yours') : ''}</span>
                ${canVote ? `<button class="small primary" data-act="vote" data-v="${c.pid}">${L('voteBtn')}</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }
    const sorted = (S.gallery || []).slice().sort((a, b) => (b.votes || 0) - (a.votes || 0));
    return `<div class="card">
      <h3>${L('galleryResults')}</h3>
      <div class="gallery-grid">
        ${sorted.map((c, i) => {
          const tm = teamOf(c.team);
          return `<div class="gallery-card ${i === 0 ? 'winner' : ''}">
            <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
            <div><b>${i === 0 ? '🥇 ' : ''}${esc(c.author)}</b></div>
            <div class="row between"><span class="muted">${esc(teamName(tm))}</span><span class="star-pill">❤️ ${c.votes || 0} · +${c.pts || 0}</span></div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  if (q.type === 'tapial') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="card hero">
          <span class="mono">${L('tapialTag')}</span>
          <div class="prompt">${esc(qPrompt)}</div>
          <p class="muted">${L('tapialHost')}</p>
        </div>`;
      }
      if (my) {
        return `<div class="card center hero">
          <h2>${L('tapialDone')}</h2>
          <div class="verdict good">${my.layers || 0} ${L('layersWord')} · ${my.pts || 0} pts</div>
          <p class="muted">${L('tapialWait')}</p>
        </div>`;
      }
      return `<div class="card">
        <div class="prompt">${esc(qPrompt)}</div>
        <div id="tapial-mount"></div>
      </div>`;
    }
    const board = S.tapialBoard || [];
    return `<div class="card">
      <h3>${L('tapialTop')}</h3>
      ${board.length ? board.slice(0, 8).map((b, i) => {
        const tm = teamOf(b.team);
        return `<div class="rank">
          <div class="pos">${i + 1}</div>
          <div class="who"><b>${esc(b.name)}</b> <small>${esc(teamName(tm))} · ${b.layers} ${L('layersWord')}</small></div>
          <div class="star-pill">+${b.pts} pts</div>
        </div>`;
      }).join('') : `<p class="muted">${L('tapialEmpty')}</p>`}
    </div>`;
  }

  const clues = qClues ? `<div class="clues">${qClues.map((c, i) => `<div class="clue ${reveal ? '' : 'hidden'}" data-clue="${i}">${esc(c)}</div>`).join('')}</div>` : '';
  const opts = (qOptions || []).map((o, i) => {
    let cls = 'opt';
    if (reveal) cls += i === q.answer ? ' right' : my && my.choice === i ? ' wrong' : ' dim';
    else if (my && my.choice === i) cls += ' chosen';
    const attr = interactive && !my && !reveal ? `data-act="answer" data-v="${i}"` : '';
    return `<button class="${cls}" ${attr} ${interactive && (my || reveal) ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  return `<div class="card">
    ${q.image ? `<div class="big-emoji">${/^https?:|^\//.test(q.image) ? `<img src="${esc(q.image)}" alt="" style="max-width:100%;max-height:220px">` : esc(q.image)}</div>` : ''}
    <div class="prompt">${esc(qPrompt)}</div>${clues}
    <div class="opts ${(qOptions || []).length === 2 ? 'two' : ''}">${opts}</div>
    ${reveal && qExplain ? `<p class="muted">💡 ${esc(qExplain)}</p>` : ''}
  </div>`;
}

function rankingHTML(mineTeam) {
  const r = S.result;
  return r.ranking.map((x) => {
    const t = teamOf(x.teamId);
    const mv = x.delta !== undefined ? x.delta : x.to - x.from;
    const tl = S.loopBoard ? tileOf(x.to) : null;
    const txt = pickLang(x.text, x.textEn);
    return `<div class="rank ${x.teamId === mineTeam ? 'mine' : ''}">
      <div class="pos">${x.rank + 1}</div>
      <div class="who">
        ${teamTag(t)} ${x.earnedStar ? `<span class="star-pill">${L('starEarned')}</span>` : ''}
        <small>${x.score} pts · ${esc(txt)}${tl ? ` → #${String(tl.id).padStart(2, '0')} ${esc(tileName(tl))}` : ''}</small>
      </div>
      <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? '+' + mv : mv}</div>
    </div>`;
  }).join('');
}

// ---------- Pantallas Host ----------
function hostLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  const c = S.config;
  const typeBoxes = Object.entries(S.types).map(([k, v]) => `<label class="chip"><input type="checkbox" name="types" value="${k}" ${c.types.includes(k) ? 'checked' : ''}> ${v.emoji} ${esc(pickLang(v.label, v.labelEn))}</label>`).join('');
  const num = (n, label, v, min, max) => `<label class="field">${label}<input type="number" name="${n}" value="${v}" min="${min}" max="${max}" inputmode="numeric"></label>`;
  return `<div class="grid2">
    <div class="card center hero">
      <span class="mono">${L('scanSub')} ${esc(location.host)}</span>
      <div class="big-code">${S.code}</div>
      <img class="qr" alt="QR" src="${qrData(joinUrl)}">
      <p class="muted" style="word-break:break-all">${esc(joinUrl)}</p>
      <a class="btn ghost small" href="/tablero/" target="_blank">${L('openBoardSmall')}</a>
    </div>
    <div class="card">
      <h2>${L('teamsHeading')} (${S.players.length} ${L('playersWord')})</h2>
      ${teamsListHTML(true)}
      <button class="primary" data-act="start" ${S.players.length ? '' : 'disabled'}>${L('startBtn')}</button>
    </div>
  </div>
  <form id="cfg" class="card" onsubmit="return false">
    <h3>${L('settings')}</h3>
    <div class="row">
      ${num('teamCount', L('cfgTeams'), c.teams.length, 2, 8)}
      ${num('rounds', L('cfgRounds'), c.rounds, 1, 20)}
      ${num('perRound', L('cfgPerRound'), c.perRound, 1, 6)}
      ${num('seconds', L('cfgSeconds'), c.seconds, 5, 60)}
      ${num('board', L('cfgBoard'), c.board, 10, 100)}
      ${num('moveSeconds', L('cfgPause'), c.moveSeconds, 10, 300)}
    </div>
    <div class="row">${c.teams.map((t, i) => `<label class="field" style="width:130px"><span><span class="dot" style="--c:${t.color}"></span> ${L('cfgTeamPrefix')} ${i + 1}</span><input type="text" name="tn${i}" value="${esc(t.name)}" maxlength="20"></label>`).join('')}</div>
    <div><div class="muted" style="margin-bottom:6px">${L('activeMinigames')}</div><div class="chips">${typeBoxes}</div></div>
  </form>`;
}

function hostView() {
  const p = S.phase;
  const head = `<div class="row between" style="border-bottom:1px solid #e5e5e5;padding-bottom:10px">
    <div class="wordmark">Tatiana Bilbao ESTUDIO <span class="muted" style="font-style:italic">· ${L('boardGame')}</span></div>
    <span class="row">${langBtn()}${muteBtn()}<button class="ghost small" data-act="reset">${L('reset')}</button></span>
  </div>`;
  if (p === 'lobby') return head + hostLobby();
  let body = '';
  if (p === 'question' || p === 'vote' || p === 'reveal') {
    const total = S.players.filter((x) => x.connected).length;
    const statusTitle = p === 'vote' ? `${L('voted')} ${S.answered}/${total}` : p === 'question' ? `${L('ready')} ${S.answered}/${total}` : L('results');
    body = `<div class="card">${header()}${timerHTML()}</div>
      <div class="grid2">
        <div>${questionHTML(false)}</div>
        <div class="card">
          <h3>${statusTitle}</h3>
          <button class="ghost" data-act="next">${p === 'reveal' ? L('nextNow') : L('skipStep')}</button>
          ${standingsHTML(false)}
        </div>
      </div>`;
  } else if (p === 'roundResult') {
    body = `<div class="card hero">${header()}<h2>${L('moveHeading')}</h2><p class="muted">${L('moveDesc')}</p></div>
      ${diceAndEventBannerHTML()}
      <div class="grid2">
        <div class="card">
          <h3>${L('roundRanking')}</h3>
          ${rankingHTML()}
          <div class="row" style="margin-top:8px">
            <button class="gold small" data-act="dice" data-v="normal">${L('diceNormal')}</button>
            <button class="ghost small" data-act="dice" data-v="tapial">${L('diceTapial')}</button>
            <button class="ghost small" data-act="dice" data-v="obra">${L('diceObra')}</button>
            <button class="purple small" data-act="event">${L('eventBtn')}</button>
          </div>
        </div>
        ${standingsHTML(true)}
      </div>
      <div class="card">${timerHTML()}<button class="primary" data-act="next">${S.finishing ? L('seeWinner') : L('nextRound')}</button></div>`;
  } else if (p === 'finished') {
    const w = teamOf(S.winner);
    body = `<div class="card center hero">
      <span class="mono">${L('winnerEyebrow')}</span>
      <h1><span class="dot" style="--c:${w.color};width:18px;height:18px;margin-right:8px"></span>${esc(teamName(w))}</h1>
      <p>${L('winnerDesc')} (${(S.stars && S.stars[w.id]) || 0} ${L('goldenModels')})</p>
    </div>
    ${standingsHTML(false)}
    <button class="primary" data-act="reset">${L('playAgain')}</button>`;
  }
  return head + body;
}

// ---------- Pantallas Jugador (Celular) ----------
function playerView() {
  const me = S.you, t = teamOf(me.team), p = S.phase;
  const top = `<div class="row between"><span class="mono">${L('room')} <b>${S.code}</b></span><span class="row">${teamTag(t)} <span class="muted">· ${esc(me.name)}</span>${langBtn()}${muteBtn()}</span></div>`;
  if (p === 'lobby') {
    return top + `<div class="card center hero"><h2>${L('youAreIn')}</h2><p class="muted">${L('waitingHost')}</p></div>
      <div class="card"><h3>${L('switchTeam')}</h3><div class="chips">${S.config.teams.map((x) => chip(x, x.id === me.team, `data-act="pickteam" data-v="${x.id}"`)).join('')}</div></div>
      <div class="card"><h3>${L('playersTitle')} (${S.players.length})</h3>${teamsListHTML(false)}</div>`;
  }
  if (p === 'question' || p === 'vote') {
    const waitNote = p === 'question' && me.answer && !['collage', 'tapial'].includes(S.q.type)
      ? `<p class="muted center">${L('answerSent')}</p>` : '';
    return header() + `<div class="card">${timerHTML()}</div>` + questionHTML(true) + waitNote;
  }
  if (p === 'reveal') {
    let banner = '';
    if (S.q && !['collage', 'tapial'].includes(S.q.type)) {
      const a = me.answer, ok = a && a.choice === S.q.answer;
      banner = `<div class="card center">${!a ? `<div class="verdict bad">${L('noAnswer')}</div>` : ok ? `<div class="verdict good">${L('correct')} +${a.pts ?? 0}</div>` : `<div class="verdict bad">${L('wrong')}</div>`}</div>`;
    }
    return header() + banner + questionHTML(true);
  }
  if (p === 'roundResult') {
    const mine = S.result.ranking.find((x) => x.teamId === me.team);
    const mv = mine ? (mine.delta !== undefined ? mine.delta : mine.to - mine.from) : 0;
    const tl = mine && S.loopBoard ? tileOf(mine.to) : null;
    const big = mine
      ? `<div class="card center hero">
          <p class="muted">${L('yourTeam')} ${teamTag(t)}</p>
          <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? L('advance') + mv : mv < 0 ? L('retreat') + Math.abs(mv) : L('stay')}</div>
          <p>${esc(pickLang(mine.text, mine.textEn))}</p>
          ${tl ? `<span class="star-pill">📍 ${L('spaceWord')} #${String(tl.id).padStart(2, '0')} · ${esc(tileName(tl))}</span>` : `<p class="muted">${L('nowAtSpace')} ${mine.to + 1}</p>`}
        </div>`
      : `<div class="card center"><p>${L('didNotPlay')}</p></div>`;
    return header() + diceAndEventBannerHTML() + big + `<div class="card"><h3>${L('roundRanking')}</h3>${rankingHTML(me.team)}</div>` + standingsHTML(false) + `<div class="card">${timerHTML()}<p class="muted center">${L('moveOnTable')}</p></div>`;
  }
  if (p === 'finished') {
    const w = teamOf(S.winner);
    return top + `<div class="card center hero"><h1><span class="dot" style="--c:${w.color};width:18px;height:18px;margin-right:8px"></span>${esc(teamName(w))}</h1><p>${w.id === t.id ? L('yourTeamWon') : L('otherTeamWon')}</p></div>` + standingsHTML(false);
  }
  return '';
}

function homeView() {
  return `<div class="card hero" style="margin-top:2vh">
      <div class="row between" style="align-items:flex-start">
        <div class="wordmark">Tatiana<br>Bilbao<br>ESTUDIO</div>
        <span class="row">${langBtn()}</span>
      </div>
      <p class="muted" style="font-style:italic">${L('homeSub')}</p>
      <img class="thumb-preview" src="/tablero/city-drawing-tbe.jpg" alt="Tatiana Bilbao Estudio" onerror="this.style.display='none'">
    </div>
    <div class="card">
      <div class="mono">${L('joinTitle')}</div>
      <input id="code" class="code" type="text" maxlength="4" placeholder="${L('codePh')}" autocomplete="off" autocapitalize="characters" value="${esc(qs.get('c') || '')}">
      <button class="primary" data-act="open">${L('enterPhone')}</button>
    </div>
    <div class="card">
      <div class="mono">${L('hostTitle')}</div>
      <button data-act="create">${L('createRoom')}</button>
      <a class="btn ghost" href="/tablero/">${L('openBoard')}</a>
    </div>`;
}

function joinView() {
  const teams = ctx.info.teams;
  return `<div class="card hero"><div class="row between"><span class="mono">${L('joinRoom')}</span>${langBtn()}</div><h2>${L('room')} ${ctx.code}</h2></div>
    <div class="card">
      <label class="field">${L('yourName')}<input id="name" type="text" maxlength="16" value="${esc(draftName)}" autocomplete="nickname"></label>
      <div><div class="muted" style="margin-bottom:6px">${L('pickTeam')}</div><div class="chips">${chip({ name: L('auto'), nameEn: 'Automatic', color: '#bbb' }, pickedTeam === 'auto', 'data-act="pickteam" data-v="auto"')}${teams.map((t) => chip(t, pickedTeam === t.id, `data-act="pickteam" data-v="${t.id}"`)).join('')}</div></div>
      <button class="primary" data-act="join">${L('enterGame')}</button>
    </div>
    <button class="ghost" data-act="home">${L('changeRoom')}</button>`;
}

function qrData(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(6, 2);
}

// ---------- Render & Montaje de Microjuegos Interactivos ----------
function render(force) {
  const widgetKey = S && ctx.mode === 'player' && S.phase === 'question' && S.q && ['collage', 'tapial'].includes(S.q.type) && !(S.you && S.you.answer)
    ? `${S.code}|${S.round}|${S.qIndex}|${S.q.id}|${lang}`
    : '';

  if (!force && widgetKey && widgetKey === activeWidget.key) {
    tick();
    return;
  }

  let html = '';
  $app.className = ctx.mode === 'host' ? 'host' : '';
  if (ctx.mode === 'home') html = homeView();
  else if (ctx.mode === 'join') html = joinView();
  else if (!S || S.code !== ctx.code) html = `<div class="card center"><p>${L('connecting')}</p></div>`;
  else html = ctx.mode === 'host' ? hostView() : playerView();
  if (toast) html = `<div class="toast">${esc(toast)}</div>` + html;

  const key = [ctx.mode, S && S.phase, S && S.round, S && S.qIndex, toast, lang].join('|');
  const ae = document.activeElement;
  if (!force && ae && ae.tagName === 'INPUT' && $app.contains(ae) && key === lastKey) return;
  lastKey = key;
  $app.innerHTML = html;

  activeWidget = { key: '', autoFinish: null };
  if (widgetKey && MG) {
    if (S.q.type === 'collage') {
      const mount = document.getElementById('collage-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        const getCollage = MG.mountCollageEditor(mount, {
          initialPalette: S.q.palette,
          lang,
          onSubmit: (data) => {
            activeWidget.key = '';
            send({ t: 'collageSubmit', bg: data.bg, items: data.items });
          },
        });
        activeWidget.autoFinish = () => {
          const data = getCollage();
          activeWidget.key = '';
          send({ t: 'collageSubmit', bg: data.bg, items: data.items });
        };
      }
    } else if (S.q.type === 'tapial') {
      const mount = document.getElementById('tapial-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        activeWidget.autoFinish = MG.mountTapialGame(mount, {
          theme: S.q.theme,
          lang,
          onProgress: ({ pts, layers }) => {
            send({ t: 'tapialProgress', pts, layers });
          },
          onFinish: ({ pts, layers }) => {
            activeWidget.key = '';
            send({ t: 'tapialScore', pts, layers });
          },
        });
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
    t.textContent = Math.ceil(left / 1000) + ' s';
    const start = (S.phase === 'question' || S.phase === 'vote')
      ? S.qStart
      : S.phase === 'reveal'
      ? S.deadline - (S.q && S.q.type === 'collage' ? 8000 : 5000)
      : S.deadline - S.config.moveSeconds * 1000;
    const bar = document.querySelector('[data-bar]');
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

// ---------- Inicio ----------
(function init() {
  const host = qs.get('host'), c = qs.get('c');
  if (host && LS.get('jm:host:' + host.toUpperCase())) return startHost(host.toUpperCase());
  if (c) return openJoin(c);
  render(true);
})();
