/**
 * Exporta los 3 archivos SVG de 60x60 cm en español (estilo tatianabilbao.com):
 *  - tablero/tablero-tbe-web-60x60cm.svg   (blanco puro + dibujo a línea + 8 categorías)
 *  - tablero/tablero-tbe-color-60x60cm.svg (vectorial puro minimalista)
 *  - tablero/tablero-tbe-laser-60x60cm.svg (corte láser + 4 módulos 30x30 cm)
 * Uso: node tablero/export-svgs.mjs [url-del-juego-para-el-qr]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../public/tablero/qr.js';
import '../public/tablero/board-svg.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pubTablero = path.join(rootDir, 'public', 'tablero');

const { renderBoardSvg } = globalThis.TBEBoardSVG;
const board = JSON.parse(fs.readFileSync(path.join(pubTablero, 'board-data.json'), 'utf8'));
const qrUrl = process.argv[2] || 'https://tatianabilbao.com';

const artPath = path.join(pubTablero, 'city-drawing-tbe.jpg');
const artDataUri = 'data:image/jpeg;base64,' + fs.readFileSync(artPath).toString('base64');

const webStyleSvg = renderBoardSvg(board, { mode: 'art', lang: 'es', artHref: artDataUri, showModules: false, qrUrl });
const cleanSvg = renderBoardSvg(board, { mode: 'color', lang: 'es', showModules: false, qrUrl });
const laserSvg = renderBoardSvg(board, { mode: 'laser', lang: 'es', showModules: true, qrUrl });

const xmlHead = '<?xml version="1.0" encoding="UTF-8"?>\n';
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-web-60x60cm.svg'), xmlHead + webStyleSvg, 'utf8');
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-color-60x60cm.svg'), xmlHead + cleanSvg, 'utf8');
fs.writeFileSync(path.join(__dirname, 'tablero-tbe-laser-60x60cm.svg'), xmlHead + laserSvg, 'utf8');

console.log('Tableros 60x60 cm exportados en español (QR -> ' + qrUrl + ')');
