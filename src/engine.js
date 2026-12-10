// Logica pura del juego (sin dependencias de Cloudflare) para poder probarla con `npm test`.

export const TEAM_PALETTE = [
  { name: 'Densidad', nameEn: 'Density', color: '#f22100', emoji: '●' },
  { name: 'Domesticidad', nameEn: 'Domesticity', color: '#00a600', emoji: '●' },
  { name: 'Paisaje Social', nameEn: 'Social Landscape', color: '#e0ad00', emoji: '●' },
  { name: 'Educación', nameEn: 'Education', color: '#9625a6', emoji: '●' },
  { name: 'Vivienda', nameEn: 'Affordability', color: '#204aff', emoji: '●' },
  { name: 'Hospitalidad', nameEn: 'Hospitality', color: '#a96800', emoji: '●' },
  { name: 'Cultura', nameEn: 'Culture', color: '#838383', emoji: '●' },
  { name: 'Religioso', nameEn: 'Religious', color: '#000000', emoji: '●' },
];

// 0-indexed positions on the 27-tile TBE board corresponding to iconic Star Landmarks:
// #07 Los Terrenos, #11 Botanical Garden, #12 Sea of Cortez, #16 Bioinnova, #19 Kloster Maria Friedenshort
export const TBE_STAR_SPOTS = [6, 10, 11, 15, 18];
export const TBE_MAIN_LOOP_LEN = 21; // Outer loop tiles #01..#21 (indices 0..20)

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
    perRound: 3, // preguntas por microjuego en trivia/adivina
    seconds: 15, // segundos por pregunta en trivia/adivina
    board: 27, // 27 = tablero oficial TBE Mario Party (circuito con bifurcaciones y Maquetas de Oro)
    moveSeconds: 90, // pausa tras cada ronda para mover las fichas fisicas de barro
    types: ['trivia', 'adivina', 'mapa', 'dibuja', 'swipe', 'escala', 'collage', 'tapial'],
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
    const nameEn = (given && given.nameEn) || (old && old.nameEn) || pal.nameEn || name;
    const color = /^#[0-9a-fA-F]{6}$/.test(given && given.color) ? given.color : (old && old.color) || pal.color;
    const emoji = (given && given.emoji) || (old && old.emoji) || pal.emoji || '●';
    teams.push({ id: 't' + (i + 1), name, nameEn, color, emoji });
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
  const target = Math.min(n, pool.length);
  const usedSet = new Set(used);
  const avail = shuffle(pool.filter((q) => !usedSet.has(q.id)), rnd);
  let picked = avail.slice(0, target);
  if (picked.length < target) {
    for (const q of pool) usedSet.delete(q.id);
    const pickedIds = new Set(picked.map((q) => q.id));
    const refill = shuffle(pool.filter((q) => !pickedIds.has(q.id)), rnd);
    picked = [...picked, ...refill.slice(0, target - picked.length)];
  }
  for (const q of picked) usedSet.add(q.id);
  return { picked, used: [...usedSet] };
}

// Prepara una pregunta para jugarla: vf lleva opciones fijas; los microjuegos interactivos sin opciones pasan directo; el resto baraja manteniendo ES/EN sincronizado.
export function prepareQuestion(q, rnd = Math.random) {
  if (q.type === 'vf') return { ...q, options: ['Verdadero', 'Falso'], optionsEn: ['True', 'False'] };
  if (['collage', 'tapial', 'mapa', 'escala', 'swipe'].includes(q.type) || !Array.isArray(q.options)) return { ...q };
  const idx = shuffle(q.options.map((_, i) => i), rnd);
  return {
    ...q,
    options: idx.map((i) => q.options[i]),
    ...(Array.isArray(q.optionsEn) ? { optionsEn: idx.map((i) => q.optionsEn[i]) } : {}),
    answer: idx.indexOf(q.answer),
  };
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

// Puntaje de precision en el mapa (coordenadas 0..100). Distancia 0 = 250 pts, >= 32 = 0 pts.
export function scorePin(x, y, tx, ty) {
  const dist = Math.hypot((Number(x) || 0) - tx, (Number(y) || 0) - ty);
  const pts = Math.max(0, Math.round(250 - dist * 8));
  return { dist: Math.round(dist * 10) / 10, pts };
}

// Puntaje de ojo de escala (valor 0..100). Error 0 = 250 pts, >= 35 = 0 pts.
export function scoreScale(val, target) {
  const err = Math.abs((Number(val) || 0) - target);
  const pts = Math.max(0, Math.round(250 - err * 7.5));
  return { err: Math.round(err * 10) / 10, pts };
}

// Movimiento segun posicion en el ranking (0 = primero). Tabla automatica lineal de +3 a -2.
export function moveFor(rank, n, moves) {
  if (moves && moves.length) return moves[Math.min(rank, moves.length - 1)];
  if (n <= 1) return 0;
  return Math.round(3 - (5 * rank) / (n - 1));
}

// Avanza en circuito cerrado de 21 casillas exteriores (tablero TBE oficial) y detecta si pasa por la Maqueta de Oro.
// No permite retroceder por debajo de la salida al inicio de la partida (progress >= 0).
export function stepLoop(from, move, starTile, loopLen = TBE_MAIN_LOOP_LEN, prevProgress = from) {
  let cur = ((from % loopLen) + loopLen) % loopLen;
  let progress = Math.max(0, Number(prevProgress) || 0);
  let earnedStar = false;
  if (move > 0) {
    for (let i = 0; i < move; i++) {
      cur = (cur + 1) % loopLen;
      progress++;
      if (cur === starTile) earnedStar = true;
    }
  } else if (move < 0) {
    const back = Math.min(progress, Math.abs(move));
    progress -= back;
    cur = (((cur - back) % loopLen) + loopLen) % loopLen;
  }
  return { to: cur, earnedStar, progress };
}

export function nextStarSpot(current, rnd = Math.random) {
  const others = TBE_STAR_SPOTS.filter((s) => s !== current);
  return others[Math.floor(rnd() * others.length)] ?? TBE_STAR_SPOTS[0];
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

export function moveText(copy, move, rnd = Math.random, unitSingular = 'casilla', unitPlural = 'casillas') {
  const list = move > 0 ? copy.up : move < 0 ? copy.down : copy.stay;
  const tpl = list[Math.floor(rnd() * list.length)] || '';
  const n = Math.abs(move);
  return tpl.replace('{n}', `${n} ${n === 1 ? unitSingular : unitPlural}`);
}

export function genCode(rnd = Math.random) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(rnd() * A.length)];
  return s;
}

// Premios humoristicos del final de la partida. Cada premio: { key, pid, name, team, pts }.
// Solo cuentan jugadores que participaron; con menos de 3 jugadores se omiten los premios "malos".
export function computeAwards(players) {
  const played = players.filter((p) => p.played || p.total > 0);
  if (!played.length) return [];
  const byTotal = [...played].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const mk = (key, p) => ({ key, pid: p.id, name: p.name, team: p.team, pts: p.total });
  const out = [mk('mvp', byTotal[0])];
  if (played.length >= 3) {
    out.push(mk('humo', byTotal[byTotal.length - 1]));
    const mid = byTotal[Math.floor(byTotal.length / 2)];
    if (mid.id !== byTotal[0].id && mid.id !== byTotal[byTotal.length - 1].id) out.push(mk('medio', mid));
  }
  return out;
}
