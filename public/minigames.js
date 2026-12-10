'use strict';
/**
 * TBE Party — Interactive Minigames & Web Audio SFX
 * 1. Collage Expres (touch canvas editor + lightweight SVG renderer for live voting)
 * 2. Apila el Tapial (60fps HTML5 Canvas rammed-earth stacking reflex game)
 * 3. Subtle synthesized SFX (no external mp3 dependencies)
 */
(function (root) {
  // ---------- Web Audio SFX ----------
  let audioCtx = null;
  let muted = false;
  function tone(freq, dur, type = 'sine', gain = 0.08, delay = 0) {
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
    tap() { tone(440, 0.06, 'triangle', 0.06); },
    good() { tone(523, 0.12, 'triangle', 0.08, 0); tone(659, 0.14, 'triangle', 0.08, 0.09); tone(784, 0.22, 'triangle', 0.09, 0.18); },
    bad() { tone(240, 0.16, 'sawtooth', 0.05, 0); tone(180, 0.24, 'sawtooth', 0.05, 0.12); },
    drop(perfect) {
      if (perfect) { tone(587, 0.09, 'triangle', 0.08); tone(880, 0.16, 'triangle', 0.08, 0.06); }
      else { tone(260, 0.09, 'square', 0.04); }
    },
    dice() {
      [320, 410, 520, 460, 620].forEach((f, i) => tone(f, 0.05, 'triangle', 0.06, i * 0.055));
    },
    star() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.09, i * 0.09));
    }
  };

  // ---------- Collage Stickers (Crisp TBE architectural + Christmas SVG cutouts) ----------
  const STICKERS = [
    { k: 'tapial', label: 'Tapial', labelEn: 'Rammed Earth', svg: `<g><rect x="-36" y="-22" width="72" height="44" rx="2" fill="#C86D51" stroke="#1E1D1B" stroke-width="2"/><line x1="-36" y1="-10" x2="36" y2="-10" stroke="#9A452B" stroke-width="3"/><line x1="-36" y1="2" x2="36" y2="2" stroke="#E09474" stroke-width="4"/><line x1="-36" y1="12" x2="36" y2="12" stroke="#9A452B" stroke-width="2.5"/></g>` },
    { k: 'concreto', label: 'Concreto', labelEn: 'Concrete', svg: `<g><path d="M-34,24 V-22 H34 V24 H14 V2 A14,14 0 0 0 -14,2 V24 Z" fill="#C7C2B8" stroke="#1E1D1B" stroke-width="2"/><circle cx="-24" cy="-12" r="2" fill="#6F675D"/><circle cx="24" cy="-12" r="2" fill="#6F675D"/></g>` },
    { k: 'techo', label: 'Vivienda+', labelEn: 'Housing+', svg: `<g><polygon points="-32,22 -32,-4 0,-28 32,-4 32,22" fill="#E8DCC6" stroke="#1E1D1B" stroke-width="2"/><rect x="-10" y="2" width="20" height="20" fill="#4A6B82" stroke="#1E1D1B" stroke-width="1.6"/><line x1="-36" y1="-1" x2="0" y2="-31" stroke="#C85A3A" stroke-width="4"/></g>` },
    { k: 'palmera', label: 'Botánico', labelEn: 'Botanical', svg: `<g><path d="M-4,30 Q0,4 6,-16" fill="none" stroke="#6B4E37" stroke-width="5" stroke-linecap="round"/><path d="M6,-16 Q-22,-28 -30,-6 Q-12,-14 6,-16 Z" fill="#3E7C59" stroke="#1E1D1B" stroke-width="1.4"/><path d="M6,-16 Q32,-30 34,-4 Q16,-14 6,-16 Z" fill="#2F7D57" stroke="#1E1D1B" stroke-width="1.4"/><path d="M6,-16 Q-6,-36 16,-34 Q10,-22 6,-16 Z" fill="#5E9E75" stroke="#1E1D1B" stroke-width="1.4"/></g>` },
    { k: 'mar', label: 'Mar Cortés', labelEn: 'Sea of Cortez', svg: `<g><path d="M-40,12 Q-26,-6 -12,6 T16,4 T40,10 V24 H-40 Z" fill="#2B6E8C" fill-opacity="0.82" stroke="#1E1D1B" stroke-width="1.8"/><path d="M-32,16 Q-18,6 -4,14 T24,14" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></g>` },
    { k: 'escala', label: 'Escala H.', labelEn: 'Scale Fig.', svg: `<g><circle cx="0" cy="-20" r="7" fill="#1E1D1B"/><path d="M-8,-10 H8 L10,12 H4 V30 H-4 V12 H-10 Z" fill="#1E1D1B"/></g>` },
    { k: 'perro', label: 'Perrito', labelEn: 'Dog', svg: `<g><rect x="-18" y="-4" width="30" height="14" rx="6" fill="#B5653B" stroke="#1E1D1B" stroke-width="1.8"/><circle cx="14" cy="-10" r="8" fill="#B5653B" stroke="#1E1D1B" stroke-width="1.8"/><path d="M18,-14 L22,-4" stroke="#1E1D1B" stroke-width="2.5" stroke-linecap="round"/><line x1="-12" y1="10" x2="-12" y2="22" stroke="#1E1D1B" stroke-width="3"/><line x1="8" y1="10" x2="8" y2="22" stroke="#1E1D1B" stroke-width="3"/><path d="M-18,0 L-26,-8" stroke="#1E1D1B" stroke-width="2.5" stroke-linecap="round"/></g>` },
    { k: 'pinata', label: 'Piñata', labelEn: 'Piñata', svg: `<g><polygon points="0,-28 7,-10 26,-12 12,2 22,20 4,11 -6,28 -10,9 -28,8 -13,-4 -22,-22 -4,-12" fill="#D6537A" stroke="#1E1D1B" stroke-width="1.8"/><circle cx="0" cy="0" r="9" fill="#F2C94C" stroke="#1E1D1B" stroke-width="1.5"/></g>` },
    { k: 'arbolnav', label: 'Pino Nav.', labelEn: 'Xmas Tree', svg: `<g><polygon points="0,-30 22,6 -22,6" fill="#2F7D57" stroke="#1E1D1B" stroke-width="1.8"/><polygon points="0,-16 26,18 -26,18" fill="#246344" stroke="#1E1D1B" stroke-width="1.8"/><rect x="-5" y="18" width="10" height="10" fill="#7D4E34"/><circle cx="0" cy="-30" r="5" fill="#F2C94C" stroke="#1E1D1B" stroke-width="1.2"/><circle cx="-7" cy="4" r="3" fill="#D6537A"/><circle cx="8" cy="11" r="3" fill="#F2C94C"/></g>` },
    { k: 'sol', label: 'Sol / Luna', labelEn: 'Sun / Moon', svg: `<g><circle cx="0" cy="0" r="20" fill="#E9B949" stroke="#1E1D1B" stroke-width="1.8"/><circle cx="6" cy="-5" r="5" fill="#FFF3C4" opacity="0.6"/></g>` },
    { k: 'nube', label: 'Nube', labelEn: 'Cloud', svg: `<g><path d="M-26,12 H26 A12,12 0 0 0 24,-10 A16,16 0 0 0 -8,-14 A13,13 0 0 0 -26,12 Z" fill="#FFFFFF" stroke="#1E1D1B" stroke-width="1.8"/></g>` },
    { k: 'cafe', label: 'Café TBE', labelEn: 'Studio Coffee', svg: `<g><rect x="-15" y="-12" width="26" height="28" rx="4" fill="#EFE8DA" stroke="#1E1D1B" stroke-width="2"/><path d="M11,-6 H18 A6,6 0 0 1 18,8 H11" fill="none" stroke="#1E1D1B" stroke-width="2.5"/><path d="M-6,-18 Q-2,-24 -6,-28 M4,-18 Q8,-24 4,-28" fill="none" stroke="#C85A3A" stroke-width="2" stroke-linecap="round"/></g>` }
  ];

  const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.k, s]));
  const PAPER_TINTS = ['#F4EFE5', '#E7F0EA', '#F6E5DC', '#E5EEF4', '#F5EEDB', '#27241F'];

  function renderCollageSvg(collage) {
    const bg = collage.bg || '#F4EFE5';
    const items = (collage.items || []).map((it) => {
      const st = STICKER_MAP[it.k] || STICKERS[0];
      const cx = (it.x * 3).toFixed(1);
      const cy = (it.y * 3).toFixed(1);
      const sc = Number(it.s || 1).toFixed(2);
      const rot = Math.round(it.r || 0);
      return `<g transform="translate(${cx},${cy}) rotate(${rot}) scale(${sc})">${st.svg}</g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="${bg}"/>
      <path d="M0,220 Q120,185 300,225" fill="none" stroke="#1E1D1B" stroke-opacity="0.12" stroke-width="1"/>
      <path d="M0,255 Q160,235 300,265" fill="none" stroke="#1E1D1B" stroke-opacity="0.1" stroke-width="1"/>
      ${items}
    </svg>`;
  }

  // Interactive Touch Collage Editor mounted into a container
  function mountCollageEditor(container, { onSubmit, initialPalette, lang }) {
    const isEn = lang === 'en';
    const defaultBg = initialPalette === 'mar' ? '#E5EEF4'
      : initialPalette === 'botanico' ? '#E7F0EA'
      : initialPalette === 'tapial' ? '#F6E5DC' : '#F4EFE5';

    const state = {
      bg: defaultBg,
      items: [
        { id: 1, k: 'tapial', x: 50, y: 65, s: 1.2, r: 0 },
        { id: 2, k: 'escala', x: 28, y: 74, s: 0.85, r: 0 },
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
          <button type="button" class="tool-btn" data-cedit="del" aria-label="Eliminar">×</button>
        </div>
      </div>
      <div class="sticker-tray">
        ${STICKERS.map((s) => `
          <button type="button" class="sticker-btn" data-cadd="${s.k}">
            <svg viewBox="-42 -36 84 72" width="34" height="28">${s.svg}</svg>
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
        return `<div class="collage-item ${sel}" data-cid="${it.id}" style="left:${it.x}%;top:${it.y}%;transform:translate(-50%,-50%) rotate(${it.r}deg) scale(${it.s});">
          <svg viewBox="-42 -36 84 72" width="84" height="72" style="pointer-events:none;display:block">${st.svg}</svg>
        </div>`;
      }).join('');
    }
    draw();

    // Dragging via Pointer Events (works smoothly on mobile touch & desktop mouse)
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
      if (el) {
        el.style.left = it.x + '%';
        el.style.top = it.y + '%';
      }
    });
    stage.addEventListener('pointerup', () => { dragging = null; });
    stage.addEventListener('pointercancel', () => { dragging = null; });

    container.addEventListener('click', (e) => {
      if (state.submitted) return;
      const addBtn = e.target.closest('[data-cadd]');
      if (addBtn) {
        if (state.items.length >= 22) return;
        SFX.tap();
        const item = {
          id: state.nextId++,
          k: addBtn.dataset.cadd,
          x: 35 + Math.random() * 30,
          y: 35 + Math.random() * 30,
          s: 1,
          r: 0,
        };
        state.items.push(item);
        state.selectedId = item.id;
        return draw();
      }
      const bgBtn = e.target.closest('[data-cbg]');
      if (bgBtn) {
        SFX.tap();
        state.bg = bgBtn.dataset.cbg;
        return draw();
      }
      const edBtn = e.target.closest('[data-cedit]');
      if (edBtn) {
        const it = state.items.find((x) => x.id === state.selectedId);
        if (!it) return;
        const act = edBtn.dataset.cedit;
        if (act === 'bigger') it.s = Math.min(2.4, +(it.s + 0.2).toFixed(2));
        else if (act === 'smaller') it.s = Math.max(0.45, +(it.s - 0.2).toFixed(2));
        else if (act === 'rot') it.r = ((it.r + 22) % 360);
        else if (act === 'del') {
          state.items = state.items.filter((x) => x.id !== it.id);
          state.selectedId = state.items[state.items.length - 1]?.id || null;
        }
        SFX.tap();
        return draw();
      }
    });

    container.querySelector('#c-submit').addEventListener('click', () => {
      if (state.submitted) return;
      state.submitted = true;
      SFX.good();
      onSubmit({ bg: state.bg, items: state.items.map(({ k, x, y, s, r }) => ({ k, x: Math.round(x), y: Math.round(y), s, r })) });
    });

    // Return getter so auto-submit can fire right before deadline
    return () => ({ bg: state.bg, items: state.items.map(({ k, x, y, s, r }) => ({ k, x: Math.round(x), y: Math.round(y), s, r })) });
  }

  // ---------- Apila el Tapial (60fps Canvas Stacking Minigame) ----------
  function mountTapialGame(container, { theme, lang, onProgress, onFinish }) {
    const isEn = lang === 'en';
    const palettes = {
      ajijic: ['#C86D51', '#B85A3F', '#D98B6C', '#A64D35', '#DF9E82'],
      housing: ['#4A6B82', '#C9963B', '#C86D51', '#3E7C59', '#8A7B6A'],
      estoa: ['#8E877D', '#A7A095', '#736C62', '#B5AEA2', '#6B655D'],
    };
    const colors = palettes[theme] || palettes.ajijic;

    container.innerHTML = `
      <div class="tapial-wrap">
        <div class="tapial-hud">
          <span class="kicker">${isEn ? 'Layers' : 'Pisos'} <b id="tap-layers" style="color:#000;font-size:1rem">0</b></span>
          <span class="kicker">${isEn ? 'Points' : 'Puntos'} <b id="tap-pts" style="color:#000;font-size:1rem">0</b></span>
        </div>
        <canvas class="tapial-canvas" id="tap-canvas" width="300" height="400"></canvas>
        <p class="muted center italic" id="tap-msg" style="min-height:1.4em">${isEn ? 'Tap the canvas or button to drop each layer.' : 'Toca el lienzo o el botón para soltar cada capa.'}</p>
        <button type="button" class="primary" id="tap-drop" style="width:100%;max-width:320px">${isEn ? '+ Drop Layer' : '+ Soltar capa'}</button>
      </div>
    `;

    const canvas = container.querySelector('#tap-canvas');
    const ctx = canvas.getContext('2d');
    const layersEl = container.querySelector('#tap-layers');
    const ptsEl = container.querySelector('#tap-pts');
    const msgEl = container.querySelector('#tap-msg');
    const dropBtn = container.querySelector('#tap-drop');

    const W = 300, H = 400, BH = 26;
    const stack = [{ x: 85, w: 130, color: '#6F675D' }];
    let cur = { x: 20, w: 130, dir: 1, speed: 2.8 };
    let pts = 0;
    let combo = 0;
    let ended = false;
    let flash = 0;
    let rafId = 0;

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

      if (overlap <= 4) {
        SFX.bad();
        return finishGame(isEn
          ? `Wall collapsed! You reached ${stack.length - 1} layers (${pts} pts).`
          : `¡Se derrumbó el muro! Lograste ${stack.length - 1} pisos (${pts} pts).`);
      }

      const perfect = Math.abs(cur.x - top.x) <= 5;
      const placedX = perfect ? top.x : left;
      const placedW = perfect ? top.w : overlap;

      stack.push({ x: placedX, w: placedW, color: colors[(stack.length - 1) % colors.length] });
      combo = perfect ? combo + 1 : 0;
      const gain = 25 + (perfect ? 20 + combo * 5 : Math.round((overlap / top.w) * 15));
      pts += gain;
      if (perfect) flash = 12;
      SFX.drop(perfect);

      layersEl.textContent = String(stack.length - 1);
      ptsEl.textContent = String(pts);
      msgEl.textContent = perfect
        ? (isEn ? `Perfect alignment · +${gain} pts` : `Alineación exacta · +${gain} pts`)
        : `+${gain} pts`;
      if (onProgress) onProgress({ pts, layers: stack.length - 1 });

      const nextSpeed = Math.min(6.4, 2.8 + (stack.length - 1) * 0.24);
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

      // Subtle architectural hairline grid
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 25) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 25) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      // Camera shifts up once tower exceeds 8 layers
      const camOffset = Math.max(0, (stack.length - 8) * BH);

      // Draw stacked rammed-earth layers
      stack.forEach((b, idx) => {
        const y = H - (idx + 1) * BH + camOffset - 16;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, y, b.w, BH - 2);
        // Horizontal tapial texture line
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(b.x, y + 6, b.w, 3);
        ctx.strokeStyle = '#1E1D1B';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(b.x, y, b.w, BH - 2);
      });

      // Update & draw moving block
      if (!ended) {
        cur.x += cur.dir * cur.speed;
        if (cur.x <= 6) { cur.x = 6; cur.dir = 1; }
        if (cur.x + cur.w >= W - 6) { cur.x = W - 6 - cur.w; cur.dir = -1; }
        const cy = H - (stack.length + 1) * BH + camOffset - 16;
        ctx.fillStyle = colors[(stack.length - 1) % colors.length];
        ctx.fillRect(cur.x, cy, cur.w, BH - 2);
        ctx.strokeStyle = '#1E1D1B';
        ctx.lineWidth = 2;
        ctx.strokeRect(cur.x, cy, cur.w, BH - 2);
      }

      if (flash > 0) {
        ctx.fillStyle = `rgba(242, 201, 76, ${flash / 36})`;
        ctx.fillRect(0, 0, W, H);
        flash--;
      }

      if (!ended) rafId = requestAnimationFrame(loop);
    }

    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
    dropBtn.addEventListener('click', drop);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (!ended) finishGame(`⏱️ Tiempo terminado: ${stack.length - 1} pisos (${pts} pts).`);
    };
  }

  root.TBEMinigames = { SFX, STICKERS, renderCollageSvg, mountCollageEditor, mountTapialGame };
}(window));
