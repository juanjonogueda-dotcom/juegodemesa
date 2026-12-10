'use strict';
/**
 * Tatiana Bilbao ESTUDIO — 6 Interactive Tactile Mobile Minigames & Web Audio SFX
 * 1. Collage Expres (touch studio + SVG renderer)
 * 2. Apila el Tapial 2.0 (60fps canvas + falling offcut debris + combo streaks)
 * 3. Donde en el Mundo (architectural SVG map pin-drop + shared reveal map)
 * 4. Trazo a Mano (live real-time WebSocket architectural sketch pad & viewer)
 * 5. Cambio de Programa (Tinder-style touch swipe card deck with spring tilt)
 * 6. Ojo de Escala (live interactive architectural section proportion ruler)
 */
(function (root) {
  // ---------- Web Audio SFX ----------
  let audioCtx = null;
  let muted = false;
  function tone(freq, dur, type = 'sine', gain = 0.075, delay = 0) {
    if (muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch {}
  }

  const SFX = {
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    tap() { tone(440, 0.055, 'triangle', 0.055); },
    good() { tone(523, 0.11, 'triangle', 0.075, 0); tone(659, 0.13, 'triangle', 0.075, 0.08); tone(784, 0.2, 'triangle', 0.08, 0.16); },
    bad() { tone(235, 0.14, 'sawtooth', 0.045, 0); tone(175, 0.2, 'sawtooth', 0.045, 0.1); },
    drop(perfect, combo = 0) {
      if (perfect) {
        const base = 520 + Math.min(combo, 6) * 55;
        tone(base, 0.08, 'triangle', 0.075);
        tone(base * 1.25, 0.15, 'triangle', 0.075, 0.055);
      } else {
        tone(255, 0.08, 'square', 0.035);
      }
    },
    dice() { [320, 410, 520, 460, 620].forEach((f, i) => tone(f, 0.05, 'triangle', 0.055, i * 0.05)); },
    star() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, i * 0.085)); },
  };

  // ---------- 1. COLLAGE EXPRES ----------
  const STICKERS = [
    { k: 'tapial', label: 'Tapial', labelEn: 'Rammed Earth', svg: `<g><rect x="-36" y="-22" width="72" height="44" rx="1" fill="#C86D51" stroke="#000" stroke-width="1.8"/><line x1="-36" y1="-10" x2="36" y2="-10" stroke="#9A452B" stroke-width="3"/><line x1="-36" y1="2" x2="36" y2="2" stroke="#E09474" stroke-width="4"/><line x1="-36" y1="12" x2="36" y2="12" stroke="#9A452B" stroke-width="2.5"/></g>` },
    { k: 'concreto', label: 'Arco', labelEn: 'Arch', svg: `<g><path d="M-34,24 V-22 H34 V24 H14 V2 A14,14 0 0 0 -14,2 V24 Z" fill="#D2CEC6" stroke="#000" stroke-width="1.8"/><circle cx="-24" cy="-12" r="1.8" fill="#666"/><circle cx="24" cy="-12" r="1.8" fill="#666"/></g>` },
    { k: 'techo', label: 'Vivienda+', labelEn: 'Housing+', svg: `<g><polygon points="-32,22 -32,-4 0,-28 32,-4 32,22" fill="#EFE8DA" stroke="#000" stroke-width="1.8"/><rect x="-10" y="2" width="20" height="20" fill="#204aff" fill-opacity="0.72" stroke="#000" stroke-width="1.5"/><line x1="-35" y1="-1" x2="0" y2="-30" stroke="#f22100" stroke-width="3.5"/></g>` },
    { k: 'palmera', label: 'Botánico', labelEn: 'Botanical', svg: `<g><path d="M-4,30 Q0,4 6,-16" fill="none" stroke="#6B4E37" stroke-width="4.5" stroke-linecap="round"/><path d="M6,-16 Q-22,-28 -30,-6 Q-12,-14 6,-16 Z" fill="#00a600" fill-opacity="0.78" stroke="#000" stroke-width="1.4"/><path d="M6,-16 Q32,-30 34,-4 Q16,-14 6,-16 Z" fill="#008000" fill-opacity="0.82" stroke="#000" stroke-width="1.4"/><path d="M6,-16 Q-6,-36 16,-34 Q10,-22 6,-16 Z" fill="#4cb54c" stroke="#000" stroke-width="1.4"/></g>` },
    { k: 'mar', label: 'Mar Cortés', labelEn: 'Sea of Cortez', svg: `<g><path d="M-40,12 Q-26,-6 -12,6 T16,4 T40,10 V24 H-40 Z" fill="#2B6E8C" fill-opacity="0.82" stroke="#000" stroke-width="1.6"/><path d="M-32,16 Q-18,6 -4,14 T24,14" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/></g>` },
    { k: 'escala', label: 'Escala H.', labelEn: 'Scale Fig.', svg: `<g><circle cx="0" cy="-20" r="6.5" fill="#000"/><path d="M-7,-10 H7 L9,12 H3.5 V30 H-3.5 V12 H-9 Z" fill="#000"/></g>` },
    { k: 'perro', label: 'Perrito', labelEn: 'Dog', svg: `<g><rect x="-18" y="-4" width="30" height="14" rx="6" fill="#a96800" stroke="#000" stroke-width="1.6"/><circle cx="14" cy="-10" r="8" fill="#a96800" stroke="#000" stroke-width="1.6"/><path d="M18,-14 L22,-4" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><line x1="-12" y1="10" x2="-12" y2="22" stroke="#000" stroke-width="2.6"/><line x1="8" y1="10" x2="8" y2="22" stroke="#000" stroke-width="2.6"/><path d="M-18,0 L-26,-8" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></g>` },
    { k: 'pinata', label: 'Piñata', labelEn: 'Piñata', svg: `<g><polygon points="0,-28 7,-10 26,-12 12,2 22,20 4,11 -6,28 -10,9 -28,8 -13,-4 -22,-22 -4,-12" fill="#9625a6" stroke="#000" stroke-width="1.6"/><circle cx="0" cy="0" r="9" fill="#ffce2f" stroke="#000" stroke-width="1.4"/></g>` },
    { k: 'arbolnav', label: 'Pino Nav.', labelEn: 'Xmas Tree', svg: `<g><polygon points="0,-30 22,6 -22,6" fill="#00a600" fill-opacity="0.82" stroke="#000" stroke-width="1.6"/><polygon points="0,-16 26,18 -26,18" fill="#007d00" fill-opacity="0.85" stroke="#000" stroke-width="1.6"/><rect x="-5" y="18" width="10" height="10" fill="#a96800"/><circle cx="0" cy="-30" r="5" fill="#ffce2f" stroke="#000" stroke-width="1.2"/></g>` },
    { k: 'sol', label: 'Sol', labelEn: 'Sun', svg: `<g><circle cx="0" cy="0" r="19" fill="#ffce2f" stroke="#000" stroke-width="1.6"/></g>` },
    { k: 'nube', label: 'Nube', labelEn: 'Cloud', svg: `<g><path d="M-26,12 H26 A12,12 0 0 0 24,-10 A16,16 0 0 0 -8,-14 A13,13 0 0 0 -26,12 Z" fill="#FFFFFF" stroke="#000" stroke-width="1.6"/></g>` },
    { k: 'cafe', label: 'Café TBE', labelEn: 'Coffee', svg: `<g><rect x="-15" y="-12" width="26" height="28" rx="3" fill="#FFF" stroke="#000" stroke-width="1.8"/><path d="M11,-6 H18 A6,6 0 0 1 18,8 H11" fill="none" stroke="#000" stroke-width="2.2"/><path d="M-6,-18 Q-2,-24 -6,-28 M4,-18 Q8,-24 4,-28" fill="none" stroke="#f22100" stroke-width="1.8" stroke-linecap="round"/></g>` }
  ];

  const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.k, s]));
  const PAPER_TINTS = ['#FFFFFF', '#F4EFE5', '#EAF4EC', '#F9ECE8', '#EAF0FA', '#181818'];

  function renderCollageSvg(collage) {
    const bg = collage.bg || '#FFFFFF';
    const items = (collage.items || []).map((it) => {
      const st = STICKER_MAP[it.k] || STICKERS[0];
      const cx = (it.x * 3).toFixed(1);
      const cy = (it.y * 3).toFixed(1);
      const sx = ((it.f === -1 ? -1 : 1) * Number(it.s || 1)).toFixed(2);
      const sy = Number(it.s || 1).toFixed(2);
      const rot = Math.round(it.r || 0);
      return `<g transform="translate(${cx},${cy}) rotate(${rot}) scale(${sx},${sy})">${st.svg}</g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="${bg}"/>
      <path d="M0,220 Q120,185 300,225" fill="none" stroke="#000" stroke-opacity="0.1" stroke-width="1"/>
      <path d="M0,255 Q160,235 300,265" fill="none" stroke="#000" stroke-opacity="0.08" stroke-width="1"/>
      ${items}
    </svg>`;
  }

  function mountCollageEditor(container, { onSubmit, initialPalette, lang }) {
    const isEn = lang === 'en';
    const defaultBg = initialPalette === 'mar' ? '#EAF0FA'
      : initialPalette === 'botanico' ? '#EAF4EC'
      : initialPalette === 'tapial' ? '#F9ECE8' : '#FFFFFF';

    const state = {
      bg: defaultBg,
      items: [
        { id: 1, k: 'tapial', x: 52, y: 66, s: 1.15, r: 0, f: 1 },
        { id: 2, k: 'escala', x: 28, y: 74, s: 0.85, r: 0, f: 1 },
      ],
      selectedId: 1,
      nextId: 3,
      submitted: false,
    };

    container.innerHTML = `
      <div class="collage-stage" id="c-stage" style="background:${state.bg}"></div>
      <div class="collage-toolbar">
        <div class="row nowrap" style="gap:4px">
          ${PAPER_TINTS.map((c) => `<button type="button" class="swatch" data-cbg="${c}" style="background:${c}" aria-label="Papel"></button>`).join('')}
        </div>
        <div class="row nowrap" style="gap:4px">
          <button type="button" class="tool-btn" data-cedit="smaller" aria-label="Reducir">−</button>
          <button type="button" class="tool-btn" data-cedit="bigger" aria-label="Agrandar">+</button>
          <button type="button" class="tool-btn" data-cedit="rot" aria-label="Rotar">↻</button>
          <button type="button" class="tool-btn" data-cedit="flip" aria-label="Voltear">↔</button>
          <button type="button" class="tool-btn" data-cedit="del" aria-label="Eliminar">×</button>
        </div>
      </div>
      <div class="sticker-tray">
        ${STICKERS.map((s) => `
          <button type="button" class="sticker-btn" data-cadd="${s.k}">
            <svg viewBox="-42 -36 84 72" width="32" height="26">${s.svg}</svg>
            <span>${isEn ? (s.labelEn || s.label) : s.label}</span>
          </button>
        `).join('')}
      </div>
      <button type="button" class="primary" id="c-submit" style="max-width:340px;width:100%;margin:0 auto">${isEn ? '+ Submit Collage' : '+ Enviar collage'}</button>
    `;

    const stage = container.querySelector('#c-stage');
    function draw() {
      stage.style.background = state.bg;
      stage.innerHTML = state.items.map((it) => {
        const st = STICKER_MAP[it.k] || STICKERS[0];
        const sel = it.id === state.selectedId ? 'sel' : '';
        return `<div class="collage-item ${sel}" data-cid="${it.id}" style="left:${it.x}%;top:${it.y}%;transform:translate(-50%,-50%) rotate(${it.r}deg) scale(${(it.f === -1 ? -1 : 1) * it.s},${it.s});">
          <svg viewBox="-42 -36 84 72" width="84" height="72" style="pointer-events:none;display:block">${st.svg}</svg>
        </div>`;
      }).join('');
    }
    draw();

    let dragging = null;
    stage.addEventListener('pointerdown', (e) => {
      if (state.submitted) return;
      const el = e.target.closest('[data-cid]');
      if (!el) return;
      const id = Number(el.dataset.cid);
      state.selectedId = id;
      const rect = stage.getBoundingClientRect();
      dragging = { id, rect };
      stage.setPointerCapture(e.pointerId);
      draw();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!dragging || state.submitted) return;
      const it = state.items.find((x) => x.id === dragging.id);
      if (!it) return;
      it.x = Math.max(5, Math.min(95, ((e.clientX - dragging.rect.left) / dragging.rect.width) * 100));
      it.y = Math.max(5, Math.min(95, ((e.clientY - dragging.rect.top) / dragging.rect.height) * 100));
      const el = stage.querySelector(`[data-cid="${it.id}"]`);
      if (el) { el.style.left = it.x + '%'; el.style.top = it.y + '%'; }
    });
    stage.addEventListener('pointerup', () => { dragging = null; });
    stage.addEventListener('pointercancel', () => { dragging = null; });

    container.addEventListener('click', (e) => {
      if (state.submitted) return;
      const addBtn = e.target.closest('[data-cadd]');
      if (addBtn) {
        if (state.items.length >= 24) return;
        SFX.tap();
        const item = { id: state.nextId++, k: addBtn.dataset.cadd, x: 35 + Math.random() * 30, y: 35 + Math.random() * 30, s: 1, r: 0, f: 1 };
        state.items.push(item);
        state.selectedId = item.id;
        return draw();
      }
      const bgBtn = e.target.closest('[data-cbg]');
      if (bgBtn) { SFX.tap(); state.bg = bgBtn.dataset.cbg; return draw(); }
      const edBtn = e.target.closest('[data-cedit]');
      if (edBtn) {
        const it = state.items.find((x) => x.id === state.selectedId);
        if (!it) return;
        const act = edBtn.dataset.cedit;
        if (act === 'bigger') it.s = Math.min(2.4, +(it.s + 0.2).toFixed(2));
        else if (act === 'smaller') it.s = Math.max(0.45, +(it.s - 0.2).toFixed(2));
        else if (act === 'rot') it.r = (it.r + 22) % 360;
        else if (act === 'flip') it.f = it.f === -1 ? 1 : -1;
        else if (act === 'del') {
          state.items = state.items.filter((x) => x.id !== it.id);
          state.selectedId = state.items[state.items.length - 1]?.id || null;
        }
        SFX.tap();
        return draw();
      }
    });

    const serialize = () => ({ bg: state.bg, items: state.items.map(({ k, x, y, s, r, f }) => ({ k, x: Math.round(x), y: Math.round(y), s, r, f })) });
    container.querySelector('#c-submit').addEventListener('click', () => {
      if (state.submitted) return;
      state.submitted = true;
      SFX.good();
      onSubmit(serialize());
    });
    return serialize;
  }

  // ---------- 2. APILA EL TAPIAL 2.0 (Debris Physics + Combo Multiplier) ----------
  function mountTapialGame(container, { theme, lang, onProgress, onFinish }) {
    const isEn = lang === 'en';
    const palettes = {
      ajijic: ['#C86D51', '#B85A3F', '#D98B6C', '#A64D35', '#DF9E82'],
      housing: ['#204aff', '#a96800', '#f22100', '#00a600', '#838383'],
      estoa: ['#8E877D', '#A7A095', '#736C62', '#B5AEA2', '#6B655D'],
    };
    const colors = palettes[theme] || palettes.ajijic;

    container.innerHTML = `
      <div class="tapial-wrap">
        <div class="tapial-hud">
          <span class="kicker">${isEn ? 'Layers' : 'Pisos'} <b id="tap-layers" style="color:#000;font-size:1rem">0</b></span>
          <span class="kicker" id="tap-combo" style="color:#00a600"></span>
          <span class="kicker">${isEn ? 'Points' : 'Puntos'} <b id="tap-pts" style="color:#000;font-size:1rem">0</b></span>
        </div>
        <canvas class="tapial-canvas" id="tap-canvas" width="300" height="390"></canvas>
        <p class="muted center italic" id="tap-msg" style="min-height:1.35em">${isEn ? 'Tap the canvas or button to drop each layer.' : 'Toca el lienzo o el botón para soltar cada capa.'}</p>
        <button type="button" class="primary" id="tap-drop" style="width:100%;max-width:320px">${isEn ? '+ Drop Layer' : '+ Soltar capa'}</button>
      </div>
    `;

    const canvas = container.querySelector('#tap-canvas');
    const ctx = canvas.getContext('2d');
    const layersEl = container.querySelector('#tap-layers');
    const comboEl = container.querySelector('#tap-combo');
    const ptsEl = container.querySelector('#tap-pts');
    const msgEl = container.querySelector('#tap-msg');
    const dropBtn = container.querySelector('#tap-drop');

    const W = 300, H = 390, BH = 25;
    const stack = [{ x: 85, w: 130, color: '#333333' }];
    const debris = [];
    let cur = { x: 20, w: 130, dir: 1, speed: 2.9 };
    let pts = 0, combo = 0, ended = false, flash = 0, rafId = 0;

    function finishGame(reason) {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      dropBtn.disabled = true;
      msgEl.textContent = reason;
      onFinish({ pts, layers: stack.length - 1 });
    }

    function drop() {
      if (ended) return;
      const top = stack[stack.length - 1];
      const left = Math.max(top.x, cur.x);
      const right = Math.min(top.x + top.w, cur.x + cur.w);
      const overlap = right - left;
      const col = colors[(stack.length - 1) % colors.length];
      const camOffset = Math.max(0, (stack.length - 8) * BH);
      const dropY = H - (stack.length + 1) * BH + camOffset - 16;

      if (overlap <= 4) {
        debris.push({ x: cur.x, y: dropY, w: cur.w, vx: cur.dir * 1.6, vy: -1, rot: 0, vr: cur.dir * 0.08, color: col });
        SFX.bad();
        return finishGame(isEn
          ? `Wall collapsed — ${stack.length - 1} layers (${pts} pts).`
          : `Se derrumbó el muro — ${stack.length - 1} pisos (${pts} pts).`);
      }

      const perfect = Math.abs(cur.x - top.x) <= 5.5;
      const placedX = perfect ? top.x : left;
      const placedW = perfect ? top.w : overlap;

      // Spawn sheared falling offcut chunk!
      if (!perfect) {
        const cutW = cur.w - overlap;
        const cutX = cur.x < top.x ? cur.x : right;
        const dir = cur.x < top.x ? -1 : 1;
        if (cutW > 2) debris.push({ x: cutX, y: dropY, w: cutW, vx: dir * 1.4, vy: -1.4, rot: 0, vr: dir * 0.09, color: col });
      }

      stack.push({ x: placedX, w: placedW, color: col });
      combo = perfect ? combo + 1 : 0;
      const mult = perfect ? Math.min(4, 1 + combo) : 1;
      const gain = (25 + (perfect ? 20 : Math.round((overlap / top.w) * 15))) * mult;
      pts += gain;
      if (perfect) flash = 14;
      SFX.drop(perfect, combo);

      layersEl.textContent = String(stack.length - 1);
      ptsEl.textContent = String(pts);
      comboEl.textContent = combo >= 1 ? `×${mult}` : '';
      msgEl.textContent = perfect
        ? (isEn ? `Perfect alignment ×${mult} · +${gain} pts` : `Alineación exacta ×${mult} · +${gain} pts`)
        : `+${gain} pts`;
      if (onProgress) onProgress({ pts, layers: stack.length - 1 });

      const nextSpeed = Math.min(6.6, 2.9 + (stack.length - 1) * 0.25);
      const startLeft = stack.length % 2 === 0;
      cur = { x: startLeft ? 10 : W - placedW - 10, w: placedW, dir: startLeft ? 1 : -1, speed: nextSpeed };

      if (stack.length >= 22) {
        SFX.good();
        finishGame(isEn
          ? `Structure complete — ${stack.length - 1} layers (${pts} pts).`
          : `Obra terminada — ${stack.length - 1} pisos (${pts} pts).`);
      }
    }

    function loop() {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 25) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 25) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      const camOffset = Math.max(0, (stack.length - 8) * BH);

      stack.forEach((b, idx) => {
        const y = H - (idx + 1) * BH + camOffset - 16;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, y, b.w, BH - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(b.x, y + 6, b.w, 2.5);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(b.x, y, b.w, BH - 2);
      });

      // Animate falling offcut chunks
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.x += d.vx; d.y += d.vy; d.vy += 0.35; d.rot += d.vr;
        ctx.save();
        ctx.translate(d.x + d.w / 2, d.y + BH / 2);
        ctx.rotate(d.rot);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w / 2, -BH / 2, d.w, BH - 2);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.strokeRect(-d.w / 2, -BH / 2, d.w, BH - 2);
        ctx.restore();
        if (d.y > H + 60) debris.splice(i, 1);
      }

      if (!ended) {
        cur.x += cur.dir * cur.speed;
        if (cur.x <= 6) { cur.x = 6; cur.dir = 1; }
        if (cur.x + cur.w >= W - 6) { cur.x = W - 6 - cur.w; cur.dir = -1; }
        const cy = H - (stack.length + 1) * BH + camOffset - 16;
        ctx.fillStyle = colors[(stack.length - 1) % colors.length];
        ctx.fillRect(cur.x, cy, cur.w, BH - 2);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cur.x, cy, cur.w, BH - 2);
      }

      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 206, 47, ${flash / 42})`;
        ctx.fillRect(0, 0, W, H);
        flash--;
      }
      if (!ended) rafId = requestAnimationFrame(loop);
    }

    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
    dropBtn.addEventListener('click', drop);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (!ended) finishGame(isEn ? `Time up — ${stack.length - 1} layers (${pts} pts).` : `Tiempo terminado — ${stack.length - 1} pisos (${pts} pts).`);
    };
  }

  // ---------- 3. DONDE EN EL MUNDO (Interactive Architectural SVG Map Pin-Drop) ----------
  const MAP_SHAPES = {
    mexico: {
      labelEs: 'MÉXICO', labelEn: 'MEXICO',
      // Crisp editorial architectural silhouette of Mexico (0..100 coordinate box)
      paths: [
        // Baja peninsula
        'M 11,16 L 16,18 L 21,31 L 26,43 L 28,51 L 25,52 L 20,41 L 14,29 L 10,19 Z',
        // Mainland Mexico + Yucatan
        'M 16,17 L 31,20 L 42,20 L 50,28 L 57,33 L 58,43 L 56,52 L 60,62 L 68,69 L 77,68 L 80,60 L 89,58 L 91,66 L 87,74 L 82,74 L 78,80 L 72,86 L 64,85 L 55,80 L 46,74 L 40,66 L 37,54 L 32,44 L 27,34 L 20,24 Z'
      ],
      refs: [
        { x: 56, y: 69, t: 'CDMX' },
        { x: 53, y: 41, t: '' },
      ]
    },
    atlantic: {
      labelEs: 'AMÉRICA · EUROPA', labelEn: 'AMERICAS · EUROPE',
      paths: [
        // North America / US + Mexico
        'M 6,24 L 34,20 L 40,34 L 34,49 L 25,56 L 23,66 L 29,72 L 22,78 L 15,70 L 12,56 L 6,42 Z',
        // Europe (UK, France, Spain, Germany, Italy)
        'M 62,22 L 66,22 L 66,30 L 62,30 Z',
        'M 64,34 L 75,26 L 88,24 L 94,35 L 88,46 L 78,44 L 76,53 L 72,44 L 64,49 L 59,46 L 61,39 Z'
      ],
      refs: [
        { x: 21, y: 71, t: 'MX' },
        { x: 26, y: 42, t: 'US' },
        { x: 74, y: 36, t: 'EU' },
      ]
    }
  };

  function mapBaseSvg(scope, lang) {
    const m = MAP_SHAPES[scope] || MAP_SHAPES.mexico;
    const grid = [20, 40, 60, 80].map((v) =>
      `<line x1="${v}" y1="0" x2="${v}" y2="100" stroke="#ececec" stroke-width="0.4"/><line x1="0" y1="${v}" x2="100" y2="${v}" stroke="#ececec" stroke-width="0.4"/>`
    ).join('');
    const land = m.paths.map((d) => `<path d="${d}" fill="#f5f5f5" stroke="#000000" stroke-width="0.65" stroke-linejoin="round"/>`).join('');
    const refs = (m.refs || []).filter((r) => r.t).map((r) =>
      `<text x="${r.x}" y="${r.y}" text-anchor="middle" font-size="3.2" fill="#9a9a9a" font-family="EB Garamond, Georgia, serif" letter-spacing="0.4">${r.t}</text>`
    ).join('');
    const tag = lang === 'en' ? m.labelEn : m.labelEs;
    return `${grid}${land}${refs}<text x="3" y="6" font-size="3.2" fill="#888" font-family="EB Garamond, Georgia, serif" letter-spacing="0.5">${tag}</text>`;
  }

  function renderMapRevealSvg(scope, tx, ty, results, lang, placeLabel) {
    const lines = (results || []).map((r) =>
      `<line x1="${r.x}" y1="${r.y}" x2="${tx}" y2="${ty}" stroke="${r.color || '#000'}" stroke-width="0.55" stroke-dasharray="1.5 1.2" opacity="0.75"/>`
    ).join('');
    const pins = (results || []).map((r) =>
      `<g transform="translate(${r.x},${r.y})">
        <circle r="2.1" fill="${r.color || '#000'}" stroke="#fff" stroke-width="0.6"/>
        <text x="2.8" y="1" font-size="3.2" fill="#000" font-family="EB Garamond, Georgia, serif">${r.name}</text>
      </g>`
    ).join('');
    const targetPin = `<g transform="translate(${tx},${ty})">
      <circle r="4.2" fill="none" stroke="#00a600" stroke-width="0.7"/>
      <circle r="1.8" fill="#00a600"/>
      <line x1="-6" y1="0" x2="6" y2="0" stroke="#00a600" stroke-width="0.5"/>
      <line x1="0" y1="-6" x2="0" y2="6" stroke="#00a600" stroke-width="0.5"/>
    </g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="map-svg">
      ${mapBaseSvg(scope, lang)}
      ${lines}
      ${pins}
      ${targetPin}
      ${placeLabel ? `<text x="50" y="96" text-anchor="middle" font-size="3.8" font-style="italic" fill="#00a600" font-family="EB Garamond, Georgia, serif">★ ${placeLabel}</text>` : ''}
    </svg>`;
  }

  function mountMapGame(container, { scope, lang, onSubmit }) {
    const isEn = lang === 'en';
    let pin = { x: 50, y: 50, placed: false };
    let sent = false;

    container.innerHTML = `
      <div class="map-wrap">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="map-svg interactive" id="m-svg">
          ${mapBaseSvg(scope, lang)}
          <g id="m-pin" style="display:none">
            <circle r="3.8" fill="none" stroke="#f22100" stroke-width="0.75"/>
            <circle r="1.3" fill="#f22100"/>
            <line x1="-5.5" y1="0" x2="5.5" y2="0" stroke="#f22100" stroke-width="0.55"/>
            <line x1="0" y1="-5.5" x2="0" y2="5.5" stroke="#f22100" stroke-width="0.55"/>
          </g>
        </svg>
        <div class="row between" style="width:100%;max-width:340px">
          <span class="muted italic" id="m-coord">${isEn ? 'Tap the map to place your crosshair' : 'Toca el mapa para colocar tu pin'}</span>
        </div>
        <button type="button" class="primary" id="m-submit" style="width:100%;max-width:340px" disabled>${isEn ? '+ Confirm location' : '+ Confirmar ubicación'}</button>
      </div>
    `;

    const svg = container.querySelector('#m-svg');
    const pinEl = container.querySelector('#m-pin');
    const coordEl = container.querySelector('#m-coord');
    const submitBtn = container.querySelector('#m-submit');

    function place(e) {
      if (sent) return;
      const rect = svg.getBoundingClientRect();
      const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
      pin = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, placed: true };
      pinEl.style.display = '';
      pinEl.setAttribute('transform', `translate(${pin.x},${pin.y})`);
      coordEl.textContent = `X ${pin.x.toFixed(0)} · Y ${pin.y.toFixed(0)}`;
      submitBtn.disabled = false;
      SFX.tap();
    }

    svg.addEventListener('pointerdown', place);
    submitBtn.addEventListener('click', () => {
      if (sent || !pin.placed) return;
      sent = true;
      SFX.good();
      onSubmit({ x: pin.x, y: pin.y });
    });

    return () => {
      if (!sent) { sent = true; onSubmit({ x: pin.x, y: pin.y }); }
    };
  }

  // ---------- 4. TRAZO A MANO (Live Real-Time WebSocket Sketch Pad & Viewer) ----------
  const SKETCH_PENS = ['#000000', '#f22100', '#00a600', '#204aff'];
  let activeSketchViewer = null;

  function drawStrokeOnCtx(ctx, W, H, st) {
    if (!st || !st.pts || st.pts.length < 2) return;
    ctx.strokeStyle = st.c || '#000000';
    ctx.lineWidth = st.w || 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo((st.pts[0][0] / 100) * W, (st.pts[0][1] / 100) * H);
    for (let i = 1; i < st.pts.length; i++) {
      ctx.lineTo((st.pts[i][0] / 100) * W, (st.pts[i][1] / 100) * H);
    }
    ctx.stroke();
  }

  function clearDraftingCanvas(ctx, W, H) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.045)';
    ctx.lineWidth = 1;
    for (let x = 24; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 24; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }

  function mountSketchPad(container, { lang, initialStrokes, onStroke, onClear }) {
    const isEn = lang === 'en';
    let penColor = '#000000';
    container.innerHTML = `
      <div class="sketch-wrap">
        <canvas class="sketch-canvas interactive" id="sk-canvas" width="320" height="260"></canvas>
        <div class="collage-toolbar" style="max-width:320px">
          <div class="row nowrap" style="gap:6px">
            ${SKETCH_PENS.map((c, i) => `<button type="button" class="swatch ${i === 0 ? 'pen-on' : ''}" data-pen="${c}" style="background:${c};border-radius:50%" aria-label="Tinta"></button>`).join('')}
          </div>
          <button type="button" class="tool-btn" id="sk-clear">${isEn ? 'Clear' : 'Limpiar'}</button>
        </div>
      </div>
    `;
    const canvas = container.querySelector('#sk-canvas');
    const ctx = canvas.getContext('2d');
    clearDraftingCanvas(ctx, 320, 260);
    (initialStrokes || []).forEach((s) => drawStrokeOnCtx(ctx, 320, 260, s));

    let curPts = null;
    function getPt(e) {
      const r = canvas.getBoundingClientRect();
      return [
        Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)),
        Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)),
      ];
    }
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const pt = getPt(e);
      curPts = [pt];
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!curPts) return;
      const pt = getPt(e);
      const last = curPts[curPts.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 1.2) return;
      curPts.push(pt);
      drawStrokeOnCtx(ctx, 320, 260, { c: penColor, w: 2.6, pts: [last, pt] });
      if (curPts.length >= 60) {
        onStroke({ c: penColor, w: 2.6, pts: curPts });
        curPts = [pt];
      }
    });
    const finishStroke = () => {
      if (!curPts) return;
      if (curPts.length >= 2) onStroke({ c: penColor, w: 2.6, pts: curPts });
      curPts = null;
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    container.querySelectorAll('[data-pen]').forEach((b) => {
      b.addEventListener('click', () => {
        penColor = b.dataset.pen;
        container.querySelectorAll('[data-pen]').forEach((x) => x.classList.toggle('pen-on', x === b));
        SFX.tap();
      });
    });
    container.querySelector('#sk-clear').addEventListener('click', () => {
      clearDraftingCanvas(ctx, 320, 260);
      SFX.tap();
      onClear();
    });
  }

  function mountSketchViewer(container, initialStrokes) {
    container.innerHTML = `<div class="sketch-wrap"><canvas class="sketch-canvas" id="sk-view" width="320" height="260"></canvas></div>`;
    const canvas = container.querySelector('#sk-view');
    const ctx = canvas.getContext('2d');
    clearDraftingCanvas(ctx, 320, 260);
    (initialStrokes || []).forEach((s) => drawStrokeOnCtx(ctx, 320, 260, s));
    activeSketchViewer = { canvas, ctx };
  }

  function pushLiveStroke(stroke) {
    if (!activeSketchViewer || !document.body.contains(activeSketchViewer.canvas)) {
      activeSketchViewer = null;
      return;
    }
    drawStrokeOnCtx(activeSketchViewer.ctx, 320, 260, stroke);
  }
  function clearLiveSketch() {
    if (!activeSketchViewer || !document.body.contains(activeSketchViewer.canvas)) return;
    clearDraftingCanvas(activeSketchViewer.ctx, 320, 260);
  }

  // ---------- 5. CAMBIO DE PROGRAMA (Tinder-Style Swipe Card Deck) ----------
  function mountSwipeGame(container, { cards, project, lang, onProgress, onFinish }) {
    const isEn = lang === 'en';
    let idx = 0, pts = 0, right = 0, streak = 0, maxStreak = 0, ended = false;

    container.innerHTML = `
      <div class="swipe-wrap">
        <div class="tapial-hud">
          <span class="kicker">${isEn ? 'Card' : 'Tarjeta'} <b id="sw-idx" style="color:#000">1 / ${cards.length}</b></span>
          <span class="kicker" id="sw-streak" style="color:#00a600"></span>
          <span class="kicker">${isEn ? 'Points' : 'Puntos'} <b id="sw-pts" style="color:#000">0</b></span>
        </div>
        <div class="swipe-deck" id="sw-deck"></div>
        <div class="opts two" style="width:100%;max-width:340px">
          <button type="button" class="ghost" id="sw-no" style="border-color:#f22100;color:#f22100">× ${isEn ? 'Reject' : 'Rechazar'}</button>
          <button type="button" class="ghost" id="sw-yes" style="border-color:#00a600;color:#00a600">+ ${isEn ? 'Approve' : 'Aprobar'}</button>
        </div>
      </div>
    `;

    const deck = container.querySelector('#sw-deck');
    const idxEl = container.querySelector('#sw-idx');
    const streakEl = container.querySelector('#sw-streak');
    const ptsEl = container.querySelector('#sw-pts');

    function finish() {
      if (ended) return;
      ended = true;
      onFinish({ pts, right, total: cards.length, streak: maxStreak });
    }

    function decide(approved) {
      if (ended || idx >= cards.length) return;
      const card = cards[idx];
      const ok = Boolean(card.ok) === Boolean(approved);
      if (ok) {
        right++;
        streak++;
        if (streak > maxStreak) maxStreak = streak;
        pts += 35 + Math.min(streak - 1, 5) * 10;
        SFX.good();
      } else {
        streak = 0;
        SFX.bad();
      }
      idx++;
      ptsEl.textContent = String(pts);
      streakEl.textContent = streak >= 2 ? `×${streak}` : '';
      if (onProgress) onProgress({ pts, right, total: cards.length, streak: maxStreak });
      if (idx >= cards.length) return finish();
      idxEl.textContent = `${idx + 1} / ${cards.length}`;
      renderCard();
    }

    function renderCard() {
      const c = cards[idx];
      const txt = isEn && c.tEn ? c.tEn : c.t;
      deck.innerHTML = `
        <div class="swipe-card" id="sw-active">
          <span class="kicker">${project || ''}</span>
          <div class="swipe-text"><i>${txt}</i></div>
          <div class="swipe-stamp yes">+ ${isEn ? 'APPROVE' : 'APROBAR'}</div>
          <div class="swipe-stamp no">× ${isEn ? 'REJECT' : 'RECHAZAR'}</div>
          <span class="muted" style="font-size:0.84rem">${isEn ? '← Swipe left or right →' : '← Desliza izquierda o derecha →'}</span>
        </div>
      `;
      const el = deck.querySelector('#sw-active');
      let startX = 0, dx = 0, dragging = false;
      el.addEventListener('pointerdown', (e) => {
        dragging = true; startX = e.clientX; dx = 0;
        el.setPointerCapture(e.pointerId);
        el.style.transition = 'none';
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        dx = e.clientX - startX;
        el.style.transform = `translateX(${dx}px) rotate(${(dx / 18).toFixed(1)}deg)`;
        el.querySelector('.swipe-stamp.yes').style.opacity = Math.max(0, Math.min(1, dx / 70));
        el.querySelector('.swipe-stamp.no').style.opacity = Math.max(0, Math.min(1, -dx / 70));
      });
      const release = () => {
        if (!dragging) return;
        dragging = false;
        el.style.transition = 'transform 0.18s ease';
        if (dx > 55) { el.style.transform = 'translateX(260px) rotate(14deg)'; setTimeout(() => decide(true), 120); }
        else if (dx < -55) { el.style.transform = 'translateX(-260px) rotate(-14deg)'; setTimeout(() => decide(false), 120); }
        else {
          el.style.transform = '';
          el.querySelector('.swipe-stamp.yes').style.opacity = 0;
          el.querySelector('.swipe-stamp.no').style.opacity = 0;
        }
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    }

    renderCard();
    container.querySelector('#sw-no').addEventListener('click', () => decide(false));
    container.querySelector('#sw-yes').addEventListener('click', () => decide(true));
    return () => finish();
  }

  // ---------- 6. OJO DE ESCALA (Live Architectural Section Proportion Ruler) ----------
  function renderScaleSvg(scene, val, revealTarget, results) {
    const v = Math.max(5, Math.min(95, Number(val) || 50));
    let drawing = '';
    if (scene === 'chapel') {
      // Wall height = 130px (y: 25..155), human figure grows from ground y=155 upward to v% of wall height!
      const h = (v / 100) * 130;
      drawing = `
        <line x1="20" y1="155" x2="280" y2="155" stroke="#000" stroke-width="1.2"/>
        <rect x="65" y="25" width="16" height="130" fill="#f0f0f0" stroke="#000" stroke-width="1.4"/>
        <rect x="215" y="25" width="16" height="130" fill="#f0f0f0" stroke="#000" stroke-width="1.4"/>
        <line x1="81" y1="72" x2="215" y2="72" stroke="#000" stroke-width="1"/>
        <text x="50" y="94" text-anchor="end" font-size="10" fill="#666" font-family="EB Garamond, Georgia, serif">7.0 m</text>
        <!-- Dynamic human figure -->
        <g transform="translate(150, 155)">
          <rect x="${(-h * 0.14).toFixed(1)}" y="${(-h * 0.72).toFixed(1)}" width="${(h * 0.28).toFixed(1)}" height="${(h * 0.72).toFixed(1)}" fill="#000"/>
          <circle cx="0" cy="${(-h * 0.86).toFixed(1)}" r="${(h * 0.13).toFixed(1)}" fill="#000"/>
        </g>
        ${revealTarget !== null ? `<line x1="110" y1="${(155 - (revealTarget / 100) * 130).toFixed(1)}" x2="195" y2="${(155 - (revealTarget / 100) * 130).toFixed(1)}" stroke="#00a600" stroke-width="1.6" stroke-dasharray="4 3"/>` : ''}
      `;
    } else if (scene === 'aperture') {
      const ax = 30 + (v / 100) * 240;
      drawing = `
        <rect x="30" y="45" width="240" height="95" fill="#f4f4f4" stroke="#000" stroke-width="1.4"/>
        <rect x="${(ax - 14).toFixed(1)}" y="55" width="28" height="75" fill="#FFFFFF" stroke="#000" stroke-width="1.5"/>
        <line x1="${ax.toFixed(1)}" y1="30" x2="${ax.toFixed(1)}" y2="152" stroke="#f22100" stroke-width="1" stroke-dasharray="3 3"/>
        ${revealTarget !== null ? `<line x1="${(30 + (revealTarget / 100) * 240).toFixed(1)}" y1="24" x2="${(30 + (revealTarget / 100) * 240).toFixed(1)}" y2="158" stroke="#00a600" stroke-width="2"/>` : ''}
      `;
    } else if (scene === 'terrace') {
      const ySlab = 155 - (v / 100) * 120;
      drawing = `
        <rect x="35" y="35" width="230" height="120" fill="none" stroke="#000" stroke-width="1.4"/>
        <line x1="35" y1="${ySlab.toFixed(1)}" x2="265" y2="${ySlab.toFixed(1)}" stroke="#000" stroke-width="3"/>
        <text x="27" y="98" text-anchor="end" font-size="10" fill="#666" font-family="EB Garamond, Georgia, serif">12 m</text>
        ${revealTarget !== null ? `<line x1="25" y1="${(155 - (revealTarget / 100) * 120).toFixed(1)}" x2="275" y2="${(155 - (revealTarget / 100) * 120).toFixed(1)}" stroke="#00a600" stroke-width="1.8" stroke-dasharray="4 3"/>` : ''}
      `;
    } else {
      // Courtyard plan
      const cw = (v / 100) * 180;
      drawing = `
        <rect x="60" y="25" width="180" height="130" fill="#ededed" stroke="#000" stroke-width="1.4"/>
        <rect x="${(150 - cw / 2).toFixed(1)}" y="${(90 - cw * 0.35).toFixed(1)}" width="${cw.toFixed(1)}" height="${(cw * 0.7).toFixed(1)}" fill="#FFFFFF" stroke="#000" stroke-width="1.4"/>
        ${revealTarget !== null ? `<rect x="${(150 - ((revealTarget / 100) * 180) / 2).toFixed(1)}" y="${(90 - ((revealTarget / 100) * 180) * 0.35).toFixed(1)}" width="${((revealTarget / 100) * 180).toFixed(1)}" height="${(((revealTarget / 100) * 180) * 0.7).toFixed(1)}" fill="none" stroke="#00a600" stroke-width="1.8" stroke-dasharray="4 3"/>` : ''}
      `;
    }

    // Ruler bar at bottom (0..100%) showing everyone's guesses on reveal!
    let ruler = '';
    if (revealTarget !== null) {
      const tx = 30 + (revealTarget / 100) * 240;
      const ticks = (results || []).map((r) => {
        const rx = 30 + (r.val / 100) * 240;
        return `<circle cx="${rx.toFixed(1)}" cy="174" r="3.5" fill="${r.color || '#000'}" stroke="#fff" stroke-width="0.8"/>`;
      }).join('');
      ruler = `<line x1="30" y1="174" x2="270" y2="174" stroke="#ccc" stroke-width="1.5"/>
        <line x1="${tx.toFixed(1)}" y1="166" x2="${tx.toFixed(1)}" y2="182" stroke="#00a600" stroke-width="2.2"/>
        ${ticks}`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${revealTarget !== null ? 188 : 168}" class="scale-svg">${drawing}${ruler}</svg>`;
  }

  function mountScaleGame(container, { scene, lang, onSubmit }) {
    const isEn = lang === 'en';
    let val = 50, sent = false;
    container.innerHTML = `
      <div class="scale-wrap">
        <div id="sc-stage" style="width:100%;max-width:340px">${renderScaleSvg(scene, val, null, null)}</div>
        <div style="width:100%;max-width:340px">
          <div class="row between"><span class="kicker">${isEn ? 'Architectural eye (no ruler)' : 'Ojo de arquitecto (sin cotas)'}</span><span class="muted italic" id="sc-hint">${isEn ? 'Slide to adjust' : 'Desliza para ajustar'}</span></div>
          <input type="range" id="sc-range" min="8" max="92" value="50" class="scale-slider"/>
        </div>
        <button type="button" class="primary" id="sc-submit" style="width:100%;max-width:340px">${isEn ? '+ Lock proportion' : '+ Confirmar medida'}</button>
      </div>
    `;
    const stage = container.querySelector('#sc-stage');
    const range = container.querySelector('#sc-range');
    range.addEventListener('input', () => {
      val = Number(range.value);
      stage.innerHTML = renderScaleSvg(scene, val, null, null);
    });
    container.querySelector('#sc-submit').addEventListener('click', () => {
      if (sent) return;
      sent = true;
      SFX.good();
      onSubmit({ val });
    });
    return () => { if (!sent) { sent = true; onSubmit({ val }); } };
  }

  root.TBEMinigames = {
    SFX,
    STICKERS,
    renderCollageSvg,
    mountCollageEditor,
    mountTapialGame,
    renderMapRevealSvg,
    mountMapGame,
    mountSketchPad,
    mountSketchViewer,
    pushLiveStroke,
    clearLiveSketch,
    mountSwipeGame,
    renderScaleSvg,
    mountScaleGame,
  };
}(window));
