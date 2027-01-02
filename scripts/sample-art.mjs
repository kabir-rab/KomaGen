// Made-up characters drawn as simple shapes, so that the guide pictures never show a real person.
const INK = '#1b1830';
const line = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

// Each figure is drawn in a 300 x 450 box, feet at the bottom.
export const kira = `<g ${line}>
  <path d="M95 300 L85 440 H130 L150 330 L170 440 H215 L205 300Z" fill="#2c2a4a"/>
  <path d="M80 190 Q150 155 220 190 L235 310 H65Z" fill="#14b8a6"/><path d="M150 178 V308" fill="none"/>
  <path d="M82 200 L45 295 L70 308 L105 240Z M218 200 L255 295 L230 308 L195 240Z" fill="#0f9f91"/>
  <circle cx="150" cy="110" r="68" fill="#f1c29b"/>
  <path d="M78 125 Q60 30 150 32 Q245 30 222 130 Q205 75 180 70 Q140 105 95 88 Q82 100 78 125Z" fill="#8b5cf6"/>
  <path d="M115 112 q10 -10 20 0 M166 112 q10 -10 20 0" fill="none"/><path d="M127 143 q23 20 46 0" fill="none"/>
</g>`;

export const pip = `<g ${line}>
  <path d="M215 400 Q290 390 262 300" fill="none" stroke="#f59e0b" stroke-width="30"/>
  <ellipse cx="150" cy="360" rx="80" ry="80" fill="#f59e0b"/><ellipse cx="150" cy="385" rx="42" ry="52" fill="#fef3c7"/>
  <path d="M80 235 L75 150 L130 185Z M220 235 L225 150 L170 185Z" fill="#f59e0b"/>
  <ellipse cx="150" cy="245" rx="82" ry="70" fill="#f59e0b"/>
  <circle cx="120" cy="238" r="11" fill="${INK}"/><circle cx="180" cy="238" r="11" fill="${INK}"/>
  <path d="M141 262 H159 L150 272Z M150 272 q-12 16 -24 4 M150 272 q12 16 24 4" fill="#fb7185"/>
  <path d="M95 265 H45 M95 280 L50 296 M205 265 H255 M205 280 L250 296" fill="none" stroke-width="3"/>
</g>`;

export const vex = `<g ${line}>
  <path d="M150 130 Q40 170 35 440 H265 Q260 170 150 130Z" fill="#3f3d56"/>
  <path d="M150 175 L115 440 H185Z" fill="#7f1d1d"/>
  <path d="M75 150 Q70 25 150 20 Q230 25 225 150 L185 180 H115Z" fill="#2a2840"/>
  <ellipse cx="150" cy="108" rx="48" ry="58" fill="#d4d4d8"/>
  <path d="M118 95 L140 106 M182 95 L160 106" fill="none" stroke-width="8"/><path d="M128 140 H172" fill="none"/>
</g>`;

const place = (art, x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const sky = (x, y, w, h, top, bottom, id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;

const bubble = (x, y, w, text) => `<g><rect x="${x}" y="${y}" width="${w}" height="64" rx="30" fill="#fff" ${line}/><text x="${x + w / 2}" y="${y + 41}" font-family="sans-serif" font-size="26" font-weight="700" text-anchor="middle" fill="${INK}">${text}</text></g>`;

const panel = (x, y, w, h, id, top, bottom, body) => `<clipPath id="c${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#c${id})">${sky(x, y, w, h, top, bottom, `g${id}`)}<path d="M${x} ${y + h * 0.8} Q${x + w / 2} ${y + h * 0.65} ${x + w} ${y + h * 0.82} V${y + h} H${x}Z" fill="#4d7c0f"/>${body}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-width="7"/>`;

const page = (body) => svg(800, 1200, `<rect width="800" height="1200" fill="#fff"/>${body}`);

// Square, as the app frames a character in a square.
const portrait = (art, y = 0) => svg(600, 600, `<rect width="600" height="600" fill="#e4e4e7"/>${place(art, 100, y, 1.33)}`);
export const portraits = { kira: portrait(kira), pip: portrait(pip, -45), vex: portrait(vex) };

export const pages = [
  page(
    panel(20, 20, 760, 450, 'a', '#38bdf8', '#e0f2fe', place(kira, 120, 70, 0.9) + place(pip, 440, 150, 0.65) + bubble(420, 50, 300, 'Come on, Pip!'))
    + panel(20, 490, 370, 590, 'b', '#fbbf24', '#fef3c7', place(pip, 35, 560, 1.1) + bubble(70, 520, 190, 'Mrow?'))
    + panel(410, 490, 370, 590, 'c', '#6d28d9', '#c4b5fd', place(vex, 440, 590, 1.05) + bubble(450, 520, 290, 'That is mine.')),
  ),
  page(
    panel(20, 20, 370, 540, 'd', '#f472b6', '#fce7f3', place(kira, 35, 100, 1.1) + bubble(60, 45, 250, 'Give it back!'))
    + panel(410, 20, 370, 540, 'e', '#1e1b4b', '#6d28d9', place(vex, 430, 70, 1.15))
    + panel(20, 580, 760, 500, 'f', '#fb923c', '#fef9c3', place(kira, 130, 660, 0.9) + place(pip, 430, 740, 0.75) + bubble(390, 610, 330, 'We did it, Pip!')),
  ),
];

export const cover = svg(800, 1200, `${sky(0, 0, 800, 1200, '#312e81', '#fb923c', 'cv')}<circle cx="560" cy="320" r="190" fill="#fde68a"/><path d="M0 930 Q400 780 800 960 V1200 H0Z" fill="#1e1b4b"/>${place(kira, 110, 240, 1.6)}${place(vex, 430, 330, 1.15)}`);
