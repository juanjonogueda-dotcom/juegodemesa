'use strict';
// TBE Party — Cliente multijugador en vivo (Cloudflare Workers + Durable Objects)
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
let ctx = { mode: 'home', code: '', info: null }; // mode: home | join | host | player
let lastKey = '';
let boardData = null;
let draftName = LS.get('jm:name') || '';
let activeWidget = { key: '', autoFinish: null };
let prevDiceAt = 0, prevEventAt = 0, prevPhase = '';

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
      if (e.code === 4000) { SS.del('jm:pid:' + ctx.code); toast = 'El anfitrión te sacó de la sala.'; ctx.mode = 'join'; }
      if (e.code === 4001) { toast = 'La sala expiró.'; ctx.mode = 'home'; }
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
  if (!pid && !name) { toast = 'Escribe tu nombre.'; return render(true); }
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

// ---------- Helpers de vista ----------
const teamOf = (id) => S.config.teams.find((t) => t.id === id) || { name: '?', color: '#999', emoji: '●' };
const tileOf = (idx) => (boardData && boardData.tiles[idx]) || { id: idx + 1, name: `Casilla ${idx + 1}`, project: `Casilla ${idx + 1}` };
const teamEmoji = (t) => (t && t.emoji && t.emoji !== '●' ? t.emoji + ' ' : '');
const chip = (t, on, act) => `<button class="chip ${on ? 'on' : ''}" ${act || ''}><span class="dot" style="--c:${t.color}"></span>${teamEmoji(t)}${esc(t.name)}</button>`;
const teamTag = (t) => `<span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span><b>${teamEmoji(t)}${esc(t.name)}</b></span>`;
const muteBtn = () => `<button class="ghost small" data-act="mute">${MG && MG.SFX.isMuted() ? '🔇' : '🔊'}</button>`;

function boardHTML() {
  if (S.loopBoard && boardData && window.TBEBoardSVG) {
    const teamPositions = S.config.teams.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      emoji: t.emoji || '●',
      tileId: (S.pos[t.id] || 0) + 1,
    }));
    const svg = window.TBEBoardSVG.renderBoardSvg(boardData, {
      mode: 'art',
      artHref: '/tablero/city-drawing-tbe.jpg',
      qrUrl: `${location.origin}/?c=${S.code}`,
      roomCode: S.code,
      activeStarTileId: (S.starTile ?? 6) + 1,
      teamPositions,
      interactive: false,
    });
    return `<div class="svg-board-wrap">${svg}</div>`;
  }
  const n = S.config.board;
  let h = '<div class="board">';
  for (let i = 0; i < n; i++) {
    const toks = S.config.teams.filter((t) => S.pos[t.id] === i).map((t) => `<span class="tok" style="--c:${t.color}" title="${esc(t.name)}"></span>`).join('');
    h += `<div class="cell ${i === n - 1 ? 'end' : ''}">${i === 0 ? 'S' : i === n - 1 ? '🏁' : i + 1}${toks}</div>`;
  }
  return h + '</div>';
}

function standingsHTML(withManualControls) {
  const starTileInfo = S.loopBoard ? tileOf(S.starTile ?? 6) : null;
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
    return `<div class="row between" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:#fff">
      <span class="row" style="gap:6px"><span class="dot" style="--c:${t.color}"></span><b>${esc(t.name)}</b> <span class="muted">#${String(idx + 1).padStart(2, '0')}${tl ? ' · ' + esc(tl.name) : ''}</span></span>
      <span class="row" style="gap:8px">${S.loopBoard ? `<span class="star-pill">🏆 ${st}</span>` : ''}${ctrl}</span>
    </div>`;
  }).join('');

  return `<div class="card">
    <div class="row between">
      <h3>Tablero TBE ${S.loopBoard ? '(Circuito 27)' : ''}</h3>
      ${starTileInfo ? `<span class="star-pill">★ Hito activo: #${String(starTileInfo.id).padStart(2, '0')} ${esc(starTileInfo.name)}</span>` : ''}
    </div>
    ${boardHTML()}
    <div style="display:flex;flex-direction:column;gap:6px">${rows}</div>
  </div>`;
}

function teamsListHTML(withKick) {
  return `<div class="grid2">${S.config.teams.map((t) => {
    const ps = S.players.filter((p) => p.team === t.id);
    return `<div class="team-box"><h3><span class="dot" style="--c:${t.color}"></span>${teamEmoji(t)}${esc(t.name)} <span class="muted">${ps.length}</span></h3><div class="names">${ps.map((p) => `<span class="name ${p.connected ? '' : 'off'}">${esc(p.name)}${withKick ? ` <a data-act="kick" data-v="${p.id}" style="cursor:pointer">✕</a>` : ''}</span>`).join('') || '<span class="muted">—</span>'}</div></div>`;
  }).join('')}</div>`;
}

const timerHTML = () => {
  const lbl = S.phase === 'question' ? 'Tiempo' : S.phase === 'vote' ? 'Votación' : S.phase === 'reveal' ? 'Siguiente en' : 'Pausa para mover monitos';
  return `<div class="row between"><span class="muted">${lbl}</span><span class="timer" data-timer></span></div><div class="bar"><i data-bar></i></div>`;
};

const header = () => {
  const ty = S.types[S.roundType] || {};
  return `<div class="row between"><span class="mono">Sala <b>${S.code}</b></span><span class="row" style="gap:8px"><span class="muted">Ronda ${S.round + 1}/${S.config.rounds}${S.q ? ` · ${ty.emoji || ''} ${esc(ty.label || '')} ${S.qIndex + 1}/${S.qCount}` : ''}</span>${ctx.mode === 'player' ? muteBtn() : ''}</span></div>`;
};

function diceAndEventBannerHTML() {
  let out = '';
  if (S.lastDice && Date.now() + offset - S.lastDice.at < 45000) {
    const label = S.lastDice.special === 'tapial' ? 'Dado Tapial (1–3)' : S.lastDice.special === 'obra' ? 'Dado Obra (4–8)' : 'Dado TBE (1–6)';
    out += `<div class="card dice-banner center"><span class="mono">${label}</span><div style="font-size:2.8rem;font-weight:900;line-height:1">🎲 ${S.lastDice.value}</div></div>`;
  }
  if (S.lastEvent && Date.now() + offset - S.lastEvent.at < 60000) {
    out += `<div class="card event-banner"><h3>${esc(S.lastEvent.title)}</h3><p>${esc(S.lastEvent.desc)}</p></div>`;
  }
  return out;
}

// ---------- Render de microjuegos ----------
function questionHTML(interactive) {
  const q = S.q, reveal = S.phase === 'reveal';
  const my = S.you && S.you.answer;

  // 1. Collage Expres
  if (q.type === 'collage') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="card hero">
          <span class="mono">✂️ MICROJUEGO CREATIVO · COLLAGE EXPRÉS</span>
          <div class="prompt">${esc(q.prompt)}</div>
          <p class="muted">${esc(q.hint || 'Cada jugador está armando su collage arquitectónico en su celular.')}</p>
        </div>`;
      }
      if (my && my.submitted) {
        return `<div class="card center hero"><h2>✂️ ¡Collage enviado!</h2><p class="muted">Esperando a que los demás terminen su obra para votar…</p></div>`;
      }
      return `<div class="card">
        <div class="prompt">${esc(q.prompt)}</div>
        <p class="muted">${esc(q.hint || '')}</p>
        <div id="collage-mount" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>`;
    }
    if (S.phase === 'vote') {
      const list = S.gallery || [];
      const myPid = S.you && S.you.id;
      const myVote = S.you && S.you.voted;
      return `<div class="card">
        <h3>🗳️ ¡Voten por el mejor Collage TBE!</h3>
        <p class="muted">${interactive ? (myVote ? '¡Voto registrado! Esperando al resto…' : 'Toca el collage más creativo (no puedes votar por el tuyo).') : 'Cada jugador está votando desde su celular.'}</p>
        <div class="gallery-grid">
          ${list.map((c, idx) => {
            const isMine = myPid && c.pid === myPid;
            const canVote = interactive && !myVote && (!isMine || list.length === 1);
            return `<div class="gallery-card ${myVote === c.pid ? 'voted' : ''}">
              <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
              <div class="row between">
                <span class="mono">Obra #${idx + 1}${isMine ? ' (Tuya)' : ''}</span>
                ${canVote ? `<button class="small primary" data-act="vote" data-v="${c.pid}">Votar</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }
    // Reveal collage winners
    const sorted = (S.gallery || []).slice().sort((a, b) => (b.votes || 0) - (a.votes || 0));
    return `<div class="card">
      <h3>🏆 Galería del Taller — Resultados</h3>
      <div class="gallery-grid">
        ${sorted.map((c, i) => {
          const tm = teamOf(c.team);
          return `<div class="gallery-card ${i === 0 ? 'winner' : ''}">
            <div class="gallery-mini">${MG.renderCollageSvg(c)}</div>
            <div><b>${i === 0 ? '🥇 ' : ''}${esc(c.author)}</b></div>
            <div class="row between"><span class="muted">${esc(tm.name)}</span><span class="star-pill">❤️ ${c.votes || 0} · +${c.pts || 0}</span></div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  // 2. Apila el Tapial
  if (q.type === 'tapial') {
    if (S.phase === 'question') {
      if (!interactive) {
        return `<div class="card hero">
          <span class="mono">🧱 MICROJUEGO DE HABILIDAD · APILA EL TAPIAL</span>
          <div class="prompt">${esc(q.prompt)}</div>
          <p class="muted">Todos están levantando su muro de tierra compactada en tiempo real desde su celular.</p>
        </div>`;
      }
      if (my) {
        return `<div class="card center hero">
          <h2>🧱 ¡Muro completado!</h2>
          <div class="verdict good">${my.layers || 0} pisos · ${my.pts || 0} pts</div>
          <p class="muted">Esperando a que los demás terminen su obra…</p>
        </div>`;
      }
      return `<div class="card">
        <div class="prompt">${esc(q.prompt)}</div>
        <div id="tapial-mount"></div>
      </div>`;
    }
    const board = S.tapialBoard || [];
    return `<div class="card">
      <h3>🧱 Mejores Muros de Tapial</h3>
      ${board.length ? board.slice(0, 8).map((b, i) => {
        const tm = teamOf(b.team);
        return `<div class="rank">
          <div class="pos">${i + 1}</div>
          <div class="who"><b>${esc(b.name)}</b> <small>${esc(tm.name)} · ${b.layers} pisos</small></div>
          <div class="star-pill">+${b.pts} pts</div>
        </div>`;
      }).join('') : '<p class="muted">Nadie alcanzó a apilar bloques en esta ronda.</p>'}
    </div>`;
  }

  // 3. Trivia / Adivina / VF
  const clues = q.clues ? `<div class="clues">${q.clues.map((c, i) => `<div class="clue ${reveal ? '' : 'hidden'}" data-clue="${i}">${esc(c)}</div>`).join('')}</div>` : '';
  const opts = (q.options || []).map((o, i) => {
    let cls = 'opt';
    if (reveal) cls += i === q.answer ? ' right' : my && my.choice === i ? ' wrong' : ' dim';
    else if (my && my.choice === i) cls += ' chosen';
    const attr = interactive && !my && !reveal ? `data-act="answer" data-v="${i}"` : '';
    return `<button class="${cls}" ${attr} ${interactive && (my || reveal) ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  return `<div class="card">
    ${q.image ? `<div class="big-emoji">${/^https?:|^\//.test(q.image) ? `<img src="${esc(q.image)}" alt="" style="max-width:100%;max-height:220px;border-radius:8px">` : esc(q.image)}</div>` : ''}
    <div class="prompt">${esc(q.prompt)}</div>${clues}
    <div class="opts ${(q.options || []).length === 2 ? 'two' : ''}">${opts}</div>
    ${reveal && q.explain ? `<p class="muted">💡 ${esc(q.explain)}</p>` : ''}
  </div>`;
}

function rankingHTML(mineTeam) {
  const r = S.result;
  return r.ranking.map((x) => {
    const t = teamOf(x.teamId);
    const mv = x.delta !== undefined ? x.delta : x.to - x.from;
    const tl = S.loopBoard ? tileOf(x.to) : null;
    return `<div class="rank ${x.teamId === mineTeam ? 'mine' : ''}">
      <div class="pos">${x.rank + 1}</div>
      <div class="who">
        ${teamTag(t)} ${x.earnedStar ? '<span class="star-pill">🏆 +1 MAQUETA DE ORO</span>' : ''}
        <small>${x.score} pts · ${esc(x.text)}${tl ? ` → #${String(tl.id).padStart(2, '0')} ${esc(tl.name)}` : ''}</small>
      </div>
      <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? '+' + mv : mv}</div>
    </div>`;
  }).join('');
}

// ---------- Pantallas Host ----------
function hostLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  const c = S.config;
  const typeBoxes = Object.entries(S.types).map(([k, v]) => `<label class="chip"><input type="checkbox" name="types" value="${k}" ${c.types.includes(k) ? 'checked' : ''}> ${v.emoji} ${esc(v.label)}</label>`).join('');
  const num = (n, label, v, min, max) => `<label class="field">${label}<input type="number" name="${n}" value="${v}" min="${min}" max="${max}" inputmode="numeric"></label>`;
  return `<div class="grid2">
    <div class="card center hero">
      <span class="mono">Escanea con tu celular o entra a ${esc(location.host)}</span>
      <div class="big-code">${S.code}</div>
      <img class="qr" alt="QR" src="${qrData(joinUrl)}">
      <p class="muted" style="word-break:break-all">${esc(joinUrl)}</p>
      <a class="btn ghost small" href="/tablero/" target="_blank">🗺️ Abrir Tablero Imprimible (60×60 cm / Láser)</a>
    </div>
    <div class="card">
      <h2>Equipos de Barro (${S.players.length} jugadores)</h2>
      ${teamsListHTML(true)}
      <button class="primary" data-act="start" ${S.players.length ? '' : 'disabled'}>▶ Empezar TBE Party</button>
    </div>
  </div>
  <form id="cfg" class="card" onsubmit="return false">
    <h3>Ajustes de la Partida</h3>
    <div class="row">
      ${num('teamCount', 'Equipos (monitos)', c.teams.length, 2, 8)}
      ${num('rounds', 'Rondas', c.rounds, 1, 20)}
      ${num('perRound', 'Preguntas por ronda', c.perRound, 1, 6)}
      ${num('seconds', 'Segundos (trivia)', c.seconds, 5, 60)}
      ${num('board', 'Casillas (27 = TBE)', c.board, 10, 100)}
      ${num('moveSeconds', 'Pausa tablero (s)', c.moveSeconds, 10, 300)}
    </div>
    <div class="row">${c.teams.map((t, i) => `<label class="field" style="width:130px"><span><span class="dot" style="--c:${t.color}"></span> Equipo ${i + 1}</span><input type="text" name="tn${i}" value="${esc(t.name)}" maxlength="20"></label>`).join('')}</div>
    <div><div class="muted" style="margin-bottom:6px">Microjuegos activos</div><div class="chips">${typeBoxes}</div></div>
  </form>`;
}

function hostView() {
  const p = S.phase;
  const head = `<div class="row between" style="border-bottom:1px solid #e5e5e5;padding-bottom:10px">
    <div class="wordmark">Tatiana Bilbao ESTUDIO <span class="muted" style="font-style:italic">· Board Game</span></div>
    <span class="row">${muteBtn()}<button class="ghost small" data-act="reset">+ Reiniciar</button></span>
  </div>`;
  if (p === 'lobby') return head + hostLobby();
  let body = '';
  if (p === 'question' || p === 'vote' || p === 'reveal') {
    const total = S.players.filter((x) => x.connected).length;
    const statusTitle = p === 'vote' ? `Votaron ${S.answered}/${total}` : p === 'question' ? `Listos ${S.answered}/${total}` : 'Resultados';
    body = `<div class="card">${header()}${timerHTML()}</div>
      <div class="grid2">
        <div>${questionHTML(false)}</div>
        <div class="card">
          <h3>${statusTitle}</h3>
          <button class="ghost" data-act="next">${p === 'reveal' ? 'Siguiente ya ▸' : 'Saltar paso ▸'}</button>
          ${standingsHTML(false)}
        </div>
      </div>`;
  } else if (p === 'roundResult') {
    body = `<div class="card hero">${header()}<h2>🧱 ¡A mover los monitos de barro!</h2><p class="muted">Avancen o retrocedan en el tablero físico. Si alguien cayó en <b>🟪 Evento TBE</b> o necesita un dado, úsalos abajo.</p></div>
      ${diceAndEventBannerHTML()}
      <div class="grid2">
        <div class="card">
          <h3>Ranking de la Ronda</h3>
          ${rankingHTML()}
          <div class="row" style="margin-top:8px">
            <button class="gold small" data-act="dice" data-v="normal">🎲 Dado (1–6)</button>
            <button class="ghost small" data-act="dice" data-v="tapial">🧱 Dado Tapial (1–3)</button>
            <button class="ghost small" data-act="dice" data-v="obra">🚀 Dado Obra (4–8)</button>
            <button class="purple small" data-act="event">🟪 Ruleta Evento TBE</button>
          </div>
        </div>
        ${standingsHTML(true)}
      </div>
      <div class="card">${timerHTML()}<button class="primary" data-act="next">${S.finishing ? '🏆 Ver ganador final' : 'Siguiente ronda ▸'}</button></div>`;
  } else if (p === 'finished') {
    const w = teamOf(S.winner);
    body = `<div class="card center hero">
      <span class="mono">🏆 GRAN INAUGURACIÓN · GANADOR TBE PARTY</span>
      <h1><span class="dot" style="--c:${w.color};width:18px;height:18px;margin-right:8px"></span>${esc(w.name)}</h1>
      <p>¡El equipo campeón del estudio! (${(S.stars && S.stars[w.id]) || 0} Maquetas de Oro)</p>
    </div>
    ${standingsHTML(false)}
    <button class="primary" data-act="reset">Jugar otra partida</button>`;
  }
  return head + body;
}

// ---------- Pantallas Jugador (Celular) ----------
function playerView() {
  const me = S.you, t = teamOf(me.team), p = S.phase;
  const top = `<div class="row between"><span class="mono">Sala <b>${S.code}</b></span><span class="row">${teamTag(t)} <span class="muted">· ${esc(me.name)}</span>${muteBtn()}</span></div>`;
  if (p === 'lobby') {
    return top + `<div class="card center hero"><h2>¡Estás dentro!</h2><p class="muted">Esperando a que el anfitrión inicie la partida…</p></div>
      <div class="card"><h3>Elige tu equipo (monito de barro)</h3><div class="chips">${S.config.teams.map((x) => chip(x, x.id === me.team, `data-act="pickteam" data-v="${x.id}"`)).join('')}</div></div>
      <div class="card"><h3>Jugadores (${S.players.length})</h3>${teamsListHTML(false)}</div>`;
  }
  if (p === 'question' || p === 'vote') {
    const waitNote = p === 'question' && me.answer && !['collage', 'tapial'].includes(S.q.type)
      ? '<p class="muted center">Respuesta enviada. Esperando al resto…</p>' : '';
    return header() + `<div class="card">${timerHTML()}</div>` + questionHTML(true) + waitNote;
  }
  if (p === 'reveal') {
    let banner = '';
    if (S.q && !['collage', 'tapial'].includes(S.q.type)) {
      const a = me.answer, ok = a && a.choice === S.q.answer;
      banner = `<div class="card center">${!a ? '<div class="verdict bad">Sin respuesta</div>' : ok ? `<div class="verdict good">¡Correcto! +${a.pts ?? 0}</div>` : '<div class="verdict bad">Nop · +0</div>'}</div>`;
    }
    return header() + banner + questionHTML(true);
  }
  if (p === 'roundResult') {
    const mine = S.result.ranking.find((x) => x.teamId === me.team);
    const mv = mine ? (mine.delta !== undefined ? mine.delta : mine.to - mine.from) : 0;
    const tl = mine && S.loopBoard ? tileOf(mine.to) : null;
    const big = mine
      ? `<div class="card center hero">
          <p class="muted">Tu equipo: ${teamTag(t)}</p>
          <div class="move ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? 'Avanza +' + mv : mv < 0 ? 'Retrocede ' + mv : 'Quieto'}</div>
          <p>${esc(mine.text)}</p>
          ${tl ? `<span class="star-pill">📍 Casilla #${String(tl.id).padStart(2, '0')} · ${esc(tl.name)}</span>` : `<p class="muted">Ahora en la casilla ${mine.to + 1}</p>`}
        </div>`
      : `<div class="card center"><p>Tu equipo no jugó esta ronda.</p></div>`;
    return header() + diceAndEventBannerHTML() + big + `<div class="card"><h3>Ranking de la ronda</h3>${rankingHTML(me.team)}</div>` + standingsHTML(false) + `<div class="card">${timerHTML()}<p class="muted center">Muevan su monito de barro en la mesa.</p></div>`;
  }
  if (p === 'finished') {
    const w = teamOf(S.winner);
    return top + `<div class="card center hero"><h1>🏆 ${esc(w.name)}</h1><p>${w.name === t.name ? '¡Ganó tu equipo!' : 'Ganó otro equipo. ¡Revancha navideña!'}</p></div>` + standingsHTML(false);
  }
  return '';
}

function homeView() {
  return `<div class="card hero" style="margin-top:3vh">
      <div class="row between" style="align-items:flex-start">
        <div class="wordmark">Tatiana<br>Bilbao<br>ESTUDIO</div>
        <span class="mono">Christmas Edition</span>
      </div>
      <p class="muted" style="font-style:italic">Board Game — 27 proyectos de tatianabilbao.com · Monitos de barro + celulares</p>
      <img class="thumb-preview" src="/tablero/city-drawing-tbe.jpg" alt="Tatiana Bilbao Estudio City Drawing" onerror="this.style.display='none'">
    </div>
    <div class="card">
      <div class="mono">+ Unirme a una sala</div>
      <input id="code" class="code" type="text" maxlength="4" placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" value="${esc(qs.get('c') || '')}">
      <button class="primary" data-act="open">+ Entrar con mi celular</button>
    </div>
    <div class="card">
      <div class="mono">+ Anfitrión y Tablero Físico</div>
      <button data-act="create">+ Crear sala nueva</button>
      <a class="btn ghost" href="/tablero/">+ Abrir Tablero 60 × 60 cm (Imprimir / Corte Láser)</a>
    </div>`;
}

function joinView() {
  const teams = ctx.info.teams;
  return `<div class="card center hero"><span class="mono">Unirse a partida</span><h2>Sala ${ctx.code}</h2></div>
    <div class="card">
      <label class="field">Tu nombre<input id="name" type="text" maxlength="16" value="${esc(draftName)}" autocomplete="nickname"></label>
      <div><div class="muted" style="margin-bottom:6px">Elige tu equipo (monito de barro)</div><div class="chips">${chip({ name: 'Automático', color: '#bbb' }, pickedTeam === 'auto', 'data-act="pickteam" data-v="auto"')}${teams.map((t) => chip(t, pickedTeam === t.id, `data-act="pickteam" data-v="${t.id}"`)).join('')}</div></div>
      <button class="primary" data-act="join">Entrar al juego</button>
    </div>
    <button class="ghost" data-act="home">Cambiar de sala</button>`;
}

function qrData(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(6, 2);
}

// ---------- Render & Montaje de Microjuegos Interactivos ----------
function render(force) {
  // Evitar destruir el editor de Collage o el canvas de Tapial mientras el jugador está jugando
  const widgetKey = S && ctx.mode === 'player' && S.phase === 'question' && S.q && ['collage', 'tapial'].includes(S.q.type) && !(S.you && S.you.answer)
    ? `${S.code}|${S.round}|${S.qIndex}|${S.q.id}`
    : '';

  if (!force && widgetKey && widgetKey === activeWidget.key) {
    tick();
    return;
  }

  let html = '';
  $app.className = ctx.mode === 'host' ? 'host' : '';
  if (ctx.mode === 'home') html = homeView();
  else if (ctx.mode === 'join') html = joinView();
  else if (!S || S.code !== ctx.code) html = '<div class="card center"><p>Conectando a la sala…</p></div>';
  else html = ctx.mode === 'host' ? hostView() : playerView();
  if (toast) html = `<div class="toast">${esc(toast)}</div>` + html;

  const key = [ctx.mode, S && S.phase, S && S.round, S && S.qIndex, toast].join('|');
  const ae = document.activeElement;
  if (!force && ae && ae.tagName === 'INPUT' && $app.contains(ae) && key === lastKey) return;
  lastKey = key;
  $app.innerHTML = html;

  // Montar microjuego interactivo si aplica
  activeWidget = { key: '', autoFinish: null };
  if (widgetKey && MG) {
    if (S.q.type === 'collage') {
      const mount = document.getElementById('collage-mount');
      if (mount) {
        activeWidget.key = widgetKey;
        const getCollage = MG.mountCollageEditor(mount, {
          initialPalette: S.q.palette,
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

    // Auto-enviar collage o puntaje de tapial 900 ms antes de que expire la alarma del servidor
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
