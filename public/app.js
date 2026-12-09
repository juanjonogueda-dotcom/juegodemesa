'use strict';
// Cliente sin dependencias. Un solo archivo: router simple + render por fase.
const $app = document.getElementById('app');
const qs = new URLSearchParams(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

let ws = null, S = null, offset = 0, toast = '', closed = false;
let ctx = { mode: 'home', code: '', info: null }; // mode: home | join | host | player
let lastKey = '';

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
    if (m.t === 'joined') { LS.set('jm:pid:' + ctx.code, m.pid); return; }
    if (m.t === 'error') {
      toast = m.message;
      if (m.fatal) { closed = true; if (ctx.mode === 'player') LS.del('jm:pid:' + ctx.code); ctx.mode = ctx.mode === 'host' ? 'home' : 'join'; }
      return render();
    }
    if (m.t === 'state') { S = m; offset = m.now - Date.now(); toast = ''; render(); }
  };
  ws.onclose = (e) => {
    if (closed || e.code === 4000 || e.code === 4001) {
      if (e.code === 4000) { LS.del('jm:pid:' + ctx.code); toast = 'El anfitrión te sacó de la sala.'; ctx.mode = 'join'; }
      if (e.code === 4001) { toast = 'La sala expiró.'; ctx.mode = 'home'; }
      return render();
    }
    connect.t = setTimeout(() => connect(hello), 1500);
  };
}
const send = (o) => ws && ws.readyState === 1 && ws.send(JSON.stringify(o));
const nowS = () => Date.now() + offset;

// ---------- Acciones ----------
async function createRoom() {
  try {
    const { code, hostKey } = await api('/api/create', { method: 'POST' });
    LS.set('jm:host:' + code, hostKey);
    history.replaceState(null, '', `?host=${code}`);
    startHost(code);
  } catch (e) { toast = e.message; render(); }
}
function startHost(code) {
  ctx = { mode: 'host', code };
  connect(() => ({ t: 'hello', role: 'host', key: LS.get('jm:host:' + code) }));
  render();
}
async function openJoin(code) {
  code = code.toUpperCase().trim();
  try {
    ctx = { mode: 'join', code, info: await api('/api/room/' + code) };
    toast = '';
    history.replaceState(null, '', `?c=${code}`);
    const pid = LS.get('jm:pid:' + code);
    if (pid) return doJoin(pid);
  } catch (e) { toast = e.message; ctx = { mode: 'home', code: '' }; }
  render();
}
let pickedTeam = 'auto';
function doJoin(pid) {
  const name = pid ? '' : document.getElementById('name').value.trim();
  if (!pid && !name) { toast = 'Escribe tu nombre.'; return render(); }
  if (name) LS.set('jm:name', name);
  ctx.mode = 'player';
  connect(() => ({ t: 'hello', role: 'player', pid: LS.get('jm:pid:' + ctx.code) || undefined, name, team: pickedTeam }));
  render();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if (a === 'create') createRoom();
  else if (a === 'open') openJoin(document.getElementById('code').value);
  else if (a === 'join') doJoin();
  else if (a === 'pickteam') { pickedTeam = v; if (ctx.mode === 'player') send({ t: 'team', team: v }); else render(); }
  else if (a === 'answer') send({ t: 'answer', choice: Number(v) });
  else if (['start', 'next', 'reset'].includes(a)) { if (a !== 'reset' || confirm('¿Reiniciar la partida?')) send({ t: a }); }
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

// ---------- Vistas ----------
const teamOf = (id) => S.config.teams.find((t) => t.id === id) || { name: '?', color: '#999' };
const chip = (t, on, act) => `<button class="chip ${on ? 'on' : ''}" ${act || ''}><span class="dot" style="--c:${t.color}"></span>${esc(t.name)}</button>`;
const teamTag = (t) => `<span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span><b>${esc(t.name)}</b></span>`;

function boardHTML() {
  const n = S.config.board;
  let h = '<div class="board">';
  for (let i = 0; i < n; i++) {
    const toks = S.config.teams.filter((t) => S.pos[t.id] === i).map((t) => `<span class="tok" style="--c:${t.color}" title="${esc(t.name)}"></span>`).join('');
    h += `<div class="cell ${i === n - 1 ? 'end' : ''}">${i === 0 ? 'S' : i === n - 1 ? '🏁' : i}${toks}</div>`;
  }
  return h + '</div>';
}
function standingsHTML() {
  const rows = S.config.teams.map((t) => `<span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span>${esc(t.name)} <b>${S.pos[t.id]}</b></span>`).join('');
  return `<div class="card"><h3>Tablero</h3>${boardHTML()}<div class="row" style="gap:14px">${rows}</div></div>`;
}
function teamsListHTML(withKick) {
  return `<div class="grid2">${S.config.teams.map((t) => {
    const ps = S.players.filter((p) => p.team === t.id);
    return `<div class="team-box"><h3><span class="dot" style="--c:${t.color}"></span>${esc(t.name)} <span class="muted">${ps.length}</span></h3><div class="names">${ps.map((p) => `<span class="name ${p.connected ? '' : 'off'}">${esc(p.name)}${withKick ? ` <a data-act="kick" data-v="${p.id}" style="cursor:pointer">✕</a>` : ''}</span>`).join('') || '<span class="muted">—</span>'}</div></div>`;
  }).join('')}</div>`;
}
const timerHTML = () => `<div class="row between"><span class="muted">${S.phase === 'question' ? 'Tiempo' : S.phase === 'reveal' ? 'Siguiente en' : 'Continúa en'}</span><span class="timer" data-timer></span></div><div class="bar"><i data-bar></i></div>`;
const header = () => {
  const ty = S.types[S.roundType] || {};
  return `<div class="row between"><span class="muted">Sala <b>${S.code}</b></span><span class="muted">Ronda ${S.round + 1}/${S.config.rounds}${S.q ? ` · ${ty.emoji || ''} ${esc(ty.label || '')} ${S.qIndex + 1}/${S.qCount}` : ''}</span></div>`;
};

function questionHTML(interactive) {
  const q = S.q, reveal = S.phase === 'reveal';
  const my = S.you && S.you.answer;
  const clues = q.clues ? `<div class="clues">${q.clues.map((c, i) => `<div class="clue ${reveal ? '' : 'hidden'}" data-clue="${i}">${esc(c)}</div>`).join('')}</div>` : '';
  const opts = q.options.map((o, i) => {
    let cls = 'opt';
    if (reveal) cls += i === q.answer ? ' right' : my && my.choice === i ? ' wrong' : ' dim';
    else if (my && my.choice === i) cls += ' chosen';
    const attr = interactive && !my && !reveal ? `data-act="answer" data-v="${i}"` : '';
    return `<button class="${cls}" ${attr} ${interactive && (my || reveal) ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  return `<div class="card">
    ${q.image ? `<div class="big-emoji">${/^https?:|^\//.test(q.image) ? `<img src="${esc(q.image)}" alt="" style="max-width:100%;max-height:220px">` : esc(q.image)}</div>` : ''}
    <div class="prompt">${esc(q.prompt)}</div>${clues}
    <div class="opts ${q.options.length === 2 ? 'two' : ''}">${opts}</div>
    ${reveal && q.explain ? `<p class="muted">${esc(q.explain)}</p>` : ''}
  </div>`;
}

function rankingHTML(mineTeam) {
  const r = S.result;
  return r.ranking.map((x) => {
    const t = teamOf(x.teamId);
    const mv = x.to - x.from;
    return `<div class="rank ${x.teamId === mineTeam ? 'mine' : ''}">
      <div class="pos">${x.rank + 1}</div>
      <div class="who">${teamTag(t)}<small>${x.score} pts · ${esc(x.text)}</small></div>
      <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? '+' + mv : mv}</div>
    </div>`;
  }).join('');
}

function hostLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  const c = S.config;
  const typeBoxes = Object.entries(S.types).map(([k, v]) => `<label class="chip"><input type="checkbox" name="types" value="${k}" ${c.types.includes(k) ? 'checked' : ''}> ${v.emoji} ${esc(v.label)}</label>`).join('');
  const num = (n, label, v, min, max) => `<label class="field">${label}<input type="number" name="${n}" value="${v}" min="${min}" max="${max}" inputmode="numeric"></label>`;
  return `<div class="grid2">
    <div class="card center">
      <p class="muted">Entra a <b>${esc(location.host)}</b> con el código</p>
      <div class="big-code">${S.code}</div>
      <img class="qr" alt="QR" src="${qrData(joinUrl)}">
      <p class="muted" style="word-break:break-all">${esc(joinUrl)}</p>
    </div>
    <div class="card">
      <h2>Jugadores (${S.players.length})</h2>
      ${teamsListHTML(true)}
      <button data-act="start" ${S.players.length ? '' : 'disabled'}>Empezar partida</button>
    </div>
  </div>
  <form id="cfg" class="card" onsubmit="return false">
    <h3>Ajustes</h3>
    <div class="row">
      ${num('teamCount', 'Equipos (fichas)', c.teams.length, 2, 8)}${num('rounds', 'Rondas', c.rounds, 1, 20)}${num('perRound', 'Preguntas por ronda', c.perRound, 1, 6)}
      ${num('seconds', 'Segundos por pregunta', c.seconds, 5, 60)}${num('board', 'Casillas del tablero', c.board, 10, 100)}${num('moveSeconds', 'Pausa para mover fichas (s)', c.moveSeconds, 10, 300)}
    </div>
    <div class="row">${c.teams.map((t, i) => `<label class="field" style="width:120px"><span><span class="dot" style="--c:${t.color}"></span> Equipo ${i + 1}</span><input type="text" name="tn${i}" value="${esc(t.name)}" maxlength="20"></label>`).join('')}</div>
    <div class="chips">${typeBoxes}</div>
  </form>`;
}

function hostView() {
  const p = S.phase;
  const head = `<div class="row between"><h2>Juego de mesa</h2><span class="row"><button class="ghost small" data-act="reset">Reiniciar</button></span></div>`;
  if (p === 'lobby') return head + hostLobby();
  let body = '';
  if (p === 'question' || p === 'reveal') {
    const total = S.players.filter((x) => x.connected).length;
    body = `<div class="card">${header()}${timerHTML()}</div><div class="grid2"><div>${questionHTML(false)}</div><div class="card">
      <h3>${p === 'question' ? `Respondieron ${S.answered}/${total}` : 'Respuesta'}</h3>${p === 'question' ? '<button class="ghost" data-act="next">Saltar</button>' : '<button class="ghost" data-act="next">Siguiente ya</button>'}${standingsHTML()}</div></div>`;
  } else if (p === 'roundResult') {
    body = `<div class="card">${header()}<h2>Resultado de la ronda</h2><p class="muted">Muevan las fichas de barro. ${S.result.ranking.length} equipos jugaron.</p></div>
      <div class="grid2"><div class="card">${rankingHTML()}</div>${standingsHTML()}</div>
      <div class="card">${timerHTML()}<button data-act="next">${S.finishing ? 'Ver ganador' : 'Siguiente ronda'}</button></div>`;
  } else if (p === 'finished') {
    const w = teamOf(S.winner);
    body = `<div class="card center"><h1>🏆 ${esc(w.name)}</h1><p>¡Ganó la partida!</p></div>${standingsHTML()}<button data-act="reset">Jugar otra vez</button>`;
  }
  return head + body;
}

function playerView() {
  const me = S.you, t = teamOf(me.team), p = S.phase;
  const top = `<div class="row between"><span class="muted">Sala <b>${S.code}</b></span><span class="row">${teamTag(t)} <span class="muted">· ${esc(me.name)}</span></span></div>`;
  if (p === 'lobby') {
    return top + `<div class="card center"><h2>¡Estás dentro!</h2><p class="muted">Esperando a que el anfitrión empiece…</p></div>
      <div class="card"><h3>Cambia de equipo</h3><div class="chips">${S.config.teams.map((x) => chip(x, x.id === me.team, `data-act="pickteam" data-v="${x.id}"`)).join('')}</div></div>
      <div class="card"><h3>Jugadores (${S.players.length})</h3>${teamsListHTML(false)}</div>`;
  }
  if (p === 'question') return header() + `<div class="card">${timerHTML()}</div>` + questionHTML(true) + (me.answer ? '<p class="muted center">Respuesta enviada. Esperando al resto…</p>' : '');
  if (p === 'reveal') {
    const a = me.answer, ok = a && a.choice === S.q.answer;
    const v = !a ? `<div class="verdict bad">Sin respuesta</div>` : ok ? `<div class="verdict good">¡Correcto! +${a.pts ?? 0}</div>` : `<div class="verdict bad">Nop. +0</div>`;
    return header() + `<div class="card center">${v}</div>` + questionHTML(true);
  }
  if (p === 'roundResult') {
    const mine = S.result.ranking.find((x) => x.teamId === me.team);
    const mv = mine ? mine.to - mine.from : 0;
    const big = mine
      ? `<div class="card center"><p class="muted">Tu equipo: ${teamTag(t)}</p><div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? 'Avanza ' + mv : mv < 0 ? 'Retrocede ' + -mv : 'Quieto'}</div><p>${esc(mine.text)}</p><p class="muted">Ahora en la casilla ${mine.to}</p></div>`
      : `<div class="card center"><p>Tu equipo no jugó esta ronda.</p></div>`;
    return header() + big + `<div class="card"><h3>Ranking de la ronda</h3>${rankingHTML(me.team)}</div>` + standingsHTML() + `<div class="card">${timerHTML()}<p class="muted">El anfitrión continuará la partida.</p></div>`;
  }
  if (p === 'finished') {
    const w = teamOf(S.winner);
    return top + `<div class="card center"><h1>🏆 ${esc(w.name)}</h1><p>${w.name === t.name ? '¡Ganó tu equipo!' : 'Ganó otro equipo. Se vale llorar.'}</p></div>` + standingsHTML();
  }
  return '';
}

function homeView() {
  return `<div class="card center" style="margin-top:12vh"><h1>Juego de mesa</h1><p class="muted">Tablero físico + celulares</p></div>
    <div class="card"><h3>Unirme a una sala</h3><input id="code" class="code" type="text" maxlength="4" placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" value="${esc(qs.get('c') || '')}"><button data-act="open">Entrar</button></div>
    <div class="card"><h3>Soy el anfitrión</h3><button class="ghost" data-act="create">Crear sala nueva</button></div>`;
}
function joinView() {
  const teams = ctx.info.teams;
  return `<div class="card center"><h2>Sala ${ctx.code}</h2></div>
    <div class="card"><label class="field">Tu nombre<input id="name" type="text" maxlength="16" value="${esc(LS.get('jm:name') || '')}" autocomplete="nickname"></label>
    <div><div class="muted" style="margin-bottom:6px">Equipo</div><div class="chips">${chip({ name: 'Automático', color: '#bbb' }, pickedTeam === 'auto', 'data-act="pickteam" data-v="auto"')}${teams.map((t) => chip(t, pickedTeam === t.id, `data-act="pickteam" data-v="${t.id}"`)).join('')}</div></div>
    <button data-act="join">Entrar al juego</button></div>
    <button class="ghost" data-act="home">Cambiar de sala</button>`;
}

function qrData(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(6, 2);
}

// ---------- Render ----------
function render() {
  let html = '';
  $app.className = ctx.mode === 'host' ? 'host' : '';
  if (ctx.mode === 'home') html = homeView();
  else if (ctx.mode === 'join') html = joinView();
  else if (!S || S.code !== ctx.code) html = '<div class="card center"><p>Conectando…</p></div>';
  else html = ctx.mode === 'host' ? hostView() : playerView();
  if (toast) html = `<div class="toast">${esc(toast)}</div>` + html;
  // No pisar el teclado mientras se escribe en un campo.
  const key = [ctx.mode, S && S.phase, S && S.round, S && S.qIndex, toast].join('|');
  const ae = document.activeElement;
  if (ae && ae.tagName === 'INPUT' && $app.contains(ae) && key === lastKey) return;
  lastKey = key;
  $app.innerHTML = html;
  tick();
}

function tick() {
  if (!S) return;
  const t = document.querySelector('[data-timer]');
  if (t && S.deadline) {
    const left = Math.max(0, S.deadline - nowS());
    t.textContent = Math.ceil(left / 1000) + ' s';
    const start = S.phase === 'question' ? S.qStart : S.phase === 'reveal' ? S.deadline - 5000 : S.deadline - S.config.moveSeconds * 1000;
    const bar = document.querySelector('[data-bar]');
    if (bar) bar.style.width = Math.max(0, Math.min(100, (left / (S.deadline - start)) * 100)) + '%';
  }
  if (S.phase === 'question' && S.q && S.q.clues) {
    const frac = (nowS() - S.qStart) / (S.config.seconds * 1000);
    document.querySelectorAll('[data-clue]').forEach((el) => {
      const i = Number(el.dataset.clue);
      el.classList.toggle('hidden', frac < i / S.q.clues.length);
    });
  }
}
setInterval(tick, 250);

// ---------- Inicio ----------
(function init() {
  const host = qs.get('host'), c = qs.get('c');
  if (host && LS.get('jm:host:' + host.toUpperCase())) return startHost(host.toUpperCase());
  if (c) return openJoin(c);
  render();
})();
