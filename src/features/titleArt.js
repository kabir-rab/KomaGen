import { coverFamily } from './coverFonts.js';

/*
 * Title lettering for cover pages. Nothing here is a fixed template: every look is a random mix of
 * font, colours, placement, alignment, tilt and effects, all drawn from the seed within the range
 * of the art style. The layout is measured first and then scaled to fit, so text cannot leave the
 * page, and nothing is placed below 91% of the height (the logo mark lives in the bottom corner).
 */

const UNIT = 100; // lettering is laid out at this font size, then scaled onto the page
const SIDE = 0.055;
const TOP = 0.035;
const BOTTOM = 0.91;

const STYLES = {
  shonen: {
    fonts: ['bangers', 'anton', 'russo'],
    upper: 1,
    slant: [0.08, 0.26],
    tilt: [-7, 3],
    stretch: [1, 1.15],
    outline: [13, 21],
    stack: 0.5,
    slabs: ['none', 'none', 'none', 'skew', 'jag'],
    shadows: ['hard', 'extrude', 'double', 'none'],
    colours(r) {
      const fill = r.pick(['#ffe600', '#ff3131', '#00d9ff', '#ff8a00', '#8dff2f', '#ff3da8', '#ffffff']);
      const ink = r.pick(['#0d0d14', '#12125c', '#3d0014', '#062b2b']);
      const alt = r.pick(['#ffe600', '#ffffff', '#00d9ff', '#ff8a00'].filter((c) => c !== fill));
      return {
        fill, ink, alt,
        halo: r.pick(['#ffffff', '#fff27a']),
        shade: r.pick(['#0d0d14', '#d4002a', '#1c35d6', '#7a00b8']),
        slab: r.pick([ink, '#d4002a', '#1c35d6']),
        gradient: r.chance(0.45) ? r.pick(['#ff8a00', '#ffffff', '#ffe600', '#ff3131'].filter((c) => c !== fill)) : null
      };
    }
  },
  mono_manga: {
    fonts: ['marker', 'block', 'anton'],
    upper: 0.85,
    slant: [-0.04, 0.16],
    tilt: [-7, 5],
    stretch: [1, 1.2],
    outline: [12, 20],
    stack: 0.4,
    slabs: ['none', 'none', 'skew', 'jag', 'brush'],
    shadows: ['hard', 'extrude', 'none'],
    colours(r) {
      const light = r.chance(0.6);
      const fill = light ? '#ffffff' : '#000000';
      const ink = light ? '#000000' : '#ffffff';
      return { fill, ink, alt: fill, halo: fill, shade: '#000000', slab: ink, dot: light ? '#5a5a5a' : '#a5a5a5', gradient: null };
    }
  },
  retro_90s: {
    fonts: ['righteous', 'russo', 'bangers'],
    upper: 0.75,
    slant: [0, 0.18],
    tilt: [-6, 4],
    stretch: [1, 1.18],
    outline: [9, 15],
    stack: 0.4,
    slabs: ['none', 'none', 'none', 'skew', 'band'],
    shadows: ['hard', 'double', 'double', 'extrude'],
    colours(r) {
      const fill = r.pick(['#ffd08a', '#f7e7c4', '#f29a72', '#e9b54d', '#a9cdbb', '#f4b6a6']);
      return {
        fill,
        alt: r.pick(['#f7e7c4', '#ffd08a', '#f29a72']),
        ink: r.pick(['#3b211c', '#2d2140', '#17333a']),
        halo: '#f7e7c4',
        shade: r.pick(['#b4483c', '#2f6b70', '#8a4f7d', '#c9772f']),
        slab: r.pick(['#3b211c', '#2f5358', '#8e3f36']),
        gradient: r.chance(0.5) ? r.pick(['#e8795a', '#e9a13b', '#d98b8b'].filter((c) => c !== fill)) : null
      };
    }
  },
  seinen: {
    fonts: ['bebas', 'oswald', 'anton'],
    upper: 1,
    slant: [0, 0.04],
    tilt: [-2, 2],
    stretch: [1.25, 1.65],
    outline: [7, 13],
    stack: 0.35,
    slabs: ['none', 'none', 'band', 'skew'],
    shadows: ['hard', 'soft', 'soft', 'none'],
    colours(r) {
      const red = r.chance(0.4);
      return {
        fill: red ? '#9c1016' : '#eee7da',
        alt: r.chance(0.5) ? (red ? '#eee7da' : '#b3151c') : (red ? '#9c1016' : '#eee7da'),
        ink: '#0b0909',
        halo: '#eee7da',
        shade: red ? '#0b0909' : r.pick(['#0b0909', '#6d0b10']),
        // A red title needs a pale edge or slab to stand out.
        edge: red ? '#eee7da' : '#0b0909',
        slab: red ? '#0b0909' : r.pick(['#0b0909', '#6d0b10']),
        gradient: null
      };
    }
  },
  chibi: {
    fonts: ['fredoka', 'baloo'],
    upper: 0.35,
    slant: [0, 0],
    tilt: [-6, 6],
    stretch: [0.95, 1.08],
    outline: [9, 13],
    stack: 0.2,
    slabs: ['none', 'none', 'none', 'pill'],
    shadows: ['soft', 'soft', 'hard'],
    colours(r) {
      const pastels = ['#ffb7cc', '#b9e2ff', '#c6f3c4', '#fff1a6', '#dcc6ff', '#ffd2ab'];
      const fill = r.pick(pastels);
      return {
        fill,
        alt: r.pick(pastels),
        ink: r.pick(['#6a3d64', '#3f4a7a', '#7a3f4c', '#2f625c']),
        halo: '#fffaf4',
        shade: 'rgba(80,45,75,0.5)',
        slab: r.pick(['#fffaf4', '#fff0f5', '#eef8ff']),
        gradient: r.chance(0.3) ? '#fffaf4' : null
      };
    }
  }
};

function random(seed, salt) {
  let a = (Number(seed) || 0) >>> 0;
  for (const ch of salt) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)]
  };
}

const graphemes = (text) => (Intl.Segmenter
  ? Array.from(new Intl.Segmenter().segment(text), (s) => s.segment)
  : Array.from(text));
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const FOREIGN = /[^\u0000-\u024f\u2000-\u20cf]/u;

/** Words as {text, glue}; glue means "no space before". Words over `limit` letters are cut up. */
function tokenise(text, limit) {
  const out = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const letters = graphemes(word);
    if (NO_SPACES.test(word)) letters.forEach((g, i) => out.push({ text: g, glue: i > 0 }));
    else if (letters.length <= limit) out.push({ text: word, glue: false });
    else {
      const size = Math.ceil(letters.length / Math.ceil(letters.length / limit));
      for (let i = 0; i < letters.length; i += size) {
        const hyphen = i + size < letters.length ? '-' : '';
        out.push({ text: letters.slice(i, i + size).join('') + hyphen, glue: i > 0 });
      }
    }
  }
  return out;
}

const join = (tokens) => tokens.map((t, i) => (i && !t.glue ? ' ' : '') + t.text).join('');

/** Splits tokens into at most `count` lines with the narrowest possible longest line. */
function wrap(ctx, tokens, count) {
  const fill = (max) => {
    const lines = [];
    let line = [];
    for (const token of tokens) {
      if (line.length && ctx.measureText(join([...line, token])).width > max) {
        lines.push(line);
        line = [];
      }
      line.push(token);
    }
    lines.push(line);
    return lines;
  };
  let lo = 0;
  let hi = ctx.measureText(join(tokens)).width + 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (fill(mid).length > count) lo = mid;
    else hi = mid;
  }
  return fill(hi).map(join);
}

function measure(ctx, text) {
  const m = ctx.measureText(text);
  return {
    text,
    left: m.actualBoundingBoxLeft,
    width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    up: m.actualBoundingBoxAscent,
    down: m.actualBoundingBoxDescent
  };
}

/** Where the corners of a w by h box end up after slant, stretch and tilt (centred on 0,0). */
function extent(w, h, look) {
  const cos = Math.cos(look.tilt);
  const sin = Math.sin(look.tilt);
  let x = 0;
  let y = 0;
  for (const [px, py] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
    const sx = px - look.slant * py;
    const sy = py * look.stretch;
    x = Math.max(x, Math.abs(sx * cos - sy * sin));
    y = Math.max(y, Math.abs(sx * sin + sy * cos));
  }
  return { w: x * 2, h: y * 2 };
}

function layoutBlock(ctx, lines, look) {
  const rows = lines.map((text) => measure(ctx, text));
  const widest = Math.max(1, ...rows.map((row) => row.width));
  const gap = UNIT * 0.06 + look.outline * 0.6;
  let height = 0;
  for (const row of rows) {
    row.scale = look.stack ? Math.min(1.7, widest / Math.max(1, row.width)) : 1;
    row.top = height;
    height += (row.up + row.down) * row.scale + gap;
  }
  height -= gap;
  const width = Math.max(...rows.map((row) => row.width * row.scale));
  // Room round the letters for outlines, shadow and slab.
  const edge = look.outline / 2 + look.ring + 3;
  const padX = edge + look.depth + (look.slab === 'none' ? 0 : UNIT * 0.28);
  const padY = edge + look.depth + (look.slab === 'none' ? 0 : UNIT * 0.18);
  return { rows, width, height, padX, padY, boxW: width + padX * 2, boxH: height + padY * 2 };
}

function fitTitle(ctx, title, look, maxW, maxH, smallest) {
  const search = (limit) => {
    const tokens = tokenise(title, limit);
    let best;
    for (let count = 1; count <= Math.min(7, tokens.length); count++) {
      const block = layoutBlock(ctx, wrap(ctx, tokens, count), look);
      const size = extent(block.boxW, block.boxH, look);
      const scale = Math.min(maxW / size.w, maxH / size.h);
      // Extra lines must earn their place with clearly bigger letters.
      if (!best || scale > best.scale * 1.08) best = { ...block, scale, w: size.w * scale, h: size.h * scale };
    }
    return best;
  };
  let best = search(24);
  // Cut words up only when that rescues a title too small to read; ordinary words stay whole.
  for (const limit of [14, 10]) {
    if (best.scale * UNIT >= smallest) break;
    const cut = search(limit);
    if (cut.scale > best.scale * 1.25) best = cut;
  }
  return best;
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function dots(ctx, x, y, w, h, colour, gap) {
  ctx.fillStyle = colour;
  for (let row = 0, py = y; py < y + h; row++, py += gap) {
    // Dots grow towards the bottom, like a graded screentone.
    const radius = gap * (0.12 + 0.24 * ((py - y) / h));
    for (let px = x + (row % 2) * gap / 2; px < x + w; px += gap) {
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSlab(ctx, block, look, colours, r) {
  const w = block.boxW;
  const h = block.boxH;
  const x = -w / 2;
  const y = -h / 2;
  const lean = UNIT * 0.2;
  const jag = () => r.range(0, UNIT * 0.13);
  const along = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));
  if (look.slab === 'skew') polygon(ctx, [[x + lean, y], [x + w, y], [x + w - lean, y + h], [x, y + h]]);
  else if (look.slab === 'jag') {
    polygon(ctx, [
      ...along(12, (t, i) => [x + t * w, y + (i % 2 ? jag() : 0)]),
      ...along(12, (t, i) => [x + w - t * w, y + h - (i % 2 ? jag() : 0)])
    ]);
  } else if (look.slab === 'brush') {
    polygon(ctx, [
      ...along(9, (t) => [x + t * w, y + jag() * 0.7]),
      ...along(6, (t) => [x + w - jag(), y + t * h]).slice(1, -1),
      ...along(9, (t) => [x + w - t * w, y + h - jag() * 0.7]),
      ...along(6, (t) => [x + jag(), y + h - t * h]).slice(1, -1)
    ]);
  } else {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, look.slab === 'pill' ? Math.min(h / 2, UNIT * 0.6) : 0);
  }
  ctx.fillStyle = colours.slab;
  ctx.globalAlpha = look.slabAlpha;
  ctx.fill();
  ctx.globalAlpha = 1;
  if (colours.dot) {
    ctx.save();
    ctx.clip();
    dots(ctx, x, y + h * 0.4, w, h * 0.6, colours.dot, UNIT * 0.11);
    ctx.restore();
  } else if (look.slab === 'band') {
    ctx.fillStyle = colours.alt;
    ctx.fillRect(x, y, w, UNIT * 0.045);
    ctx.fillRect(x, y + h - UNIT * 0.045, w, UNIT * 0.045);
  }
}

/** A tile of dots, used to shade the lower part of black or white letters. */
function screentone(ctx, colour) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 12;
  const t = tile.getContext('2d');
  t.fillStyle = colour;
  for (const [x, y] of [[3, 3], [9, 9]]) {
    t.beginPath();
    t.arc(x, y, 2.4, 0, Math.PI * 2);
    t.fill();
  }
  return ctx.createPattern(tile, 'repeat');
}

function drawLetters(ctx, block, look, colours, scale) {
  const top = -block.height / 2;
  const each = (paint) => block.rows.forEach((row, i) => {
    const space = block.width - row.width * row.scale;
    const x = -block.width / 2 + space * look.align;
    ctx.save();
    ctx.translate(x, top + row.top);
    ctx.scale(row.scale, row.scale);
    paint(row, row.left, row.up, i);
    ctx.restore();
  });
  const stroke = (colour, width, dx = 0, dy = 0) => each((row, x, y) => {
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = width / row.scale;
    ctx.strokeText(row.text, x + dx / row.scale, y + dy / row.scale);
    ctx.fillText(row.text, x + dx / row.scale, y + dy / row.scale);
  });

  const edge = colours.edge || colours.ink;
  const outer = look.outline + look.ring * 2;
  const rim = look.ring ? colours.halo : edge;
  const dx = look.depth * look.side;
  if (look.shadow === 'hard') stroke(colours.shade, outer, dx, look.depth);
  if (look.shadow === 'extrude') {
    for (let i = 8; i > 0; i--) stroke(colours.shade, outer, (dx * i) / 8, (look.depth * i) / 8);
  }
  if (look.shadow === 'double') {
    stroke(colours.ink, outer, dx, look.depth);
    stroke(colours.shade, outer, dx / 2, look.depth / 2);
  }
  if (look.shadow === 'soft') {
    ctx.save();
    // Canvas shadows ignore the transform, so they are sized in page pixels.
    ctx.shadowColor = colours.shade.startsWith('rgba') ? colours.shade : 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = look.depth * scale;
    ctx.shadowOffsetY = look.depth * scale * 0.5;
    stroke(rim, outer);
    ctx.restore();
  }
  stroke(rim, outer);
  if (look.ring) stroke(edge, look.outline);
  // Pale letters on a pale slab or rim still get a thin dark line, and the other way round.
  each((row, x, y, i) => {
    const base = look.alternate && i % 2 ? colours.alt : colours.fill;
    let paint = base;
    if (colours.gradient) {
      paint = ctx.createLinearGradient(0, 0, 0, row.up + row.down);
      paint.addColorStop(0.25, base);
      paint.addColorStop(1, colours.gradient);
    }
    ctx.fillStyle = paint;
    ctx.fillText(row.text, x, y);
    if (look.tone) {
      ctx.fillStyle = screentone(ctx, colours.dot);
      // Same letters again, but only their lower half takes the dots.
      ctx.beginPath();
      ctx.rect(-UNIT, (row.up + row.down) * 0.55, row.width + UNIT * 2, row.up + row.down);
      ctx.clip();
      ctx.fillText(row.text, x, y);
    }
  });
}

/** Sets font and text direction; returns the text ready to draw. */
function setType(ctx, font, size, text) {
  ctx.font = `${FOREIGN.test(text) ? '700 ' : ''}${size}px ${coverFamily(font)}, "Noto Sans", sans-serif`;
  ctx.direction = RTL.test(text) ? 'rtl' : 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
}

function planTag(ctx, hero, style, r, width, height) {
  const font = r.pick(style.fonts.filter((f) => f !== 'block' && f !== 'marker').concat(style === STYLES.mono_manga ? ['anton'] : []));
  const size = height * r.range(0.022, 0.028);
  const maxW = width * 0.8;
  setType(ctx, font, size, hero);
  const label = (name) => `STARRING ${name.toLocaleUpperCase()}`;
  let name = hero;
  let text = label(name);
  // Shrink a long name first, then shorten it.
  const shrink = () => Math.min(1, (maxW - size * 1.6) / ctx.measureText(text).width);
  const letters = graphemes(hero);
  while (shrink() < 0.6 && letters.length > 1) {
    letters.pop();
    name = `${letters.join('').trim()}…`;
    text = label(name);
  }
  const px = size * shrink();
  setType(ctx, font, px, text);
  const m = measure(ctx, text);
  return {
    font, px, text, m,
    w: m.width + px * 1.5,
    h: m.up + m.down + px * 0.9,
    shape: r.pick(['rect', 'pill', 'skew']),
    invert: r.chance(0.5),
    tilt: r.range(-0.03, 0.03)
  };
}

function drawTag(ctx, tag, colours, cx, cy) {
  const { w, h, px, m } = tag;
  // A dark plate with pale words, or the reverse, reads on any art.
  const dark = colours.tagDark;
  const pale = colours.tagPale;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tag.tilt);
  setType(ctx, tag.font, px, tag.text);
  if (tag.shape === 'skew') polygon(ctx, [[-w / 2 + h * 0.3, -h / 2], [w / 2, -h / 2], [w / 2 - h * 0.3, h / 2], [-w / 2, h / 2]]);
  else {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, tag.shape === 'pill' ? h / 2 : h * 0.08);
  }
  ctx.fillStyle = tag.invert ? pale : dark;
  ctx.fill();
  ctx.lineWidth = Math.max(1, px * 0.1);
  ctx.strokeStyle = tag.invert ? dark : pale;
  ctx.stroke();
  ctx.fillStyle = tag.invert ? dark : pale;
  ctx.fillText(tag.text, -m.width / 2 + m.left, (m.up - m.down) / 2);
  ctx.restore();
}

export function drawTitle(ctx, { width, height, title, hero, styleId, seed }) {
  const id = Object.hasOwn(STYLES, styleId) ? styleId : 'shonen';
  const style = STYLES[id];
  const r = random(seed, id);
  // Colour emoji would break a black and white page.
  const tidy = (text) => String(text || '')
    .replace(id === 'mono_manga' ? /(?![\u0000-\u22ff])[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/gu : /$^/, '')
    .replace(/\s+/g, ' ').trim();
  let words = tidy(title) || 'Untitled Manga';
  const name = tidy(hero);

  const font = r.pick(style.fonts);
  if (r.chance(style.upper)) words = words.toLocaleUpperCase();
  const colours = style.colours(r);
  colours.tagDark = id === 'mono_manga' ? '#000000' : colours.ink;
  colours.tagPale = id === 'mono_manga' ? '#ffffff' : colours.halo;

  const slab = r.pick(style.slabs);
  const shadow = r.pick(style.shadows);
  const look = {
    slab,
    shadow,
    slabAlpha: id === 'mono_manga' ? 1 : r.range(0.82, 1),
    slant: r.range(...style.slant),
    tilt: (r.range(...style.tilt) * Math.PI) / 180,
    stretch: r.range(...style.stretch),
    outline: r.range(...style.outline),
    ring: r.chance(id === 'chibi' ? 1 : 0.4) ? r.range(5, 9) : 0,
    depth: shadow === 'none' ? 0 : r.range(7, 15),
    side: r.pick([1, 1, -1]),
    stack: r.chance(style.stack),
    alternate: r.chance(0.35),
    // Dots would muddy the thin brush strokes of the marker face.
    tone: id === 'mono_manga' && font !== 'marker' && (slab === 'none' || r.chance(0.5)),
    align: r.pick([0, 0.5, 0.5, 1])
  };
  const atTop = r.chance(0.55);
  const attached = r.chance(0.7);

  // Dense scripts clog up under heavy outlines.
  if (NO_SPACES.test(words) || RTL.test(words)) {
    look.outline *= 0.65;
    look.ring *= 0.65;
    look.tone = false;
  }

  ctx.save();
  const tag = name ? planTag(ctx, name, style, r, width, height) : null;
  const gap = height * 0.012;
  const tagRoom = tag ? extent(tag.w, tag.h, { tilt: tag.tilt, slant: 0, stretch: 1 }) : null;
  // Title and tag together stay within 36% of the page.
  const maxH = Math.min(height * r.range(0.22, 0.36), height * 0.36 - (tag && attached ? tagRoom.h + gap : 0));
  const maxW = width * r.range(0.72, 1 - SIDE * 2);

  setType(ctx, font, UNIT, words);
  const block = fitTitle(ctx, words, look, maxW, maxH, height * 0.036);

  const across = (w, align) => width * SIDE + w / 2 + (width * (1 - SIDE * 2) - w) * align;
  const titleY = atTop ? height * TOP + block.h / 2 : height * BOTTOM - block.h / 2;
  ctx.save();
  ctx.translate(across(block.w, look.align), titleY);
  ctx.rotate(look.tilt);
  ctx.scale(block.scale, block.scale * look.stretch);
  ctx.transform(1, 0, -look.slant, 1, 0, 0);
  if (look.slab !== 'none') drawSlab(ctx, block, look, colours, r);
  setType(ctx, font, UNIT, words);
  drawLetters(ctx, block, look, colours, block.scale);
  ctx.restore();

  if (tag) {
    let y;
    if (attached) y = atTop ? titleY + block.h / 2 + gap + tagRoom.h / 2 : titleY - block.h / 2 - gap - tagRoom.h / 2;
    else y = atTop ? height * BOTTOM - tagRoom.h / 2 : height * TOP + tagRoom.h / 2;
    drawTag(ctx, tag, colours, across(tagRoom.w, attached ? look.align : r.pick([0, 0.5, 1])), y);
  }
  ctx.restore();
}
