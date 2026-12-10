/**
 * Exports standalone 60x60cm SVG files in the exact tatianabilbao.com visual system:
 *  - tablero-tbe-web-60x60cm.svg   (Pure white + City Drawing ink lines + 8 exact category colors)
 *  - tablero-tbe-clean-60x60cm.svg (Pure vector minimal white + 8 exact category colors)
 *  - tablero-tbe-laser-60x60cm.svg (Laser engraving / cut + 4x 30x30cm modular guides)
 * Run: node tablero/export-svgs.mjs [optional-qr-url]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../shared/qr.js';
import '../shared/board-svg.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const { renderBoardSvg } = globalThis.TBEBoardSVG;
const board = JSON.parse(fs.readFileSync(path.join(rootDir, 'shared', 'board-data.json'), 'utf8'));
const qrUrl = process.argv[2] || 'https://tatianabilbao.com';

const artPath = path.join(__dirname, 'city-drawing-tbe.jpg');
const artDataUri = 'data:image/jpeg;base64,' + fs.readFileSync(artPath).toString('base64');

const webStyleSvg = renderBoardSvg(board, { mode: 'art', lang: 'es', artHref: artDataUri, showModules: false, qrUrl });
const cleanSvg = renderBoardSvg(board, { mode: 'color', lang: 'es', showModules: false, qrUrl });
const laserSvg = renderBoardSvg(board, { mode: 'laser', lang: 'es', showModules: true, qrUrl });

const xmlHead = '<?xml version="1.0" encoding="UTF-8"?>\n';
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-web-60x60cm.svg'), xmlHead + webStyleSvg, 'utf8');
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-color-60x60cm.svg'), xmlHead + cleanSvg, 'utf8');
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-laser-60x60cm.svg'), xmlHead + laserSvg, 'utf8');

const pubTablero = path.join(rootDir, 'public', 'tablero');
fs.mkdirSync(pubTablero, { recursive: true });
fs.copyFileSync(path.join(rootDir, 'shared', 'board-data.json'), path.join(pubTablero, 'board-data.json'));
fs.copyFileSync(path.join(rootDir, 'shared', 'board-svg.js'), path.join(pubTablero, 'board-svg.js'));
fs.copyFileSync(path.join(rootDir, 'shared', 'qr.js'), path.join(pubTablero, 'qr.js'));
fs.copyFileSync(path.join(__dirname, 'tablero-tbe.html'), path.join(pubTablero, 'index.html'));

console.log('Exported tatianabilbao.com-styled 60x60cm boards:');
console.log(' - tablero/tablero-tbe-web-60x60cm.svg (blanco puro + dibujo a linea + 8 categorias exactas)');
console.log(' - tablero/tablero-tbe-color-60x60cm.svg (vectorial puro minimalista)');
console.log(' - tablero/tablero-tbe-laser-60x60cm.svg (corte laser + 4 modulos 30x30cm)');
