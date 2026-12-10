// Prueba de UI en celular (requiere playwright instalado): con 40 bots respondiendo, el toque de un jugador real no debe perderse
// y no debe haber errores de JS. Uso: BASE=http://localhost:8787 node test/ui.mjs
let chromium, devices;
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
try { ({ chromium, devices } = req('playwright')); } catch { console.log('SKIP: playwright no instalado'); process.exit(0); }
const BASE = process.env.BASE || 'http://localhost:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.error('FALLO:', m); process.exit(1); };
const { code, hostKey } = await (await fetch(BASE + '/api/create', { method: 'POST' })).json();
const open = async (hello) => { const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/ws/' + code); const c = { ws, S: null }; ws.onopen = () => ws.send(JSON.stringify(hello)); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'state') c.S = m; }; await sleep(150); return c; };
const host = await open({ t: 'hello', role: 'host', key: hostKey });
host.ws.send(JSON.stringify({ t: 'config', config: { teamCount: 4, rounds: 2, perRound: 1, seconds: 20, board: 27, moveSeconds: 10, types: ['trivia'] } }));
const bots = [];
for (let i = 0; i < 40; i++) bots.push(await open({ t: 'hello', role: 'player', name: 'B' + i, team: 'auto' }));
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['iPhone 13'] });
const ph = await ctx.newPage();
const errs = []; ph.on('pageerror', (e) => errs.push(e.message));
await ph.goto(BASE + '/?c=' + code);
await ph.fill('#name', 'Real'); await ph.click('text=Entrar al juego'); await sleep(600);
host.ws.send(JSON.stringify({ t: 'start' }));
await ph.waitForSelector('button.opt', { timeout: 5000 });
// los bots responden poco a poco para generar muchos estados mientras el jugador real toca
bots.forEach((p, i) => setTimeout(() => p.ws.send(JSON.stringify({ t: 'answer', choice: i % 2 })), 100 + i * 60));
await sleep(900);
await ph.locator('button.opt').nth(2).tap();
await sleep(500);
const chosen = await ph.locator('button.opt.chosen').count();
if (chosen !== 1) fail('el toque del jugador se perdió (opciones elegidas: ' + chosen + ')');
if (errs.length) fail('errores de JS: ' + errs.join(' | '));
await b.close();
console.log('OK UI: toque conservado con 40 bots activos, sin errores de JS');
process.exit(0);
