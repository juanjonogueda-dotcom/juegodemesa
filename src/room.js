import { DurableObject } from 'cloudflare:workers';
import content from '../content/content.json';
import * as E from './engine.js';

const IDLE_MS = 8 * 3600 * 1000;
const REVEAL_MS = 5500;
const COLLAGE_BUILD_MS = 45000;
const COLLAGE_VOTE_MS = 25000;
const TAPIAL_MS = 24000;
const SWIPE_MS = 22000;
const MAPA_MS = 18000;
const ESCALA_MS = 18000;
const DIBUJA_MS = 35000;
const MAX_PLAYERS = 120;

const SINGLE_CHALLENGE_TYPES = new Set(['collage', 'tapial', 'swipe', 'mapa', 'escala', 'dibuja']);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const TYPES = Object.keys(content.types);

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get('s')) || null;
    });
  }

  // ---------- HTTP ----------
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/create') {
      if (this.s) return json({ error: 'exists' }, 409);
      const { code, hostKey } = await request.json();
      const config = E.defaultConfig();
      config.types = config.types.filter((t) => TYPES.includes(t));
      this.s = {
        code,
        hostKey,
        config,
        phase: 'lobby',
        players: {},
        pos: {},
        progress: {},
        stars: {},
        starTile: E.TBE_STAR_SPOTS[1],
        round: -1,
        qIndex: 0,
        qs: [],
        used: [],
        answers: {},
        collages: {},
        votes: {},
        strokes: [],
        drawerPid: null,
        drawerIdx: 0,
        lastDice: null,
        lastEvent: null,
        doubleNext: false,
        deadline: 0,
        qStart: 0,
        result: null,
        finishing: false,
        winner: null,
        cleanupAt: Date.now() + IDLE_MS,
      };
      this.resetPositions();
      await this.persist();
      return json({ code, hostKey });
    }
    if (!this.s) return json({ error: 'No existe esa sala.' }, 404);
    if (url.pathname === '/info') {
      return json({ code: this.s.code, phase: this.s.phase, teams: this.s.config.teams, players: Object.keys(this.s.players).length });
    }
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return json({ error: 'not found' }, 404);
  }

  // ---------- WebSocket ----------
  async webSocketMessage(ws, raw) {
    if (!this.s) return ws.close(1011, 'room gone');
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    const att = ws.deserializeAttachment() || {};
    const s = this.s;
    s.cleanupAt = Date.now() + IDLE_MS;

    if (m.t === 'hello') {
      if (m.role === 'host') {
        if (m.key !== s.hostKey) return this.err(ws, 'Llave de anfitrion invalida.', true);
        ws.serializeAttachment({ role: 'host' });
      } else {
        let p = m.pid && s.players[m.pid];
        if (!p) {
          const name = String(m.name || '').trim().slice(0, 16);
          if (!name) return this.err(ws, 'Escribe tu nombre.', true);
          if (Object.keys(s.players).length >= MAX_PLAYERS) return this.err(ws, 'Sala llena.', true);
          const pid = crypto.randomUUID().slice(0, 8);
          p = { id: pid, name, team: this.resolveTeam(m.team), total: 0, roundPts: 0, played: false, connected: true };
          s.players[pid] = p;
        }
        p.connected = true;
        ws.serializeAttachment({ role: 'player', pid: p.id });
        ws.send(JSON.stringify({ t: 'joined', pid: p.id }));
      }
      this.commitSoon();
      return;
    }

    if (att.role === 'host') {
      switch (m.t) {
        case 'config':
          if (s.phase !== 'lobby') return;
          s.config = E.clampConfig(m.config || {}, s.config, TYPES);
          this.resetPositions();
          for (const p of Object.values(s.players)) if (!s.config.teams.some((t) => t.id === p.team)) p.team = this.resolveTeam('auto');
          break;
        case 'start':
          if (s.phase === 'lobby' && Object.keys(s.players).length) this.startGame();
          else return;
          break;
        case 'next':
          if (['question', 'vote', 'reveal', 'roundResult'].includes(s.phase)) this.advance();
          else return;
          break;
        case 'reset':
          this.resetGame();
          break;
        case 'kick':
          delete s.players[m.pid];
          for (const w of this.ctx.getWebSockets()) if ((w.deserializeAttachment() || {}).pid === m.pid) w.close(4000, 'kicked');
          break;
        case 'dice': {
          const sides = m.special === 'tapial' ? [1, 2, 2, 3, 3, 3] : m.special === 'obra' ? [4, 5, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6];
          const value = sides[Math.floor(Math.random() * sides.length)];
          s.lastDice = { value, special: m.special || 'normal', at: Date.now() };
          break;
        }
        case 'event': {
          const list = content.events || [];
          if (!list.length) return;
          const ev = list[Math.floor(Math.random() * list.length)];
          s.lastEvent = { ...ev, at: Date.now() };
          if (ev.id === 'ev6') s.doubleNext = true;
          this.applyBoardEvent(ev);
          break;
        }
        case 'manualMove': {
          const tid = m.teamId;
          const delta = Math.max(-5, Math.min(5, Math.round(Number(m.delta) || 0)));
          if (!(tid in s.pos) || !delta) return;
          this.moveTeam(tid, delta);
          break;
        }
        default:
          return;
      }
      return this.commit();
    }

    if (att.role === 'player') {
      const p = s.players[att.pid];
      if (!p) return;
      const q = s.qs[s.qIndex];

      if (m.t === 'team' && s.phase === 'lobby') {
        p.team = this.resolveTeam(m.team);
        return this.commit();
      }

      // Live Sketch (Trazo a Mano) stroke fan-out without full-state re-renders
      if (m.t === 'drawStroke' && s.phase === 'question' && q && q.type === 'dibuja' && p.id === s.drawerPid) {
        if (!Array.isArray(s.strokes)) s.strokes = [];
        if (s.strokes.length >= 120) return;
        const rawPts = Array.isArray(m.pts) ? m.pts.slice(0, 80) : [];
        if (rawPts.length < 2) return;
        const stroke = {
          c: /^#[0-9a-fA-F]{6}$/.test(m.c) ? m.c : '#000000',
          w: Math.max(1, Math.min(8, Number(m.w) || 2.5)),
          pts: rawPts.map((pt) => [Math.max(0, Math.min(100, Math.round((Number(pt[0]) || 0) * 10) / 10)), Math.max(0, Math.min(100, Math.round((Number(pt[1]) || 0) * 10) / 10))]),
        };
        s.strokes.push(stroke);
        p.played = true;
        const payload = JSON.stringify({ t: 'stroke', stroke });
        for (const w of this.ctx.getWebSockets()) {
          if (w !== ws) { try { w.send(payload); } catch {} }
        }
        return this.save();
      }
      if (m.t === 'drawClear' && s.phase === 'question' && q && q.type === 'dibuja' && p.id === s.drawerPid) {
        s.strokes = [];
        const payload = JSON.stringify({ t: 'strokeClear' });
        for (const w of this.ctx.getWebSockets()) {
          if (w !== ws) { try { w.send(payload); } catch {} }
        }
        return this.save();
      }

      // Multiple-choice answer (trivia, adivina, vf, and guessers in dibuja)
      if (m.t === 'answer' && s.phase === 'question' && !s.answers[p.id]) {
        if (!q || !Array.isArray(q.options)) return;
        if (q.type === 'dibuja' && p.id === s.drawerPid) return;
        const choice = Number(m.choice);
        if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return;
        s.answers[p.id] = { choice, remaining: Math.max(0, s.deadline - Date.now()) };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected && !(q.type === 'dibuja' && x.id === s.drawerPid));
        if (connected.length > 0 && connected.every((x) => s.answers[x.id])) this.advance();
        return this.commitSoon();
      }

      // Pin-Drop Map (Dónde en el Mundo)
      if (m.t === 'pinSubmit' && s.phase === 'question' && q && q.type === 'mapa' && !s.answers[p.id]) {
        const x = Math.max(0, Math.min(100, Math.round((Number(m.x) || 50) * 10) / 10));
        const y = Math.max(0, Math.min(100, Math.round((Number(m.y) || 50) * 10) / 10));
        const scored = E.scorePin(x, y, q.tx, q.ty);
        s.answers[p.id] = { x, y, dist: scored.dist, pts: scored.pts, done: true };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.answers[x.id])) this.advance();
        return this.commitSoon();
      }

      // Scale Eye (Ojo de Escala)
      if (m.t === 'scaleSubmit' && s.phase === 'question' && q && q.type === 'escala' && !s.answers[p.id]) {
        const val = Math.max(5, Math.min(95, Math.round(Number(m.val) || 50)));
        const scored = E.scoreScale(val, q.target);
        s.answers[p.id] = { val, err: scored.err, pts: scored.pts, done: true };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.answers[x.id])) this.advance();
        return this.commitSoon();
      }

      // Live skill progress & score (tapial + swipe)
      if (m.t === 'tapialProgress' && s.phase === 'question' && q && q.type === 'tapial') {
        const pts = Math.max(0, Math.min(900, Math.round(Number(m.pts) || 0)));
        const layers = Math.max(0, Math.min(40, Math.round(Number(m.layers) || 0)));
        const prev = s.answers[p.id];
        if (!prev || !prev.done) {
          s.answers[p.id] = { pts: Math.max(pts, prev?.pts || 0), layers: Math.max(layers, prev?.layers || 0), done: false };
          p.played = true;
        }
        return this.save();
      }
      if (m.t === 'tapialScore' && s.phase === 'question' && q && q.type === 'tapial' && !(s.answers[p.id] && s.answers[p.id].done)) {
        const pts = Math.max(0, Math.min(900, Math.round(Number(m.pts) || 0)));
        const layers = Math.max(0, Math.min(40, Math.round(Number(m.layers) || 0)));
        const prev = s.answers[p.id];
        s.answers[p.id] = { pts: Math.max(pts, prev?.pts || 0), layers: Math.max(layers, prev?.layers || 0), done: true };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.answers[x.id] && s.answers[x.id].done)) this.advance();
        return this.commitSoon();
      }
      if (m.t === 'swipeProgress' && s.phase === 'question' && q && q.type === 'swipe') {
        const pts = Math.max(0, Math.min(600, Math.round(Number(m.pts) || 0)));
        const right = Math.max(0, Math.min(20, Math.round(Number(m.right) || 0)));
        const total = Math.max(0, Math.min(20, Math.round(Number(m.total) || 0)));
        const streak = Math.max(0, Math.min(20, Math.round(Number(m.streak) || 0)));
        const prev = s.answers[p.id];
        if (!prev || !prev.done) {
          s.answers[p.id] = { pts: Math.max(pts, prev?.pts || 0), right, total, streak, done: false };
          p.played = true;
        }
        return this.save();
      }
      if (m.t === 'swipeScore' && s.phase === 'question' && q && q.type === 'swipe' && !(s.answers[p.id] && s.answers[p.id].done)) {
        const pts = Math.max(0, Math.min(600, Math.round(Number(m.pts) || 0)));
        const right = Math.max(0, Math.min(20, Math.round(Number(m.right) || 0)));
        const total = Math.max(0, Math.min(20, Math.round(Number(m.total) || 0)));
        const streak = Math.max(0, Math.min(20, Math.round(Number(m.streak) || 0)));
        const prev = s.answers[p.id];
        s.answers[p.id] = { pts: Math.max(pts, prev?.pts || 0), right, total, streak, done: true };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.answers[x.id] && s.answers[x.id].done)) this.advance();
        return this.commitSoon();
      }

      // Collage Exprés
      if (m.t === 'collageSubmit' && s.phase === 'question' && q && q.type === 'collage' && !s.collages[p.id]) {
        const rawItems = Array.isArray(m.items) ? m.items.slice(0, 26) : [];
        const items = rawItems.map((it) => ({
          k: String(it.k || 'tapial').slice(0, 20),
          x: Math.max(0, Math.min(100, Number(it.x) || 50)),
          y: Math.max(0, Math.min(100, Number(it.y) || 50)),
          s: Math.max(0.4, Math.min(2.6, Number(it.s) || 1)),
          r: Math.max(-180, Math.min(180, Math.round(Number(it.r) || 0))),
          f: it.f ? -1 : 1,
        }));
        const bg = /^#[0-9a-fA-F]{6}$/.test(m.bg) ? m.bg : '#F4EFE5';
        s.collages[p.id] = { pid: p.id, team: p.team, author: p.name, bg, items, votes: 0 };
        s.answers[p.id] = { submitted: true };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.collages[x.id])) this.advance();
        return this.commitSoon();
      }
      if (m.t === 'collageVote' && s.phase === 'vote' && !s.votes[p.id]) {
        const targetPid = String(m.targetPid || '');
        if (!s.collages[targetPid]) return;
        const others = Object.keys(s.collages).filter((id) => id !== p.id);
        if (targetPid === p.id && others.length > 0) return;
        s.votes[p.id] = targetPid;
        s.collages[targetPid].votes = (s.collages[targetPid].votes || 0) + 1;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.votes[x.id])) this.advance();
        return this.commitSoon();
      }
    }
  }

  async webSocketClose(ws) { await this.dropSocket(ws); }
  async webSocketError(ws) { await this.dropSocket(ws); }
  async dropSocket(ws) {
    if (!this.s) return;
    const att = ws.deserializeAttachment() || {};
    if (att.role === 'player' && this.s.players[att.pid]) {
      const still = this.ctx.getWebSockets().some((w) => w !== ws && (w.deserializeAttachment() || {}).pid === att.pid);
      if (!still) this.s.players[att.pid].connected = false;
      await this.commit();
    }
  }

  async alarm() {
    const s = this.s;
    if (!s) return;
    const now = Date.now();
    if (now >= s.cleanupAt) {
      for (const w of this.ctx.getWebSockets()) w.close(4001, 'room expired');
      await this.ctx.storage.deleteAll();
      this.s = null;
      return;
    }
    if (s.deadline && now >= s.deadline - 50) this.advance();
    await this.commit();
  }

  // ---------- Game Logic ----------
  isLoopBoard() { return this.s.config.board === 27; }

  resolveTeam(pref) {
    const { teams } = this.s.config;
    if (pref && teams.some((t) => t.id === pref)) return pref;
    const counts = Object.fromEntries(teams.map((t) => [t.id, 0]));
    for (const p of Object.values(this.s.players)) if (p.team in counts) counts[p.team]++;
    return teams.slice().sort((a, b) => counts[a.id] - counts[b.id])[0].id;
  }

  resetPositions() {
    this.s.pos = Object.fromEntries(this.s.config.teams.map((t) => [t.id, 0]));
    this.s.progress = Object.fromEntries(this.s.config.teams.map((t) => [t.id, 0]));
    this.s.stars = Object.fromEntries(this.s.config.teams.map((t) => [t.id, 0]));
    this.s.starTile = E.TBE_STAR_SPOTS[1];
  }

  moveTeam(teamId, delta) {
    const s = this.s;
    const from = s.pos[teamId] || 0;
    if (this.isLoopBoard()) {
      const prevProg = (s.progress && s.progress[teamId]) || 0;
      const step = E.stepLoop(from, delta, s.starTile, E.TBE_MAIN_LOOP_LEN, prevProg);
      s.pos[teamId] = step.to;
      if (!s.progress) s.progress = {};
      s.progress[teamId] = step.progress;
      let earnedStar = false;
      if (step.earnedStar) {
        s.stars[teamId] = (s.stars[teamId] || 0) + 1;
        s.starTile = E.nextStarSpot(s.starTile);
        earnedStar = true;
      }
      return { from, to: step.to, actualDelta: step.progress - prevProg, earnedStar };
    }
    const last = s.config.board - 1;
    const to = Math.max(0, Math.min(last, from + delta));
    s.pos[teamId] = to;
    return { from, to, actualDelta: to - from, earnedStar: false };
  }

  applyBoardEvent(ev) {
    const s = this.s;
    if (!ev || !ev.delta) return;
    if (ev.all) {
      for (const t of s.config.teams) this.moveTeam(t.id, ev.delta);
    } else if (ev.target === 'last' || ev.target === 'first') {
      const sorted = s.config.teams.slice().sort((a, b) =>
        ((s.stars[b.id] || 0) - (s.stars[a.id] || 0)) || ((s.progress?.[b.id] || 0) - (s.progress?.[a.id] || 0))
      );
      const picked = ev.target === 'first' ? sorted[0] : sorted[sorted.length - 1];
      if (picked) this.moveTeam(picked.id, ev.delta);
    }
  }

  resetGame() {
    const s = this.s;
    s.phase = 'lobby';
    s.round = -1;
    s.qIndex = 0;
    s.qs = [];
    s.answers = {};
    s.collages = {};
    s.votes = {};
    s.strokes = [];
    s.drawerPid = null;
    s.lastDice = null;
    s.lastEvent = null;
    s.doubleNext = false;
    s.deadline = 0;
    s.result = null;
    s.finishing = false;
    s.winner = null;
    for (const p of Object.values(s.players)) {
      p.total = 0;
      p.roundPts = 0;
      p.played = false;
    }
    this.resetPositions();
  }

  startGame() {
    this.resetGame();
    this.startRound(0);
  }

  startRound(r) {
    const s = this.s;
    s.round = r;
    s.qIndex = 0;
    const type = E.pickType(s.config, r);
    const count = SINGLE_CHALLENGE_TYPES.has(type) ? 1 : s.config.perRound;
    const { picked, used } = E.pickQuestions(content.questions, type, count, s.used);
    s.used = used;
    s.qs = picked.map((q) => E.prepareQuestion(q));
    s.roundType = type;
    for (const p of Object.values(s.players)) {
      p.roundPts = 0;
      p.played = false;
    }
    if (!s.qs.length) return this.startRound(r + 1 < s.config.rounds ? r + 1 : 0);
    this.startQuestion();
  }

  startQuestion() {
    const s = this.s;
    const q = s.qs[s.qIndex];
    s.phase = 'question';
    s.answers = {};
    s.collages = {};
    s.votes = {};
    s.strokes = [];
    s.drawerPid = null;

    if (q.type === 'dibuja') {
      const active = Object.values(s.players).filter((p) => p.connected);
      const list = active.length ? active : Object.values(s.players);
      if (list.length) {
        const picked = list[(s.drawerIdx || 0) % list.length];
        s.drawerIdx = (s.drawerIdx || 0) + 1;
        s.drawerPid = picked.id;
      }
    }

    const durMap = {
      collage: COLLAGE_BUILD_MS,
      tapial: TAPIAL_MS,
      swipe: SWIPE_MS,
      mapa: MAPA_MS,
      escala: ESCALA_MS,
      dibuja: DIBUJA_MS,
    };
    const durMs = durMap[q.type] || s.config.seconds * 1000;
    s.qStart = Date.now();
    s.deadline = s.qStart + durMs;
  }

  advance() {
    const s = this.s;
    const q = s.qs[s.qIndex];
    if (s.phase === 'question') {
      if (q && q.type === 'collage' && Object.keys(s.collages).length >= 2) {
        s.phase = 'vote';
        s.votes = {};
        s.qStart = Date.now();
        s.deadline = s.qStart + COLLAGE_VOTE_MS;
        return;
      }
      return this.reveal();
    }
    if (s.phase === 'vote') return this.reveal();
    if (s.phase === 'reveal') {
      if (s.qIndex + 1 < s.qs.length) {
        s.qIndex++;
        return this.startQuestion();
      }
      return this.roundResult();
    }
    if (s.phase === 'roundResult') {
      if (s.finishing) return this.finish();
      return this.startRound(s.round + 1);
    }
  }

  reveal() {
    const s = this.s;
    const q = s.qs[s.qIndex];
    if (['tapial', 'swipe', 'mapa', 'escala'].includes(q.type)) {
      for (const [pid, a] of Object.entries(s.answers)) {
        const p = s.players[pid];
        if (!p) continue;
        p.roundPts += a.pts || 0;
        p.total += a.pts || 0;
      }
    } else if (q.type === 'collage') {
      for (const c of Object.values(s.collages)) {
        const p = s.players[c.pid];
        if (!p) continue;
        const pts = 80 + (c.votes || 0) * 120;
        c.pts = pts;
        p.roundPts += pts;
        p.total += pts;
      }
    } else if (q.type === 'dibuja') {
      const total = DIBUJA_MS;
      let correctCount = 0;
      for (const [pid, a] of Object.entries(s.answers)) {
        const p = s.players[pid];
        if (!p || pid === s.drawerPid) continue;
        const ok = a.choice === q.answer;
        if (ok) correctCount++;
        a.pts = E.scoreAnswer(ok, a.remaining, total);
        p.roundPts += a.pts;
        p.total += a.pts;
      }
      if (s.drawerPid && s.players[s.drawerPid]) {
        const dp = s.players[s.drawerPid];
        const drawerPts = correctCount > 0 ? Math.min(260, correctCount * 65) : (s.strokes.length >= 2 ? 40 : 0);
        s.answers[s.drawerPid] = { pts: drawerPts, isDrawer: true, guessedBy: correctCount };
        dp.roundPts += drawerPts;
        dp.total += drawerPts;
        dp.played = true;
      }
    } else {
      const total = s.config.seconds * 1000;
      for (const [pid, a] of Object.entries(s.answers)) {
        const p = s.players[pid];
        if (!p) continue;
        a.pts = E.scoreAnswer(a.choice === q.answer, a.remaining, total);
        p.roundPts += a.pts;
        p.total += a.pts;
      }
    }
    s.phase = 'reveal';
    const revDur = ['collage', 'mapa', 'escala', 'dibuja'].includes(q.type) ? 7500 : REVEAL_MS;
    s.deadline = Date.now() + revDur;
  }

  roundResult() {
    const s = this.s;
    const entries = [];
    for (const t of s.config.teams) {
      const members = Object.values(s.players).filter((p) => p.team === t.id && (p.connected || p.played));
      if (!members.length) continue;
      const score = Math.round(members.reduce((a, p) => a + p.roundPts, 0) / members.length);
      entries.push({ teamId: t.id, score, members: members.length });
    }
    const ranked = E.rankTeams(entries, s.config.moves);
    const doubleActive = s.doubleNext;
    s.doubleNext = false;

    for (const r of ranked) {
      let mv = r.move;
      if (doubleActive && r.rank === 0 && mv > 0) mv *= 2;
      const moved = this.moveTeam(r.teamId, mv);
      r.from = moved.from;
      r.to = moved.to;
      r.delta = moved.actualDelta;
      r.earnedStar = moved.earnedStar;
      r.text = moved.earnedStar
        ? '★ Conseguiste una Maqueta de Oro en esta vuelta.'
        : E.moveText(content.copy, moved.actualDelta);
      r.textEn = moved.earnedStar
        ? '★ You earned a Golden Model on this lap.'
        : E.moveText(content.copyEn || content.copy, moved.actualDelta, Math.random, 'space', 'spaces');
    }

    s.result = { round: s.round, type: s.roundType, ranking: ranked, doubleActive };
    const last = s.config.board - 1;
    s.finishing = s.round + 1 >= s.config.rounds || (!this.isLoopBoard() && Object.values(s.pos).some((p) => p >= last));
    s.phase = 'roundResult';
    s.deadline = Date.now() + s.config.moveSeconds * 1000;
  }

  finish() {
    const s = this.s;
    const score = {};
    for (const p of Object.values(s.players)) score[p.team] = (score[p.team] || 0) + p.total;
    const order = s.config.teams.map((t) => t.id).sort((a, b) => {
      if (this.isLoopBoard()) {
        const pa = (s.progress && s.progress[a]) || 0;
        const pb = (s.progress && s.progress[b]) || 0;
        return ((s.stars[b] || 0) - (s.stars[a] || 0)) || ((score[b] || 0) - (score[a] || 0)) || (pb - pa);
      }
      return (s.pos[b] - s.pos[a]) || ((score[b] || 0) - (score[a] || 0));
    });
    s.winner = order[0];
    s.awards = E.computeAwards(Object.values(s.players));
    s.phase = 'finished';
    s.deadline = 0;
  }

  // ---------- State & Broadcast ----------
  err(ws, message, fatal) {
    ws.send(JSON.stringify({ t: 'error', message, fatal: !!fatal }));
    if (fatal) ws.close(4002, message);
  }

  // Persistencia inmediata (cambios de fase, acciones del anfitrion).
  async persist() {
    this.dirty = false;
    await this.ctx.storage.put('s', this.s);
  }

  // Persistencia agrupada: con 40+ jugadores mandando progreso, escribir cada mensaje saturaria el almacenamiento.
  async save() {
    this.dirty = true;
    if (!this.saveTimer) {
      this.saveTimer = setTimeout(() => {
        this.saveTimer = null;
        if (this.dirty && this.s) this.persist().catch(() => {});
      }, 500);
    }
  }

  async commit() {
    if (this.flushTimer) { clearTimeout(this.flushTimer); this.flushTimer = null; }
    await this.persist();
    const next = this.s.deadline || this.s.cleanupAt;
    await this.ctx.storage.setAlarm(Math.min(next, this.s.cleanupAt));
    this.broadcast();
  }

  // Respuestas de jugadores: agrupa en una sola difusion cada ~150 ms (con 48 jugadores evita 48x48 mensajes por pregunta).
  commitSoon() {
    this.dirty = true;
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      if (this.s) this.commit().catch(() => {});
    }, 150);
  }

  baseView() {
    const s = this.s;
    const q = s.qs[s.qIndex];
    const showAnswer = s.phase === 'reveal';
    const teamColor = (tid) => s.config.teams.find((t) => t.id === tid)?.color || '#000000';
    const players = Object.values(s.players).map((p) => ({
      id: p.id, name: p.name, team: p.team, connected: p.connected, total: p.total, roundPts: p.roundPts,
    }));

    let gallery = null;
    if (q && q.type === 'collage' && ['vote', 'reveal'].includes(s.phase)) {
      gallery = Object.values(s.collages).map((c) => ({
        pid: c.pid, bg: c.bg, items: c.items,
        ...(showAnswer ? { author: c.author, team: c.team, votes: c.votes || 0, pts: c.pts || 0 } : {}),
      }));
    }

    let skillBoard = null;
    if (q && ['tapial', 'swipe'].includes(q.type) && showAnswer) {
      skillBoard = Object.entries(s.answers)
        .map(([pid, a]) => ({
          pid,
          name: s.players[pid]?.name || '?',
          team: s.players[pid]?.team || '',
          pts: a.pts || 0,
          layers: a.layers ?? null,
          right: a.right ?? null,
          total: a.total ?? null,
          streak: a.streak ?? null,
        }))
        .sort((a, b) => b.pts - a.pts);
    }

    let mapResults = null;
    if (q && q.type === 'mapa' && showAnswer) {
      mapResults = Object.entries(s.answers)
        .map(([pid, a]) => ({
          pid,
          name: s.players[pid]?.name || '?',
          team: s.players[pid]?.team || '',
          color: teamColor(s.players[pid]?.team),
          x: a.x, y: a.y, dist: a.dist, pts: a.pts || 0,
        }))
        .sort((a, b) => b.pts - a.pts);
    }

    let scaleResults = null;
    if (q && q.type === 'escala' && showAnswer) {
      scaleResults = Object.entries(s.answers)
        .map(([pid, a]) => ({
          pid,
          name: s.players[pid]?.name || '?',
          team: s.players[pid]?.team || '',
          color: teamColor(s.players[pid]?.team),
          val: a.val, err: a.err, pts: a.pts || 0,
        }))
        .sort((a, b) => b.pts - a.pts);
    }

    const drawer = s.drawerPid && s.players[s.drawerPid] ? { id: s.drawerPid, name: s.players[s.drawerPid].name, team: s.players[s.drawerPid].team } : null;

    return {
      t: 'state',
      now: Date.now(),
      code: s.code,
      phase: s.phase,
      config: s.config,
      players,
      pos: s.pos,
      stars: s.stars,
      starTile: s.starTile,
      loopBoard: this.isLoopBoard(),
      round: s.round,
      roundType: s.roundType || null,
      types: content.types,
      qIndex: s.qIndex,
      qCount: s.qs.length,
      qStart: s.qStart || 0,
      deadline: s.deadline,
      answered: s.phase === 'vote'
        ? Object.keys(s.votes).length
        : q && ['tapial', 'swipe'].includes(q.type)
        ? Object.values(s.answers).filter((a) => a.done).length
        : Object.keys(s.answers).length,
      q: q && ['question', 'vote', 'reveal'].includes(s.phase)
        ? {
            id: q.id,
            type: q.type,
            prompt: q.prompt,
            promptEn: q.promptEn || null,
            options: q.options || null,
            optionsEn: q.optionsEn || null,
            clues: q.clues || null,
            cluesEn: q.cluesEn || null,
            hint: q.hint || null,
            hintEn: q.hintEn || null,
            theme: q.theme || null,
            palette: q.palette || null,
            mapScope: q.mapScope || null,
            scene: q.scene || null,
            project: q.project || null,
            projectEn: q.projectEn || null,
            cards: q.cards || null,
            ...(showAnswer ? {
              answer: q.answer,
              explain: q.explain || null,
              explainEn: q.explainEn || null,
              tx: q.tx ?? null,
              ty: q.ty ?? null,
              place: q.place || null,
              placeEn: q.placeEn || null,
              target: q.target ?? null,
              unitLabel: q.unitLabel || null,
              unitLabelEn: q.unitLabelEn || null,
              secret: q.secret || null,
              secretEn: q.secretEn || null,
            } : {}),
          }
        : null,
      drawer,
      strokes: q && q.type === 'dibuja' && ['question', 'reveal'].includes(s.phase) ? (s.strokes || []) : null,
      gallery,
      tapialBoard: q && q.type === 'tapial' ? skillBoard : null,
      skillBoard,
      mapResults,
      scaleResults,
      lastDice: s.lastDice,
      lastEvent: s.lastEvent,
      doubleNext: s.doubleNext,
      result: s.result,
      winner: s.winner,
      awards: s.phase === 'finished' ? (s.awards || []) : null,
      finishing: s.finishing,
    };
  }

  broadcast() {
    if (!this.s) return;
    const base = this.baseView();
    const baseJson = JSON.stringify(base);
    const hostStr = baseJson.slice(0, -1) + ',"role":"host"}';
    const curQ = this.s.qs[this.s.qIndex];
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (!att) continue;
      if (att.role === 'host') {
        try { ws.send(hostStr); } catch {}
        continue;
      }
      const view = {};
        const p = this.s.players[att.pid];
        if (!p) continue;
        const a = this.s.answers[p.id];
        const isLiveSkill = curQ && ['tapial', 'swipe'].includes(curQ.type);
        // Only reveal the secret word to the assigned drawer during live sketch!
        // JSON.stringify conserva la ultima clave repetida al parsear, asi que basta con anexar "q" y "you".
        if (curQ && curQ.type === 'dibuja' && this.s.phase === 'question' && p.id === this.s.drawerPid && base.q) {
          view.q = { ...base.q, secret: curQ.secret, secretEn: curQ.secretEn };
        }
        view.you = {
          id: p.id,
          name: p.name,
          team: p.team,
          total: p.total,
          roundPts: p.roundPts,
          isDrawer: curQ && curQ.type === 'dibuja' && p.id === this.s.drawerPid,
          answer: a && (!isLiveSkill || a.done)
            ? { choice: a.choice ?? null, pts: a.pts ?? null, layers: a.layers ?? null, right: a.right ?? null, total: a.total ?? null, streak: a.streak ?? null, x: a.x ?? null, y: a.y ?? null, dist: a.dist ?? null, val: a.val ?? null, err: a.err ?? null, submitted: !!a.submitted, isDrawer: !!a.isDrawer, guessedBy: a.guessedBy ?? null }
            : null,
          voted: this.s.votes[p.id] || null,
        };
      let tail = ',"role":"player","you":' + JSON.stringify(view.you);
      if (view.q) tail += ',"q":' + JSON.stringify(view.q);
      try { ws.send(baseJson.slice(0, -1) + tail + '}'); } catch {}
    }
  }
}
