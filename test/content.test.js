import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../shared/qr.js';
import '../shared/board-svg.js';

const content = JSON.parse(fs.readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'));
const board = JSON.parse(fs.readFileSync(new URL('../shared/board-data.json', import.meta.url), 'utf8'));

test('content.json tiene los 5 tipos de microjuego y preguntas validas', () => {
  for (const t of ['trivia', 'adivina', 'collage', 'tapial', 'vf']) {
    assert.ok(content.types[t], `falta tipo ${t}`);
    const qs = content.questions.filter((q) => q.type === t);
    assert.ok(qs.length >= 3, `muy pocas preguntas de ${t}: ${qs.length}`);
  }
  for (const q of content.questions) {
    assert.ok(q.id && q.prompt, `pregunta incompleta ${q.id}`);
    if (q.type === 'trivia' || q.type === 'adivina') {
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    }
    if (q.type === 'vf') {
      assert.ok(q.answer === 0 || q.answer === 1);
    }
  }
  assert.ok(Array.isArray(content.events) && content.events.length >= 4);
});

test('board-data.json tiene 27 proyectos reales de tatianabilbao.com y enlaces validos', () => {
  assert.equal(board.tiles.length, 27);
  assert.equal(board.categories.length, 8);
  const catIds = new Set(board.categories.map((c) => c.id));
  const tileIds = new Set(board.tiles.map((t) => t.id));
  for (const t of board.tiles) {
    assert.ok(catIds.has(t.category), `categoria invalida en #${t.id}: ${t.category}`);
    assert.ok(Array.isArray(t.next) && t.next.length >= 1, `sin destino en #${t.id}`);
    for (const n of t.next) assert.ok(tileIds.has(n), `destino inexistente ${n} desde #${t.id}`);
  }
});

test('QR y SVG del tablero se generan en los 3 modos (art, color, laser)', () => {
  const mat = globalThis.TBEQR.makeMatrix('https://juego-de-mesa.workers.dev/?c=ABCD');
  assert.ok(mat.length >= 21);
  for (const mode of ['art', 'color', 'laser']) {
    const svg = globalThis.TBEBoardSVG.renderBoardSvg(board, { mode, qrUrl: 'https://tatianabilbao.com' });
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), `SVG invalido en modo ${mode}`);
    assert.ok(svg.includes('Tatiana') && svg.includes('Botanical Garden'));
  }
});
