import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../public/tablero/qr.js';
import '../public/tablero/board-svg.js';

const content = JSON.parse(fs.readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'));
const board = JSON.parse(fs.readFileSync(new URL('../public/tablero/board-data.json', import.meta.url), 'utf8'));

test('content.json tiene los 8 tipos de microjuego y preguntas bilingues ES/EN validas', () => {
  for (const t of ['trivia', 'adivina', 'mapa', 'dibuja', 'swipe', 'escala', 'collage', 'tapial']) {
    assert.ok(content.types[t] && content.types[t].labelEn, `falta tipo o traduccion ${t}`);
    const qs = content.questions.filter((q) => q.type === t);
    assert.ok(qs.length >= 3, `muy pocas preguntas de ${t}: ${qs.length}`);
  }
  for (const q of content.questions) {
    assert.ok(q.id && q.prompt && q.promptEn, `pregunta incompleta o sin traduccion EN: ${q.id}`);
    if (['trivia', 'adivina', 'dibuja'].includes(q.type)) {
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      assert.ok(Array.isArray(q.optionsEn) && q.optionsEn.length === q.options.length, `optionsEn desalineado en ${q.id}`);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    }
    if (q.type === 'adivina') {
      assert.ok(Array.isArray(q.cluesEn) && q.cluesEn.length === q.clues.length, `cluesEn desalineado en ${q.id}`);
    }
    if (q.type === 'mapa') {
      assert.ok(Number.isFinite(q.tx) && Number.isFinite(q.ty) && q.place && q.placeEn);
    }
    if (q.type === 'escala') {
      assert.ok(Number.isFinite(q.target) && q.scene);
    }
    if (q.type === 'swipe') {
      assert.ok(Array.isArray(q.cards) && q.cards.length >= 6);
      for (const c of q.cards) assert.ok(c.t && c.tEn && typeof c.ok === 'boolean');
    }
  }
  assert.ok(Array.isArray(content.events) && content.events.length >= 4);
  for (const ev of content.events) assert.ok(ev.title && ev.titleEn && ev.desc && ev.descEn);
});

test('board-data.json tiene 27 proyectos reales y traducciones ES/EN validas', () => {
  assert.equal(board.tiles.length, 27);
  assert.equal(board.categories.length, 8);
  const catIds = new Set(board.categories.map((c) => c.id));
  const tileIds = new Set(board.tiles.map((t) => t.id));
  for (const c of board.categories) assert.ok(c.name && c.nameEn);
  for (const t of board.tiles) {
    assert.ok(catIds.has(t.category), `categoria invalida en #${t.id}: ${t.category}`);
    assert.ok(t.name && t.nameEn, `falta nombre ES/EN en #${t.id}`);
    assert.ok(t.image && t.image.startsWith('/tablero/proyectos/'), `falta imagen oficial en #${t.id}`);
    assert.ok(fs.existsSync(new URL(`../public${t.image}`, import.meta.url)), `archivo de imagen faltante para #${t.id}: ${t.image}`);
    assert.ok(Array.isArray(t.next) && t.next.length >= 1, `sin destino en #${t.id}`);
    for (const n of t.next) assert.ok(tileIds.has(n), `destino inexistente ${n} desde #${t.id}`);
  }
  assert.ok(fs.existsSync(new URL('../public/tablero/ciudad-imaginaria.webp', import.meta.url)), 'falta ciudad-imaginaria.webp');
});

test('QR y SVG del tablero se generan en espanol (impreso) e ingles (digital) en los 3 modos', () => {
  const mat = globalThis.TBEQR.makeMatrix('https://juego-de-mesa.workers.dev/?c=ABCD');
  assert.ok(mat.length >= 21);
  for (const mode of ['art', 'color', 'laser']) {
    const svgEs = globalThis.TBEBoardSVG.renderBoardSvg(board, { mode, lang: 'es', qrUrl: 'https://tatianabilbao.com' });
    assert.ok(svgEs.startsWith('<svg ') && svgEs.endsWith('</svg>'));
    assert.ok(svgEs.includes('Jardín Botánico') && svgEs.includes('Escanea para jugar'));
    const svgEn = globalThis.TBEBoardSVG.renderBoardSvg(board, { mode, lang: 'en', qrUrl: 'https://tatianabilbao.com' });
    assert.ok(svgEn.includes('Botanical Garden') && svgEn.includes('Scan to Play'));
  }
});
