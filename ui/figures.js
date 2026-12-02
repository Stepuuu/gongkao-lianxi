import { archiveQuestion, hasOriginalMedia } from './archive-media.js';
import { diagramMap } from '../data/figure-puzzles.js';
import { figureDrawing } from './figure-drawings.js';
import { esc } from './core.js';
function tile(cells) {
  return (
    '<span class="diagram-tile" role="img" aria-label="黑格位置 ' +
    cells +
    '">' +
    [...'123456789'].map((c) => '<i class="' + (cells.includes(c) ? 'ink' : '') + '"></i>').join('') +
    '</span>'
  );
}
export function figureStem(q) {
  if (hasOriginalMedia(q)) return archiveQuestion(q);
  const p = diagramMap.get(q.id);
  if (p?.panels) return esc(q.stem.split('\n')[0]) + figureDrawing(p.panels, p.columns);
  if (!p) return esc(q.stem);
  return (
    esc(q.stem.split('\n')[0]) +
    '<span class="diagram-board">' +
    p.tiles.map(tile).join('') +
    '<span class="diagram-unknown">？</span></span>'
  );
}
export function figureChoice(q, i) {
  if (hasOriginalMedia(q)) return '';
  const p = diagramMap.get(q.id);
  if (p?.panels) return figureDrawing([p.choices[i]], 1, true);
  return p ? tile(p.choices[i]) : esc(q.options[i]);
}
