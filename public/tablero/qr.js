/**
 * Minimal, standards-compliant QR Code generator (Byte mode, ECC Level M, Versions 1-8).
 * Works in both browser (window.TBEQR) and Node.js (module.exports).
 */
(function (root, factory) {
  const api = factory();
  root.TBEQR = api;
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  // GF(256) tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const msg = new Uint8Array(data.length + ecCount);
    msg.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const factor = msg[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) {
          msg[i + j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return Array.from(msg.slice(data.length));
  }

  // Version specs for ECC Level M (versions 1..8, supports up to 152 bytes)
  // [version, size, totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentCenters]
  const VERSIONS_M = [
    null,
    [1, 21, 16, 10, [[1, 16]], []],
    [2, 25, 28, 16, [[1, 28]], [6, 18]],
    [3, 29, 44, 26, [[1, 44]], [6, 22]],
    [4, 33, 64, 18, [[2, 32]], [6, 26]],
    [5, 37, 86, 24, [[2, 43]], [6, 30]],
    [6, 41, 108, 16, [[4, 27]], [6, 34]],
    [7, 45, 124, 18, [[4, 31]], [6, 22, 38]],
    [8, 49, 154, 22, [[2, 38], [2, 39]], [6, 24, 42]]
  ];

  // Version info bits for versions 7..8 (18-bit BCH)
  const VERSION_INFO = {
    7: 0x07c94,
    8: 0x085bc
  };

  // Format info for ECC Level M (00) + Masks 0..7
  const FORMAT_INFO_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b,
    0x45f9, 0x40ce, 0x4f97, 0x4aa0
  ];

  function toUtf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function makeMatrix(text) {
    const bytes = toUtf8Bytes(text || 'https://tatianabilbao.com');
    let spec = null;
    for (let v = 1; v <= 8; v++) {
      // Byte mode: 4 bits mode + 8 bits length + 8*N bits + 4 bits terminator
      const capacityBytes = VERSIONS_M[v][2] - 2;
      if (bytes.length <= capacityBytes) {
        spec = VERSIONS_M[v];
        break;
      }
    }
    if (!spec) throw new Error('Text too long for QR v8');

    const [version, size, totalData, ecPerBlock, blocksSpec, alignCenters] = spec;

    // Build bit stream
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    // Terminator
    const maxBits = totalData * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      dataCodewords.push(val);
    }
    let padIdx = 0;
    const padBytes = [0xec, 0x11];
    while (dataCodewords.length < totalData) {
      dataCodewords.push(padBytes[padIdx++ % 2]);
    }

    // Split into blocks & compute RS EC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, len] of blocksSpec) {
      for (let b = 0; b < count; b++) {
        const blk = dataCodewords.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        ecBlocks.push(rsEncode(blk, ecPerBlock));
      }
    }

    // Interleave
    const finalCodewords = [];
    const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) finalCodewords.push(blk[i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of ecBlocks) finalCodewords.push(blk[i]);
    }

    // Create matrix & reserved mask
    const mod = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mod[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const dark = (r >= 0 && r <= 6 && c >= 0 && c <= 6) &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFunc(r0 + r, c0 + c, dark);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (const r of alignCenters) {
      for (const c of alignCenters) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Dark module & reserve format info areas
    setFunc(size - 8, 8, true);
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][size - 1 - i] = 1;
      isFunc[size - 1 - i][8] = 1;
    }

    // Version info for >= 7
    if (version >= 7) {
      const vbits = VERSION_INFO[version];
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits in zigzag
    const allBits = [];
    for (const cw of finalCodewords) {
      for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            mod[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Evaluate all 8 masks & pick lowest penalty
    const maskFns = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    function applyFormat(grid, maskIdx) {
      const fmt = FORMAT_INFO_M[maskIdx];
      // Horizontal & vertical around top-left, top-right, bottom-left
      const coords1 = [
        [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
        [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
      ];
      for (let i = 0; i < 15; i++) {
        const bit = (fmt >> (14 - i)) & 1;
        grid[coords1[i][0]][coords1[i][1]] = bit;
      }
      for (let i = 0; i < 7; i++) {
        const bit = (fmt >> (14 - i)) & 1;
        grid[size - 1 - i][8] = bit;
      }
      for (let i = 0; i < 8; i++) {
        const bit = (fmt >> (7 - i)) & 1;
        grid[8][size - 8 + i] = bit;
      }
    }

    function penalty(grid) {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      return score;
    }

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mod.map(row => new Uint8Array(row));
      const fn = maskFns[m];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && fn(r, c)) g[r][c] ^= 1;
        }
      }
      applyFormat(g, m);
      const sc = penalty(g);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = g;
      }
    }
    return bestGrid;
  }

  function toSvgPaths(text, x, y, boxSize, darkColor) {
    const grid = makeMatrix(text);
    const n = grid.length;
    const quiet = 2;
    const cell = boxSize / (n + quiet * 2);
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          const rx = (x + (c + quiet) * cell).toFixed(2);
          const ry = (y + (r + quiet) * cell).toFixed(2);
          const w = (cell + 0.05).toFixed(2);
          d += `M${rx},${ry}h${w}v${w}h-${w}z`;
        }
      }
    }
    return `<rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" fill="#FFFFFF" rx="4"/>` +
           `<path d="${d}" fill="${darkColor || '#1E1D1B'}"/>`;
  }

  function toStandaloneSvg(text, sizePx, darkColor) {
    const s = sizePx || 240;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${toSvgPaths(text, 0, 0, s, darkColor)}</svg>`;
  }

  return { makeMatrix, toSvgPaths, toStandaloneSvg };
}));
