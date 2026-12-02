// One coordinate space per panel keeps matrices, nets and answer illustrations
// readable in both the full-sized quiz and its narrower paper review column.
import { esc } from './core.js';
const ink = '#18342d';
const rect = (x, y, w, h, fill = 'white', stroke = ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
const line = (x1, y1, x2, y2, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" ${extra}/>`;
const circle = (x, y, r, fill = 'white') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}"/>`;
const polygon = (points, fill = 'white') => `<polygon points="${points}" fill="${fill}" stroke="${ink}"/>`;
const label = (x, y, value, size) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" fill="${ink}">${esc(value)}</text>`;
function grid(size, draw, span = 72, x = (100 - span) / 2, y = (100 - span) / 2) {
  const side = span / size;
  return Array.from({ length: size * size }, (_, i) =>
    draw(i + 1, x + (i % size) * side, y + Math.floor(i / size) * side, side),
  ).join('');
}
function paperGrid(panel) {
  const fold = panel.fold;
  let body = grid(4, (i, x, y, d) =>
    rect(x, y, d, d, fold && (fold === 'diagonal' || i < 9 || (i - 1) % 4 < 2) ? '#eef0ef' : 'white'),
  );
  if (fold === 'diagonal') {
    body += polygon('14,14 86,14 86,86');
    body += grid(4, (i, x, y, d) => {
      const row = Math.floor((i - 1) / 4),
        col = (i - 1) % 4;
      if (row >= col) return '';
      return line(x, y + d, x + d, y + d) + line(x, y, x, y + d);
    });
  }
  for (const i of panel.cells)
    body += circle(23 + ((i - 1) % 4) * 18, 23 + Math.floor((i - 1) / 4) * 18, 4, ink);
  return body;
}
function orbit(panel) {
  let body = circle(50, 50, 32) + circle(50, 50, 19);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4,
      dx = Math.sin(angle),
      dy = -Math.cos(angle);
    body += line(50 + 29 * dx, 50 + 29 * dy, 50 + 35 * dx, 50 + 35 * dy);
  }
  for (const [bearing, radius, fill] of [
    [panel.a, 32, ink],
    [panel.b, 19, 'white'],
  ]) {
    const a = (bearing * Math.PI) / 4;
    body += circle(50 + radius * Math.sin(a), 50 - radius * Math.cos(a), 4.5, fill);
  }
  return body;
}
function badge(panel) {
  const frame = ['50,10 90,82 10,82', '15,15 85,15 85,85 15,85', '50,9 90,38 75,84 25,84 10,38'][panel.s];
  const dots = [
    [],
    [[50, 54]],
    [
      [41, 54],
      [59, 54],
    ],
    [
      [50, 44],
      [40, 61],
      [60, 61],
    ],
  ][panel.n];
  return polygon(frame) + dots.map(([x, y]) => circle(x, y, 3.8, ink)).join('');
}
function graph(edges) {
  const point = (c) => {
    const n = c.charCodeAt(0) - 65;
    return [24 + 26 * (n % 3), 24 + 26 * Math.floor(n / 3)];
  };
  return (
    '<g stroke-width="2.6" stroke-linecap="round">' +
    edges.map(([a, b]) => line(...point(a), ...point(b))).join('') +
    '</g>'
  );
}
function mark(key) {
  if (key === 'o' || key === 'b') return circle(0, 0, 4.6, key === 'b' ? ink : 'white');
  if (key === 's' || key === 'd') return polygon('0,-5.7 5.7,0 0,5.7 -5.7,0', key === 's' ? ink : 'white');
  return (
    '<g stroke-width="2" transform="rotate(' +
    (key === 'x' ? 45 : 0) +
    ')">' +
    line(-5, 0, 5, 0) +
    line(0, -5, 0, 5) +
    '</g>'
  );
}
function cubeNet(rows, tray = false) {
  const cols = rows[0].length,
    d = 90 / Math.max(cols, rows.length);
  let out = '';
  rows.forEach((row, r) =>
    [...row].forEach((symbol, c) => {
      if (symbol === '.' && !tray) return;
      const x = (100 - d * cols) / 2 + d * c,
        y = (100 - d * rows.length) / 2 + d * r;
      out +=
        rect(x, y, d, d) +
        `<g transform="translate(${x + d / 2},${y + d / 2}) scale(${d / 20})">${symbol === '.' ? '' : mark(symbol)}</g>`;
    }),
  );
  return out;
}
function cube(faces) {
  // Draw the top, front and right squares in their local face coordinates.
  const transforms = [
    'matrix(1.65 .85 -1.65 .85 50 30)',
    'matrix(1.65 .85 0 2 33.5 58.5)',
    'matrix(1.65 -.85 0 2 66.5 58.5)',
  ];
  return faces
    .map((m, i) => `<g transform="${transforms[i]}">${rect(-10, -10, 20, 20)}${mark(m)}</g>`)
    .join('');
}
function heightMap(rows) {
  const cols = rows[0].length,
    d = Math.min(82 / cols, 68 / rows.length);
  const x = (100 - d * cols) / 2,
    y = (80 - d * rows.length) / 2;
  return (
    rows
      .map((row, r) =>
        row
          .map(
            (n, c) =>
              rect(x + c * d, y + r * d, d, d) + label(x + (c + 0.5) * d, y + (r + 0.5) * d, n, d * 0.67),
          )
          .join(''),
      )
      .join('') + label(50, 88, '前', 12)
  );
}
function profile(cols) {
  const d = Math.min(80 / cols.length, 19),
    left = (100 - d * cols.length) / 2;
  let out = line(left - 3, 79, left + d * cols.length + 3, 79);
  cols.forEach((height, c) => {
    for (let r = 0; r < height; r++) out += rect(left + c * d, 79 - (r + 1) * d, d, d);
  });
  return out;
}
function panelDrawing(p) {
  switch (p.kind) {
    case 'unknown':
      return label(50, 50, '？', 36);
    case 'grid':
      return grid(p.size, (i, x, y, d) => rect(x, y, d, d, p.cells.includes(i) ? ink : 'white'));
    case 'tones':
      return grid(2, (i, x, y, d) => rect(x, y, d, d, ['white', '#a0aaa6', ink][p.values[i - 1]]));
    case 'dial':
      return orbit(p);
    case 'badge':
      return badge(p);
    case 'graph':
      return graph(p.edges);
    case 'tray':
      return cubeNet(p.rows, true);
    case 'net':
      return cubeNet(p.rows);
    case 'cube':
      return cube(p.faces);
    case 'heights':
      return heightMap(p.rows);
    case 'profile':
      return profile(p.cols);
    case 'folded':
    case 'holes':
      return paperGrid(p);
    default:
      throw Error('未知题图类型：' + p.kind);
  }
}
export function figureDrawing(panels, columns, isChoice = false) {
  const rows = Math.ceil(panels.length / columns);
  const tileSize = isChoice ? 96 : columns === 1 ? 154 : columns === 2 ? 120 : 88;
  const width = columns * 100,
    height = rows * 100;
  const body = panels
    .map((p, i) => {
      const x = (i % columns) * 100,
        y = Math.floor(i / columns) * 100;
      return `<g transform="translate(${x},${y})">${rect(1, 1, 98, 98, 'white', '#c1c9c4')}${panelDrawing(p)}</g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(panels.map((p) => p.alt).join(' / '))}" viewBox="0 0 ${width} ${height}" width="${columns * tileSize}" style="display:block;max-width:100%;height:auto;margin:${isChoice ? '0' : '10px 0'}" stroke-linejoin="round">${body}</svg>`;
}
