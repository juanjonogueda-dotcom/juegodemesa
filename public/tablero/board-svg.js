/**
 * Tatiana Bilbao ESTUDIO — Architectural Board SVG Generator (60x60 cm / 1200x1200 viewBox)
 * 100% authentic tatianabilbao.com visual system — ZERO AI-generated architecture:
 * - Pure white (#ffffff), Fournier / EB Garamond serif, sharp 90-degree frames (border-radius: 0)
 * - Every single one of the 27 spaces displays the REAL studio photograph / collage from tatianabilbao.com
 * - Subtle official "Ciudad Imaginaria" horizon drawing from tatianabilbao.com
 * - Exact 8 category colors & bottom navigation bar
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
        return `<rect x="-6" y="-6" width="12" height="12" fill="${stroke}"/>`;
      case 'star_spot':
        return `<polygon points="0,-9.5 2.5,-3 9.5,-2.6 4,1.8 5.8,8.8 0,4.8 -5.8,8.8 -4,1.8 -9.5,-2.6 -2.5,-3" fill="none" stroke="${stroke}" stroke-width="1.6"/>` +
               `<circle cx="0" cy="0" r="1.8" fill="${stroke}"/>`;
      case 'minigame':
        return `<circle cx="0" cy="0" r="8" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<circle cx="0" cy="0" r="3" fill="${stroke}"/>`;
      case 'collage':
        return `<rect x="-7.5" y="-6.5" width="9.5" height="9.5" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<rect x="-2" y="-1.5" width="9.5" height="9.5" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.5"/>`;
      case 'hazard':
        return `<line x1="-7.5" y1="0" x2="7.5" y2="0" stroke="${stroke}" stroke-width="2"/>`;
      case 'event':
        return `<path d="M0,-8.5 V8.5 M-8.5,0 H8.5 M-5,-5 L5,5 M5,-5 L-5,5" stroke="${stroke}" stroke-width="1.4"/>`;
      case 'junction':
        return `<path d="M0,7.5 V-1 M0,-1 L-6.5,-6.5 M0,-1 L6.5,-6.5" fill="none" stroke="${stroke}" stroke-width="1.5"/>` +
               `<polyline points="-6.5,-2 -6.5,-6.5 -2,-6.5" fill="none" stroke="${stroke}" stroke-width="1.4"/>` +
               `<polyline points="2,-6.5 6.5,-6.5 6.5,-2" fill="none" stroke="${stroke}" stroke-width="1.4"/>`;
      case 'project':
      default:
        return `<line x1="0" y1="-7.5" x2="0" y2="7.5" stroke="${stroke}" stroke-width="1.6"/>` +
               `<line x1="-7.5" y1="0" x2="7.5" y2="0" stroke="${stroke}" stroke-width="1.6"/>`;
    }
  }

  function renderBoardSvg(board, opts) {
    const options = Object.assign({
      mode: 'art',            // 'art' (real project photos + Ciudad Imaginaria) | 'color' (pure vector minimal) | 'laser'
      lang: 'es',             // 'es' (printed board) | 'en' (digital toggle)
      artHref: '/tablero/ciudad-imaginaria.webp',
      imageMap: null,         // optional map of { [tile.id]: 'data:image/jpeg;base64,...' } for self-contained SVG export
      showModules: false,
      qrUrl: 'https://tatianabilbao.com',
      roomCode: '',
      activeStarTileId: null,
      teamPositions: null,
      interactive: false
    }, opts || {});

    const isEn = options.lang === 'en';
    const isLaser = options.mode === 'laser';
    const isArt = options.mode === 'art';
    const W = 1200;
    const H = 1200;
    const CX = 600;
    const CY = 562;
    const tileMap = new Map(board.tiles.map(t => [t.id, t]));
    const catMap = new Map((board.categories || []).map(c => [c.id, c]));

    const ink = '#000000';
    const muted = isLaser ? '#000000' : '#666666';
    const hairline = isLaser ? '#000000' : '#E5E5E5';
    const cutColor = '#E60000';

    const T = isEn
      ? {
          columns: 'CATEGORY   ·   YEAR   ·   PROJECT   ·   LOCATION',
          edition: 'Board Game · 27 Official Projects · Christmas Edition',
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
          edition: 'Juego de Mesa · 27 Proyectos Oficiales · Edición Navidad',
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

    // 1. Pure White Canvas (#FFFFFF)
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>`);

    // 2. Subtle Official "Ciudad Imaginaria" from tatianabilbao.com along the horizon
    if (isArt && options.artHref) {
      parts.push(`<g id="ciudad-imaginaria-bg" opacity="0.22">
        <defs><clipPath id="cityClip"><rect x="28" y="420" width="1144" height="665"/></clipPath></defs>
        <image href="${esc(options.artHref)}" x="28" y="410" width="1144" height="680" preserveAspectRatio="xMidYMax slice" clip-path="url(#cityClip)" style="mix-blend-mode:multiply"/>
      </g>`);
    }

    if (isLaser) {
      parts.push(`<rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="${cutColor}" stroke-width="1"/>`);
    } else {
      parts.push(`<rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#EAEAEA" stroke-width="1"/>`);
    }

    // 3. Top Editorial Header — Exact tatianabilbao.com 3-line stacked wordmark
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

    // 4. Crisp Hairline Connecting Paths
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

        const rStart = isArt ? 46 : 36;
        const rEnd = isArt ? 50 : 42;
        const x1 = tile.x + ux * rStart;
        const y1 = tile.y + uy * rStart;
        const x2 = target.x - ux * rEnd;
        const y2 = target.y - uy * rEnd;

        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const curveScale = isShortcut ? 11 : 5;
        const cx = mx - uy * curveScale;
        const cy = my + ux * curveScale;

        const strokeCol = isLaser ? ink : (isShortcut ? '#838383' : '#1A1A1A');
        const dash = isShortcut ? 'stroke-dasharray="4 4"' : '';
        const sw = isShortcut ? '1.1' : '1.4';

        parts.push(`<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="${sw}" ${dash} marker-end="url(#${isShortcut ? 'arrowShort' : 'arrowMain'})"/>`);
      }
    }
    parts.push(`<text x="372" y="330" class="tbe-italic" font-size="11.5" fill="${muted}">${esc(T.shortcutNorth)}</text>`);
    parts.push(`<text x="795" y="655" class="tbe-italic" font-size="11.5" fill="${muted}" transform="rotate(-68 795 655)">${esc(T.shortcutSouth)}</text>`);
    parts.push(`</g>`);

    // 5. Center QR Courtyard (Sharp 90-degree architectural frame)
    const qrBox = 158;
    const qrX = CX - qrBox / 2;
    const qrY = CY - qrBox / 2 - 4;
    const qrSvg = TBEQR ? TBEQR.toSvgPaths(options.qrUrl || 'https://tatianabilbao.com', qrX, qrY, qrBox, ink) : '';

    parts.push(`<g id="center-plaza">
      <rect x="${CX - 116}" y="${CY - 128}" width="232" height="256" fill="#FFFFFF" stroke="${ink}" stroke-width="1"/>
      <text x="${CX}" y="${CY - 101}" text-anchor="middle" class="tbe-serif" font-size="11.5" letter-spacing="2" fill="${ink}">${esc(T.digitalHeader)}</text>
      ${qrSvg}
      <text x="${CX}" y="${CY + 100}" text-anchor="middle" class="tbe-italic" font-size="14.5" fill="${ink}">${options.roomCode ? esc(T.room + options.roomCode) : esc(T.scan)}</text>
      <text x="${CX}" y="${CY + 117}" text-anchor="middle" class="tbe-serif" font-size="10.5" letter-spacing="0.8" fill="${muted}">tatianabilbao.com</text>
    </g>`);

    // 6. All 27 Official Project Tiles (Sharp 90-degree Real Studio Photos/Collages in 'art' mode!)
    parts.push(`<g id="tiles">`);
    for (const tile of board.tiles) {
      const cat = catMap.get(tile.category) || { name: 'Proyecto', nameEn: 'Project', color: '#000000' };
      const strokeCol = isLaser ? '#000000' : cat.color;
      const textAccent = isLaser ? '#000000' : (cat.inkColor || cat.color);
      const isActiveStar = options.activeStarTileId === tile.id;
      const imgHref = (options.imageMap && options.imageMap[tile.id]) || tile.image || null;
      const usePhoto = isArt && Boolean(imgHref);

      const half = usePhoto
        ? (tile.type === 'start' || tile.type === 'star_spot' ? 42 : (tile.shortcut ? 37 : 40))
        : (tile.type === 'start' || tile.type === 'star_spot' ? 37 : 34);
      const box = half * 2;
      const numStr = String(tile.id).padStart(2, '0');

      parts.push(`<g class="tile-group" data-tile-id="${tile.id}" transform="translate(${tile.x}, ${tile.y})">`);

      if (isActiveStar && !isLaser) {
        parts.push(`<rect x="${-half - 7}" y="${-half - 7}" width="${box + 14}" height="${box + 14}" fill="none" stroke="#ffce2f" stroke-width="2.6" stroke-dasharray="4 3"/>`);
      }

      if (usePhoto) {
        // Sharp 90-degree tatianabilbao.com gallery plate with the REAL official project photograph/collage!
        parts.push(`<rect x="${-half}" y="${-half}" width="${box}" height="${box}" fill="#FFFFFF"/>`);
        parts.push(`<image href="${esc(imgHref)}" x="${-half + 1.5}" y="${-half + 1.5}" width="${box - 3}" height="${box - 3}" preserveAspectRatio="xMidYMid slice"/>`);
        // Crisp border in the exact tatianabilbao.com category color
        parts.push(`<rect x="${-half}" y="${-half}" width="${box}" height="${box}" fill="none" stroke="${strokeCol}" stroke-width="${tile.type === 'star_spot' || tile.type === 'start' ? '2.8' : '2.1'}"/>`);

        // Top-left crisp white index stamp (01..27)
        parts.push(`<rect x="${-half}" y="${-half}" width="22" height="17" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="1"/>`);
        parts.push(`<text x="${-half + 11}" y="${-half + 12}" text-anchor="middle" class="tbe-serif" font-size="10.8" font-weight="600" fill="${textAccent}">${numStr}</text>`);

        // Top-right crisp white tile-type glyph stamp
        parts.push(`<rect x="${half - 20}" y="${-half}" width="20" height="17" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="1"/>`);
        parts.push(`<g transform="translate(${half - 10}, ${-half + 8.5}) scale(0.62)">${tileGlyphSvg(tile.type, textAccent)}</g>`);
      } else {
        // Pure vector / laser-cut mode: sharp editorial square plate
        parts.push(`<rect x="${-half}" y="${-half}" width="${box}" height="${box}" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="${tile.type === 'star_spot' || tile.type === 'start' ? '2.4' : '1.6'}"/>`);
        if (tile.type === 'star_spot') {
          parts.push(`<rect x="${-half + 4}" y="${-half + 4}" width="${box - 8}" height="${box - 8}" fill="none" stroke="${strokeCol}" stroke-width="0.8"/>`);
        }
        parts.push(`<g>${tileGlyphSvg(tile.type, strokeCol)}</g>`);
        parts.push(`<rect x="${-half}" y="${-half}" width="21" height="16" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="1"/>`);
        parts.push(`<text x="${-half + 10.5}" y="${-half + 11.5}" text-anchor="middle" class="tbe-serif" font-size="10.5" font-weight="600" fill="${textAccent}">${numStr}</text>`);
      }

      // Label placement — exact tatianabilbao.com italic project name + year
      let lx = 0, ly = half + 16, anchor = 'middle';
      if (tile.labelPos === 'top') { lx = 0; ly = -half - 19; anchor = 'middle'; }
      else if (tile.labelPos === 'left') { lx = -half - 9; ly = -1; anchor = 'end'; }
      else if (tile.labelPos === 'right') { lx = half + 9; ly = -1; anchor = 'start'; }

      if (tile.x < 145 && tile.labelPos === 'left') { lx = 0; ly = half + 16; anchor = 'middle'; }
      if (tile.x > 1055 && tile.labelPos === 'right') { lx = 0; ly = half + 16; anchor = 'middle'; }

      const titleText = (isEn && tile.nameEn) ? tile.nameEn : tile.name;
      const subText = (isEn && tile.yearEn) ? tile.yearEn : (tile.year || '');

      const approxW = Math.max(70, titleText.length * 7 + 14);
      const rx = anchor === 'middle' ? lx - approxW / 2 : (anchor === 'end' ? lx - approxW + 4 : lx - 4);
      if (!isLaser) {
        parts.push(`<rect x="${rx.toFixed(1)}" y="${(ly - 12).toFixed(1)}" width="${approxW.toFixed(1)}" height="${subText ? 26 : 16}" fill="#FFFFFF" fill-opacity="0.92"/>`);
      }

      parts.push(`<text x="${lx}" y="${ly}" text-anchor="${anchor}" class="tbe-italic" font-size="13.8" fill="${ink}"><tspan class="tbe-serif" font-style="normal" fill="${textAccent}">+ </tspan>${esc(titleText)}</text>`);
      if (subText) {
        parts.push(`<text x="${lx}" y="${ly + 11.5}" text-anchor="${anchor}" class="tbe-serif" font-size="9.8" fill="${muted}">${esc(subText)}</text>`);
      }

      if (isActiveStar) {
        const starY = tile.labelPos === 'top' ? half + 21 : -half - 12;
        parts.push(`<rect x="-56" y="${starY - 10}" width="112" height="14" fill="#FFFFFF" fill-opacity="0.94"/>`);
        parts.push(`<text x="0" y="${starY}" text-anchor="middle" class="tbe-serif" font-size="10.5" font-weight="700" fill="#b38800">${esc(T.star)}</text>`);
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
          const dist = list.length === 1 ? 0 : 15;
          const px = tile.x + Math.cos(angle) * dist;
          const py = tile.y + Math.sin(angle) * dist;
          parts.push(`<g transform="translate(${px.toFixed(1)}, ${py.toFixed(1)})">
            <circle cx="0" cy="0" r="11" fill="${tp.color}" stroke="#FFFFFF" stroke-width="2.4"/>
            <circle cx="0" cy="0" r="11" fill="none" stroke="#000000" stroke-width="0.7"/>
          </g>`);
        });
      }
      parts.push(`</g>`);
    }

    // 8. Bottom Bar (8 Exact Categories + Vector Legend)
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
