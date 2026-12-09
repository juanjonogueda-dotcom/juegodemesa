import { DurableObject } from 'cloudflare:workers';
import content from '../content/content.json';
import * as E from './engine.js';

const IDLE_MS = 8 * 3600 * 1000; // la sala se borra tras 8 h sin actividad
const REVEAL_MS = 5000;
const MAX_PLAYERS = 120;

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
      this.s = { code, hostKey, config, phase: 'lobby', players: {}, pos: {}, round: -1, qIndex: 0, qs: [], used: [], answers: {}, deadline: 0, result: null, finishing: false, winner: null, cleanupAt: Date.now() + IDLE_MS };
      this.resetPositions();
      await this.save();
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
      await this.commit();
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
          if (['question', 'reveal', 'roundResult'].includes(s.phase)) this.advance();
          else return;
          break;
        case 'reset':
          this.resetGame();
          break;
        case 'kick':
          delete s.players[m.pid];
          for (const w of this.ctx.getWebSockets()) if ((w.deserializeAttachment() || {}).pid === m.pid) w.close(4000, 'kicked');
          break;
        default:
          return;
      }
      return this.commit();
    }

    if (att.role === 'player') {
      const p = s.players[att.pid];
      if (!p) return;
      if (m.t === 'team' && s.phase === 'lobby') {
        p.team = this.resolveTeam(m.team);
        return this.commit();
      }
      if (m.t === 'answer' && s.phase === 'question' && !s.answers[p.id]) {
        const q = s.qs[s.qIndex];
        const choice = Number(m.choice);
        if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return;
        s.answers[p.id] = { choice, remaining: Math.max(0, s.deadline - Date.now()) };
        p.played = true;
        const connected = Object.values(s.players).filter((x) => x.connected);
        if (connected.every((x) => s.answers[x.id])) this.advance(); // todos contestaron: no esperar
        return this.commit();
      }
    }
  }

  async webSocketClose(ws) {
    await this.dropSocket(ws);
  }
  async webSocketError(ws) {
    await this.dropSocket(ws);
  }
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

  // ---------- Juego ----------
  resolveTeam(pref) {
    const { teams } = this.s.config;
    if (pref && teams.some((t) => t.id === pref)) return pref;
    const counts = Object.fromEntries(teams.map((t) => [t.id, 0]));
    for (const p of Object.values(this.s.players)) if (p.team in counts) counts[p.team]++;
    return teams.slice().sort((a, b) => counts[a.id] - counts[b.id])[0].id;
  }

  resetPositions() {
    this.s.pos = Object.fromEntries(this.s.config.teams.map((t) => [t.id, 0]));
  }

  resetGame() {
    const s = this.s;
    s.phase = 'lobby';
    s.round = -1;
    s.qIndex = 0;
    s.qs = [];
    s.answers = {};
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
    const { picked, used } = E.pickQuestions(content.questions, type, s.config.perRound, s.used);
    s.used = used;
    s.qs = picked.map((q) => E.prepareQuestion(q));
    s.roundType = type;
    for (const p of Object.values(s.players)) {
      p.roundPts = 0;
      p.played = false;
    }
    if (!s.qs.length) return this.startRound(r + 1 < s.config.rounds ? r + 1 : 0); // tipo sin preguntas: salta
    this.startQuestion();
  }

  startQuestion() {
    const s = this.s;
    s.phase = 'question';
    s.answers = {};
    s.deadline = Date.now() + s.config.seconds * 1000;
    s.qStart = Date.now();
  }

  advance() {
    const s = this.s;
    if (s.phase === 'question') return this.reveal();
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
    const total = s.config.seconds * 1000;
    for (const [pid, a] of Object.entries(s.answers)) {
      const p = s.players[pid];
      if (!p) continue;
      a.pts = E.scoreAnswer(a.choice === q.answer, a.remaining, total);
      p.roundPts += a.pts;
      p.total += a.pts;
    }
    s.phase = 'reveal';
    s.deadline = Date.now() + REVEAL_MS;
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
    const last = s.config.board - 1;
    for (const r of ranked) {
      r.from = s.pos[r.teamId];
      r.to = Math.max(0, Math.min(last, r.from + r.move));
      r.text = E.moveText(content.copy, r.to - r.from);
      s.pos[r.teamId] = r.to;
    }
    s.result = { round: s.round, type: s.roundType, ranking: ranked };
    s.finishing = s.round + 1 >= s.config.rounds || Object.values(s.pos).some((p) => p >= last);
    s.phase = 'roundResult';
    s.deadline = Date.now() + s.config.moveSeconds * 1000;
  }

  finish() {
    const s = this.s;
    const score = {};
    for (const p of Object.values(s.players)) score[p.team] = (score[p.team] || 0) + p.total;
    const order = s.config.teams.map((t) => t.id).sort((a, b) => s.pos[b] - s.pos[a] || (score[b] || 0) - (score[a] || 0));
    s.winner = order[0];
    s.phase = 'finished';
    s.deadline = 0;
  }

  // ---------- Estado y difusion ----------
  err(ws, message, fatal) {
    ws.send(JSON.stringify({ t: 'error', message, fatal: !!fatal }));
    if (fatal) ws.close(4002, message);
  }

  async save() {
    await this.ctx.storage.put('s', this.s);
  }

  async commit() {
    await this.save();
    const next = this.s.deadline || this.s.cleanupAt;
    await this.ctx.storage.setAlarm(Math.min(next, this.s.cleanupAt));
    this.broadcast();
  }

  baseView() {
    const s = this.s;
    const q = s.qs[s.qIndex];
    const showAnswer = s.phase === 'reveal';
    const players = Object.values(s.players).map((p) => ({ id: p.id, name: p.name, team: p.team, connected: p.connected, total: p.total }));
    return {
      t: 'state',
      now: Date.now(),
      code: s.code,
      phase: s.phase,
      config: s.config,
      players,
      pos: s.pos,
      round: s.round,
      roundType: s.roundType || null,
      types: content.types,
      qIndex: s.qIndex,
      qCount: s.qs.length,
      qStart: s.qStart || 0,
      deadline: s.deadline,
      answered: Object.keys(s.answers).length,
      q: q && ['question', 'reveal'].includes(s.phase) ? { id: q.id, type: q.type, prompt: q.prompt, options: q.options, image: q.image || null, clues: q.clues || null, ...(showAnswer ? { answer: q.answer, explain: q.explain || null } : {}) } : null,
      result: s.result,
      winner: s.winner,
      finishing: s.finishing,
    };
  }

  broadcast() {
    if (!this.s) return;
    const base = this.baseView();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (!att) continue;
      const view = { ...base };
      if (att.role === 'host') view.role = 'host';
      else {
        const p = this.s.players[att.pid];
        if (!p) continue;
        const a = this.s.answers[p.id];
        view.role = 'player';
        view.you = { id: p.id, name: p.name, team: p.team, total: p.total, roundPts: p.roundPts, answer: a ? { choice: a.choice, pts: a.pts ?? null } : null };
      }
      try {
        ws.send(JSON.stringify(view));
      } catch {}
    }
  }
}
