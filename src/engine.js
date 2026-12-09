// Logica pura del juego (sin dependencias de Cloudflare) para poder probarla con `npm test`.

export const TEAM_PALETTE = [
  { name: 'Terracota', color: '#c8553d' },
  { name: 'Ocre', color: '#e0a030' },
  { name: 'Musgo', color: '#6b8f3a' },
  { name: 'Anil', color: '#3b5b92' },
  { name: 'Rosa', color: '#d6537a' },
  { name: 'Grafito', color: '#4a4a4a' },
  { name: 'Turquesa', color: '#2f9aa0' },
  { name: 'Violeta', color: '#7a4fa3' },
];

export const LIMITS = { teams: [2, 8], rounds: [1, 20], perRound: [1, 6], seconds: [5, 60], board: [10, 100], moveSeconds: [10, 300] };

const clamp = (v, [lo, hi], fallback) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
};

export function defaultConfig() {
  return {
    teams: TEAM_PALETTE.slice(0, 6).map((t, i) => ({ id: 't' + (i + 1), ...t })),
    rounds: 6, // rondas = microjuegos por partida
    perRound: 3, // preguntas por microjuego (~2-3 min con 15 s c/u + revelaciones)
    seconds: 15, // segundos por pregunta
    board: 40, // casillas del tablero fisico
    moveSeconds: 90, // pausa tras cada ronda para mover las fichas fisicas
    types: ['trivia', 'adivina', 'vf'],
    moves: null, // null = tabla automatica; o arreglo [+3,+2,...] por posicion de ranking
  };
}

export function clampConfig(input, prev, validTypes) {
  const c = { ...prev };
  const nTeams = clamp(input.teamCount ?? (input.teams ? input.teams.length : prev.teams.length), LIMITS.teams, prev.teams.length);
  const teams = [];
  for (let i = 0; i < nTeams; i++) {
    const given = input.teams && input.teams[i];
    const old = prev.teams[i];
    const pal = TEAM_PALETTE[i % TEAM_PALETTE.length];
    const name = String((given && given.name) || (old && old.name) || pal.name).trim().slice(0, 20) || pal.name;
    const color = /^#[0-9a-fA-F]{6}$/.test(given && given.color) ? given.color : (old && old.color) || pal.color;
    teams.push({ id: 't' + (i + 1), name, color });
  }
  c.teams = teams;
  c.rounds = clamp(input.rounds ?? prev.rounds, LIMITS.rounds, prev.rounds);
  c.perRound = clamp(input.perRound ?? prev.perRound, LIMITS.perRound, prev.perRound);
  c.seconds = clamp(input.seconds ?? prev.seconds, LIMITS.seconds, prev.seconds);
  c.board = clamp(input.board ?? prev.board, LIMITS.board, prev.board);
  c.moveSeconds = clamp(input.moveSeconds ?? prev.moveSeconds, LIMITS.moveSeconds, prev.moveSeconds);
  if (Array.isArray(input.types)) {
    const t = input.types.filter((x) => validTypes.includes(x));
    if (t.length) c.types = [...new Set(t)];
  }
  if (input.moves === null) c.moves = null;
  else if (Array.isArray(input.moves)) c.moves = input.moves.slice(0, 8).map((m) => Math.max(-10, Math.min(10, Math.round(Number(m) || 0))));
  return c;
}

export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Elige n preguntas de un tipo sin repetir hasta agotar el banco; `used` es un arreglo de ids ya usados.
export function pickQuestions(questions, type, n, used, rnd = Math.random) {
  const pool = questions.filter((q) => q.type === type);
  if (!pool.length) return { picked: [], used };
  let usedSet = new Set(used);
  let avail = pool.filter((q) => !usedSet.has(q.id));
  if (avail.length < n) {
    // Banco agotado para este tipo: reinicia solo ese tipo.
    for (const q of pool) usedSet.delete(q.id);
    avail = pool;
  }
  const picked = shuffle(avail, rnd).slice(0, Math.min(n, pool.length));
  for (const q of picked) usedSet.add(q.id);
  return { picked, used: [...usedSet] };
}

// Prepara una pregunta para jugarla: vf lleva opciones fijas; el resto se baraja (y se remapea la respuesta).
export function prepareQuestion(q, rnd = Math.random) {
  if (q.type === 'vf') return { ...q, options: ['Verdadero', 'Falso'] };
  const idx = shuffle(q.options.map((_, i) => i), rnd);
  return { ...q, options: idx.map((i) => q.options[i]), answer: idx.indexOf(q.answer) };
}

export function pickType(config, round) {
  return config.types[round % config.types.length];
}

// 100 puntos por acertar + hasta 100 de bono por rapidez.
export function scoreAnswer(correct, remainingMs, totalMs) {
  if (!correct) return 0;
  const frac = Math.max(0, Math.min(1, remainingMs / totalMs));
  return 100 + Math.floor(100 * frac);
}

// Movimiento segun posicion en el ranking (0 = primero). Tabla automatica lineal de +3 a -2.
export function moveFor(rank, n, moves) {
  if (moves && moves.length) return moves[Math.min(rank, moves.length - 1)];
  if (n <= 1) return 0;
  return Math.round(3 - (5 * rank) / (n - 1));
}

// entries: [{teamId, score}] -> [{teamId, score, rank, move}] ordenado; empates comparten rango; todos iguales = nadie se mueve.
export function rankTeams(entries, moves) {
  const sorted = entries.slice().sort((a, b) => b.score - a.score);
  const n = sorted.length;
  const allEqual = n > 0 && sorted[0].score === sorted[n - 1].score;
  let prevScore = null;
  let prevRank = 0;
  return sorted.map((e, i) => {
    const rank = e.score === prevScore ? prevRank : i;
    prevScore = e.score;
    prevRank = rank;
    return { ...e, rank, move: allEqual ? 0 : moveFor(rank, n, moves) };
  });
}

export function moveText(copy, move, rnd = Math.random) {
  const list = move > 0 ? copy.up : move < 0 ? copy.down : copy.stay;
  const tpl = list[Math.floor(rnd() * list.length)] || '';
  const n = Math.abs(move);
  return tpl.replace('{n}', `${n} casilla${n === 1 ? '' : 's'}`);
}

export function genCode(rnd = Math.random) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(rnd() * A.length)];
  return s;
}
