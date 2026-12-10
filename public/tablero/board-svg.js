/**
 * TBE PARTY — Architectural Board SVG Generator (60x60 cm / 1200x1200 viewBox)
 * Faithful to tatianabilbao.com visual system:
 * Pure white (#ffffff), Fournier/EB Garamond serif (italic project titles),
 * sharp 90-degree frames, hairline rules, "+" navigation grammar, and exact 8 category colors.
 * Default language: 'es' (printed board in Spanish). Digital view supports lang: 'es' | 'en'.
 */
(function (root, factory) {
  const api = factory(root.TBEQR);
  root.TBEBoardSVG = api;
}(typeof globalThis !== 'undefined' ? globalThis : window, function (TBEQR) {

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function tileGlyphSvg(type, stroke) {
    switch (type) {
      case 'start':
        return `<rect x="-7" y="-7" width="14" height="14" fill="${stroke}"/>`;
      case 'star_spot':
        return `<polygon points="0,-11 2.9,-3.4 11,-3 4.6,2.1 6.6,10 0,5.5 -6.6,10 -4.6,2.1 -11,-3 -2.9,-3.4" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="miter"/>` +
               `<circle cx="0" cy="0" r="2.2" fill="${stroke}"/>`;
      case 'minigame':
        return `<circle cx="0" cy="0" r="9.5" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<circle cx="0" cy="0" r="3.5" fill="${stroke}"/>`;
      case 'collage':
        return `<rect x="-9" y="-8" width="11" height="11" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<rect x="-2" y="-2" width="11" height="11" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.5"/>`;
      case 'hazard':
        return `<line x1="-9" y1="0" x2="9" y2="0" stroke="${stroke}" stroke-width="2"/>`;
      case 'event':
        return `<path d="M0,-10 V10 M-10,0 H10 M-6,-6 L6,6 M6,-6 L-6,6" stroke="${stroke}" stroke-width="1.4"/>`;
      case 'junction':
        return `<path d="M0,9 V-1 M0,-1 L-8,-8 M0,-1 L8,-8" fill="none" stroke="${stroke}" stroke-width="1.6"/>` +
               `<polyline points="-8,-3 -8,-8 -3,-8" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<polyline points="3,-8 8,-8 8,-3" fill="none" stroke="${stroke}" stroke-width="1.5"/>`;
      case 'project':
      default:
        return `<line x1="0" y1="-8.5" x2="0" y2="8.5" stroke="${stroke}" stroke-width="1.6"/>` +
               `<line x1="-8.5" y1="0" x2="8.5" y2="0" stroke="${stroke}" stroke-width="1.6"/>`;
    }
  }

  function renderBoardSvg(board, opts) {
    const options = Object.assign({
      mode: 'art',            // 'art' | 'color' | 'laser'
      lang: 'es',             // 'es' (default for print) | 'en' (optional for digital)
      artHref: '/tablero/city-drawing-tbe.jpg',
      showModules: false,
      qrUrl: 'https://tatianabilbao.com',
      roomCode: '',
      activeStarTileId: null,
      teamPositions: null,
      interactive: false
    }, opts || {});

    const isEn = options.lang === 'en';
    const isLaser = options.mode === 'laser';
    const isArt = options.mode === 'art' && Boolean(options.artHref);
    const W = 1200;
    const H = 1200;
    const CX = 600;
    const CY = 562;
    const tileMap = new Map(board.tiles.map(t => [t.id, t]));
    const catMap = new Map((board.categories || []).map(c => [c.id, c]));

    const ink = '#000000';
    const muted = isLaser ? '#000000' : '#666666';
    const hairline = isLaser ? '#000000' : '#DEDEDE';
    const cutColor = '#E60000';

    const T = isEn
      ? {
          columns: 'CATEGORY   ·   YEAR   ·   PROJECT   ·   LOCATION',
          edition: 'Board Game · 27 Projects · Christmas Edition',
          shortcutNorth: '+ Shortcut: Culture',
          shortcutSouth: '+ Shortcut: South',
          digitalHeader: '+ DIGITAL COMPANION',
          scan: '+ Scan to Play',
          room: '+ Room: ',
          star: '★ GOLDEN MODEL',
          pawns: '6 Clay Pawns · tatianabilbao.com',
          moduleCut: '30 × 30 CM MODULE CUT',
          legend: [
            ['start', 'Start'], ['project', 'Project'], ['minigame', 'Minigame'], ['collage', 'Collage'],
            ['hazard', 'Revision'], ['event', 'Event'], ['junction', 'Branch'], ['star_spot', 'Golden Model']
          ]
        }
      : {
          columns: 'CATEGORÍA   ·   AÑO   ·   PROYECTO   ·   UBICACIÓN',
          edition: 'Juego de Mesa · 27 Proyectos · Edición Navidad',
          shortcutNorth: '+ Atajo: Cultura',
          shortcutSouth: '+ Atajo: Sur',
          digitalHeader: '+ JUEGO DIGITAL',
          scan: '+ Escanea para jugar',
          room: '+ Sala: ',
          star: '★ MAQUETA DE ORO',
          pawns: '6 Monitos de Barro · tatianabilbao.com',
          moduleCut: 'CORTE MÓDULOS 30 × 30 CM',
          legend: [
            ['start', 'Inicio'], ['project', 'Proyecto'], ['minigame', 'Microjuego'], ['collage', 'Collage'],
            ['hazard', 'Revisión'], ['event', 'Evento'], ['junction', 'Bifurcación'], ['star_spot', 'Maqueta de Oro']
          ]
        };

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="600mm" height="600mm" data-mode="${options.mode}" data-lang="${options.lang}">`);

    parts.push(`<defs>
      <style>
        .tbe-serif { font-family: 'EB Garamond', 'Cormorant Garamond', 'Fournier', 'Garamond', 'Georgia', serif; }
        .tbe-italic { font-family: 'EB Garamond', 'Cormorant Garamond', 'Fournier', 'Garamond', 'Georgia', serif; font-style: italic; }
        .tile-group { cursor: ${options.interactive ? 'pointer' : 'default'}; }
      </style>
      <marker id="arrowMain" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
        <path d="M0,2 L8,5 L0,8" fill="none" stroke="${ink}" stroke-width="1.4"/>
      </marker>
      <marker id="arrowShort" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
        <path d="M0,2 L8,5 L0,8" fill="none" stroke="${muted}" stroke-width="1.3"/>
      </marker>
    </defs>`);

    // 1. Pure White Canvas
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>`);

    // 2. Delicate Black-Ink Architectural Line Drawing (City Drawing)
    if (isArt) {
      parts.push(`<g id="city-drawing-bg" opacity="0.58">
        <defs><clipPath id="boardArtClip"><rect x="30" y="96" width="1140" height="986"/></clipPath></defs>
        <image href="${esc(options.artHref)}" x="55" y="55" width="1090" height="1090" preserveAspectRatio="xMidYMid slice" clip-path="url(#boardArtClip)" style="mix-blend-mode:multiply"/>
      </g>`);
    }

    if (isLaser) {
      parts.push(`<rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="${cutColor}" stroke-width="1"/>`);
    } else {
      parts.push(`<rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#EAEAEA" stroke-width="1"/>`);
    }

    // 3. Top Editorial Header
    parts.push(`<g id="tbe-wordmark">
      <text x="48" y="64" class="tbe-serif" font-size="25" font-weight="400" fill="${ink}">Tatiana</text>
      <text x="48" y="90" class="tbe-serif" font-size="25" font-weight="400" fill="${ink}">Bilbao</text>
      <text x="48" y="116" class="tbe-serif" font-size="25" font-weight="400" letter-spacing="0.8" fill="${ink}">ESTUDIO</text>

      <text x="1152" y="62" text-anchor="end" class="tbe-serif" font-size="12.5" letter-spacing="1.5" fill="${ink}">${esc(T.columns)}</text>
      <text x="1152" y="82" text-anchor="end" class="tbe-italic" font-size="14" fill="${muted}">${esc(T.edition)}</text>
      <text x="1152" y="100" text-anchor="end" class="tbe-serif" font-size="11" letter-spacing="1.2" fill="${muted}">60 × 60 CM</text>
    </g>`);

    parts.push(`<g id="editorial-axes" stroke="${hairline}" stroke-width="0.7" fill="none">
      <line x1="48" y1="${CY}" x2="1152" y2="${CY}" stroke-dasharray="2 8"/>
      <line x1="${CX}" y1="108" x2="${CX}" y2="1068" stroke-dasharray="2 8"/>
    </g>`);

    // 4. Hairline Paths
    parts.push(`<g id="board-paths">`);
    for (const tile of board.tiles) {
      for (const nextId of tile.next) {
        const target = tileMap.get(nextId);
        if (!target) continue;
        const isShortcut = Boolean(tile.shortcut || target.shortcut);
        const dx = target.x - tile.x;
        const dy = target.y - tile.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;

        const rStart = 35;
        const rEnd = 40;
        const x1 = tile.x + ux * rStart;
        const y1 = tile.y + uy * rStart;
        const x2 = target.x - ux * rEnd;
        const y2 = target.y - uy * rEnd;

        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const curveScale = isShortcut ? 12 : 6;
        const cx = mx - uy * curveScale;
        const cy = my + ux * curveScale;

        const strokeCol = isLaser ? ink : (isShortcut ? '#838383' : '#1A1A1A');
        const dash = isShortcut ? 'stroke-dasharray="4 4"' : '';
        const sw = isShortcut ? '1.15' : '1.45';

        parts.push(`<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="${sw}" ${dash} marker-end="url(#${isShortcut ? 'arrowShort' : 'arrowMain'})"/>`);
      }
    }
    parts.push(`<text x="368" y="330" class="tbe-italic" font-size="12" fill="${muted}">${esc(T.shortcutNorth)}</text>`);
    parts.push(`<text x="790" y="655" class="tbe-italic" font-size="12" fill="${muted}" transform="rotate(-68 790 655)">${esc(T.shortcutSouth)}</text>`);
    parts.push(`</g>`);

    // 5. Center QR Courtyard
    const qrBox = 164;
    const qrX = CX - qrBox / 2;
    const qrY = CY - qrBox / 2 - 4;
    const qrSvg = TBEQR ? TBEQR.toSvgPaths(options.qrUrl || 'https://tatianabilbao.com', qrX, qrY, qrBox, ink) : '';

    parts.push(`<g id="center-plaza">
      <rect x="${CX - 122}" y="${CY - 134}" width="244" height="268" fill="#FFFFFF" stroke="${ink}" stroke-width="1"/>
      <text x="${CX}" y="${CY - 106}" text-anchor="middle" class="tbe-serif" font-size="12" letter-spacing="2" fill="${ink}">${esc(T.digitalHeader)}</text>
      ${qrSvg}
      <text x="${CX}" y="${CY + 104}" text-anchor="middle" class="tbe-italic" font-size="15" fill="${ink}">${options.roomCode ? esc(T.room + options.roomCode) : esc(T.scan)}</text>
      <text x="${CX}" y="${CY + 122}" text-anchor="middle" class="tbe-serif" font-size="11" letter-spacing="0.8" fill="${muted}">tatianabilbao.com</text>
    </g>`);

    // 6. All 27 Project Spaces
    parts.push(`<g id="tiles">`);
    for (const tile of board.tiles) {
      const cat = catMap.get(tile.category) || { name: 'Proyecto', nameEn: 'Project', color: '#000000' };
      const strokeCol = isLaser ? '#000000' : cat.color;
      const textAccent = isLaser ? '#000000' : (cat.inkColor || cat.color);
      const isActiveStar = options.activeStarTileId === tile.id;
      const r = tile.type === 'start' || tile.type === 'star_spot' ? 32 : 29;

      parts.push(`<g class="tile-group" data-tile-id="${tile.id}" transform="translate(${tile.x}, ${tile.y})">`);

      if (isActiveStar && !isLaser) {
        parts.push(`<rect x="${-r - 9}" y="${-r - 9}" width="${(r + 9) * 2}" height="${(r + 9) * 2}" fill="none" stroke="#ffce2f" stroke-width="2.5" stroke-dasharray="4 3"/>`);
      }

      parts.push(`<circle cx="0" cy="0" r="${r}" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="${tile.type === 'star_spot' || tile.type === 'start' ? '2.6' : '1.8'}"/>`);
      if (tile.type === 'star_spot') {
        parts.push(`<circle cx="0" cy="0" r="${r - 4.5}" fill="none" stroke="${strokeCol}" stroke-width="0.8"/>`);
      }

      parts.push(`<g>${tileGlyphSvg(tile.type, strokeCol)}</g>`);

      const numStr = String(tile.id).padStart(2, '0');
      parts.push(`<rect x="${r - 12}" y="${-r - 4}" width="20" height="15" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="1"/>`);
      parts.push(`<text x="${r - 2}" y="${-r + 7.5}" text-anchor="middle" class="tbe-serif" font-size="11" font-weight="600" fill="${textAccent}">${numStr}</text>`);

      let lx = 0, ly = r + 18, anchor = 'middle';
      if (tile.labelPos === 'top') { lx = 0; ly = -r - 22; anchor = 'middle'; }
      else if (tile.labelPos === 'left') { lx = -r - 11; ly = -1; anchor = 'end'; }
      else if (tile.labelPos === 'right') { lx = r + 11; ly = -1; anchor = 'start'; }

      if (tile.x < 145 && tile.labelPos === 'left') { lx = 0; ly = r + 17; anchor = 'middle'; }
      if (tile.x > 1055 && tile.labelPos === 'right') { lx = 0; ly = r + 17; anchor = 'middle'; }

      const titleText = (isEn && tile.nameEn) ? tile.nameEn : tile.name;
      const subText = (isEn && tile.yearEn) ? tile.yearEn : (tile.year || '');

      const approxW = Math.max(72, titleText.length * 7.2 + 16);
      const rx = anchor === 'middle' ? lx - approxW / 2 : (anchor === 'end' ? lx - approxW + 4 : lx - 4);
      if (!isLaser) {
        parts.push(`<rect x="${rx.toFixed(1)}" y="${(ly - 13).toFixed(1)}" width="${approxW.toFixed(1)}" height="${subText ? 28 : 17}" fill="#FFFFFF" fill-opacity="0.9"/>`);
      }

      parts.push(`<text x="${lx}" y="${ly}" text-anchor="${anchor}" class="tbe-italic" font-size="14.5" fill="${ink}"><tspan class="tbe-serif" font-style="normal" fill="${textAccent}">+ </tspan>${esc(titleText)}</text>`);
      if (subText) {
        parts.push(`<text x="${lx}" y="${ly + 12}" text-anchor="${anchor}" class="tbe-serif" font-size="10.2" fill="${muted}">${esc(subText)}</text>`);
      }

      if (isActiveStar) {
        const starY = tile.labelPos === 'top' ? r + 24 : -r - 14;
        parts.push(`<rect x="-58" y="${starY - 10}" width="116" height="14" fill="#FFFFFF" fill-opacity="0.92"/>`);
        parts.push(`<text x="0" y="${starY}" text-anchor="middle" class="tbe-serif" font-size="11" font-weight="700" fill="#b38800">${esc(T.star)}</text>`);
      }

      parts.push(`</g>`);
    }
    parts.push(`</g>`);

    // 7. Live Team Pawns Overlay
    if (Array.isArray(options.teamPositions) && options.teamPositions.length > 0) {
      parts.push(`<g id="live-pawns">`);
      const byTile = new Map();
      for (const tp of options.teamPositions) {
        if (!byTile.has(tp.tileId)) byTile.set(tp.tileId, []);
        byTile.get(tp.tileId).push(tp);
      }
      for (const [tileId, list] of byTile.entries()) {
        const tile = tileMap.get(tileId);
        if (!tile) continue;
        list.forEach((tp, idx) => {
          const angle = (idx / Math.max(list.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const dist = list.length === 1 ? 0 : 16;
          const px = tile.x + Math.cos(angle) * dist;
          const py = tile.y + Math.sin(angle) * dist;
          parts.push(`<g transform="translate(${px.toFixed(1)}, ${py.toFixed(1)})">
            <circle cx="0" cy="0" r="11" fill="${tp.color}" stroke="#FFFFFF" stroke-width="2.2"/>
            <circle cx="0" cy="0" r="11" fill="none" stroke="#000000" stroke-width="0.6"/>
          </g>`);
        });
      }
      parts.push(`</g>`);
    }

    // 8. Bottom Bar (8 Exact Categories + Spanish/English Vector Legend)
    parts.push(`<g id="tbe-bottom-bar">
      <rect x="24" y="1092" width="1152" height="84" fill="#FFFFFF"/>
      <line x1="24" y1="1092" x2="1176" y2="1092" stroke="${isLaser ? '#000000' : '#D8D8D8'}" stroke-width="1"/>`);

    const cats = board.categories || [];
    const catSpacing = 1090 / Math.max(cats.length, 1);
    cats.forEach((c, i) => {
      const cx = 48 + i * catSpacing;
      const col = isLaser ? '#000000' : (c.inkColor || c.color);
      const label = (isEn && c.nameEn) ? c.nameEn : c.name;
      parts.push(`<text x="${cx.toFixed(1)}" y="1123" class="tbe-serif" font-size="13.2" fill="${col}">+ <tspan class="tbe-italic">${esc(label)}</tspan></text>`);
    });

    parts.push(`<line x1="48" y1="1138" x2="1152" y2="1138" stroke="${isLaser ? '#000000' : '#EFEFEF'}" stroke-width="0.9"/>`);
    T.legend.forEach(([type, lbl], idx) => {
      const lx = 56 + idx * 108;
      const ly = 1157;
      parts.push(`<g transform="translate(${lx}, ${ly - 3}) scale(0.55)">${tileGlyphSvg(type, ink)}</g>`);
      parts.push(`<text x="${lx + 11}" y="${ly}" class="tbe-serif" font-size="12" fill="${muted}">${esc(lbl)}</text>`);
    });
    parts.push(`<text x="1152" y="1157" text-anchor="end" class="tbe-italic" font-size="12" fill="${muted}">${esc(T.pawns)}</text>`);
    parts.push(`</g>`);

    // 9. Optional 4-Module Cut Guides
    if (options.showModules) {
      parts.push(`<g id="module-cut-guides" stroke="${cutColor}" stroke-width="1.2" stroke-dasharray="10 6" fill="none">
        <line x1="600" y1="20" x2="600" y2="1180"/>
        <line x1="20" y1="600" x2="1180" y2="600"/>
        <text x="608" y="42" class="tbe-serif" font-size="11" fill="${cutColor}" stroke="none">${esc(T.moduleCut)}</text>
      </g>`);
    }

    parts.push(`</svg>`);
    return parts.join('\n');
  }

  return { renderBoardSvg };
}));
