import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { questions, historicalVariants } from '../data/catalog.js';
import { archiveOriginals } from '../data/archive-originals.js';
import { topics, topicIdFor } from '../data/topics.js';

test('every published archive question has the pinned original and an independent solution image', () => {
  const known = new Set(topics.map((t) => t.id));
  const files = new Set();
  const active = new Map(questions.map((q) => [q.id, q]));
  for (const q of archiveOriginals) {
    assert.equal(active.get(q.id), q);
    assert.equal(q.origin, 'past');
    assert.ok(known.has(topicIdFor(q)));
    assert.match(q.archivePdfSha256, /^[a-f0-9]{64}$/);
    assert.equal(new URL(q.sourceUrl).hash, '#page=' + q.archivePage);
    assert.equal(new URL(q.keyUrl).hash, '#page=' + q.archiveKeyPage);
    assert.ok(q.originalMedia.questionImages.length && q.originalMedia.solutionImages.length);
    for (const field of ['questionImages', 'materialImages', 'solutionImages']) {
      for (const name of q.originalMedia[field]) files.add(name);
    }
    for (const f of q.originalMedia.solutionImages)
      assert.ok(!q.originalMedia.questionImages.includes(f));
  }
  for (const f of files) {
    assert.match(f, /^[\w-]+\.webp$/);
    const bytes = readFileSync(new URL('../docs/exam-media/' + f, import.meta.url));
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', f);
  }
  for (const q of historicalVariants) assert.ok(!active.has(q.id));
  assert.ok(existsSync(new URL('../data/archive-source-index.json', import.meta.url)));
});
