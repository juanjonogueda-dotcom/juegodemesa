import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';

test('movimiento: 6 equipos va de +3 a -2', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((r) => E.moveFor(r, 6)), [3, 2, 1, 0, -1, -2]);
  assert.deepEqual([0, 1].map((r) => E.moveFor(r, 2)), [3, -2]);
});
test('ranking: empates comparten rango; todos iguales no se mueven', () => {
  const r = E.rankTeams([{ teamId: 'a', score: 10 }, { teamId: 'b', score: 10 }, { teamId: 'c', score: 5 }]);
  assert.deepEqual(r.map((x) => x.rank), [0, 0, 2]);
  assert.ok(E.rankTeams([{ teamId: 'a', score: 0 }, { teamId: 'b', score: 0 }]).every((x) => x.move === 0));
});
test('tabla de movimientos personalizada', () => {
  const r = E.rankTeams([{ teamId: 'a', score: 9 }, { teamId: 'b', score: 1 }], [5, -5]);
  assert.deepEqual(r.map((x) => x.move), [5, -5]);
});
test('puntos: bono por rapidez', () => {
  assert.equal(E.scoreAnswer(true, 15000, 15000), 200);
  assert.equal(E.scoreAnswer(true, 0, 15000), 100);
  assert.equal(E.scoreAnswer(false, 15000, 15000), 0);
});
test('prepareQuestion conserva la respuesta correcta', () => {
  const q = { type: 'trivia', options: ['a', 'b', 'c', 'd'], answer: 2 };
  for (let i = 0; i < 20; i++) assert.equal(E.prepareQuestion(q).options[E.prepareQuestion(q).answer === undefined ? 0 : 0] !== undefined, true);
  const p = E.prepareQuestion(q);
  assert.equal(p.options[p.answer], 'c');
});
test('pickQuestions no repite hasta agotar', () => {
  const qs = [1, 2, 3, 4].map((i) => ({ id: 'q' + i, type: 'x' }));
  const a = E.pickQuestions(qs, 'x', 3, []);
  const b = E.pickQuestions(qs, 'x', 3, a.used);
  assert.equal(new Set([...a.picked, ...b.picked].map((q) => q.id)).size >= 4, true);
});
test('clampConfig respeta límites', () => {
  const c = E.clampConfig({ teamCount: 99, seconds: 1, rounds: 'x' }, E.defaultConfig(), ['trivia']);
  assert.equal(c.teams.length, 8); assert.equal(c.seconds, 5); assert.equal(c.rounds, 6);
});
test('stepLoop avanza en circuito cerrado, no retrocede antes de salida y otorga Maqueta de Oro', () => {
  const res = E.stepLoop(4, 3, 6, 21, 4);
  assert.equal(res.to, 7);
  assert.equal(res.progress, 7);
  assert.equal(res.earnedStar, true);
  const clamped = E.stepLoop(0, -2, 6, 21, 0);
  assert.equal(clamped.to, 0);
  assert.equal(clamped.progress, 0);
  assert.equal(clamped.earnedStar, false);
  const back = E.stepLoop(5, -2, 6, 21, 5);
  assert.equal(back.to, 3);
  assert.equal(back.progress, 3);
});
test('prepareQuestion soporta todos los tipos interactivos', () => {
  for (const t of ['collage', 'tapial', 'mapa', 'escala', 'swipe']) {
    assert.equal(E.prepareQuestion({ id: 'x', type: t, prompt: 'p' }).type, t);
  }
  const d = E.prepareQuestion({ id: 'd1', type: 'dibuja', options: ['a', 'b', 'c', 'd'], optionsEn: ['A', 'B', 'C', 'D'], answer: 0 });
  assert.equal(d.options[d.answer], 'a');
  assert.equal(d.optionsEn[d.answer], 'A');
});
test('scorePin y scoreScale premian precision exacta y penalizan error grande', () => {
  assert.equal(E.scorePin(50, 50, 50, 50).pts, 250);
  assert.equal(E.scorePin(0, 0, 80, 80).pts, 0);
  assert.equal(E.scoreScale(62, 62).pts, 250);
  assert.ok(E.scoreScale(60, 62).pts > 220);
  assert.equal(E.scoreScale(10, 90).pts, 0);
});

test('computeAwards: MVP, humo y medianía; vacío sin jugadores', () => {
  assert.deepEqual(E.computeAwards([]), []);
  const mk = (id, total) => ({ id, name: id, team: 't1', total, played: true });
  const a = E.computeAwards([mk('a', 10), mk('b', 50), mk('c', 30), mk('d', 5), mk('e', 20)]);
  assert.deepEqual(a.map((x) => [x.key, x.pid]), [['mvp', 'b'], ['humo', 'd'], ['medio', 'e']]);
  assert.equal(E.computeAwards([mk('a', 1), mk('b', 2)]).length, 1);
});
