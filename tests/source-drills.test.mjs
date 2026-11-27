import test from 'node:test';
import assert from 'node:assert/strict';
import { verbalPast } from '../data/verbal-past.js';
import { topics } from '../data/topics.js';
import { diagramMap, diagramQuestions } from '../data/figure-puzzles.js';
test('paper-guided language exercises resolve the source and answer pages for known specialties', () => {
  assert.ok(verbalPast.length >= 6);
  for (const q of verbalPast) {
    assert.ok(topics.some((t) => t.id === q.topicId));
    assert.match(q.pageUrl, /#page=\d+$/);
    assert.match(q.keyUrl, /#page=\d+$/);
    assert.ok(q.answer >= 0 && q.answer <= 3);
  }
});
test('every graphical matrix includes eight unique-position tiles and four distinct valid alternatives', () => {
  for (const q of diagramQuestions) {
    const p = diagramMap.get(q.id);
    assert.equal(p.tiles.length, 8);
    assert.equal(new Set(p.choices).size, 4);
    for (const cells of [...p.tiles, ...p.choices]) {
      assert.match(cells, /^[1-9]+$/);
      assert.equal(new Set(cells).size, cells.length);
    }
  }
});
