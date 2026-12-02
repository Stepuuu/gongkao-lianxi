import test from 'node:test';
import assert from 'node:assert/strict';
import { originalPaperGroups, originalsForDownload } from '../lib/archive-practice.js';

const book = 'https://example.test/collection.pdf';
function question(id, paperId, page, source = book) {
  return {
    id,
    archivePaperId: paperId,
    archiveTitle: paperId,
    archiveYear: 2024,
    archiveRegion: '江苏',
    sourceUrl: source + '#page=' + page,
    originalMedia: { questionImages: [id + '.webp'], solutionImages: [id + '-key.webp'] },
  };
}
const papers = originalPaperGroups([
  question('a-1', 'js-a', 4), question('a-2', 'js-a', 17),
  question('b-1', 'js-b', 30),
  question('another-1', 'same-year-another-document', 4, 'https://example.test/different.pdf'),
  { id: 'adapted', archivePaperId: 'js-a', sourceUrl: book + '#page=4' },
]);

test('a download links only the original questions of its source PDF and exact collection pages', () => {
  assert.equal(papers.get('js-a').items.length, 2);
  const card = { subject: 'xingce', url: book + '#page=3', note: '本卷在 PDF 第 3—26 页。' };
  const matches = originalsForDownload(card, papers);
  assert.deepEqual(matches.map((p) => p.paperId), ['js-a']);
  assert.deepEqual(matches[0].items.map((q) => q.id), ['a-1', 'a-2']);
  assert.deepEqual(originalsForDownload({ ...card, url: book + '#page=27', note: '本卷在 PDF 第 27—49 页。' }, papers).map((p) => p.paperId), ['js-b']);
});

test('a full collection lists its included editions and never infers matches from province and year', () => {
  assert.deepEqual(originalsForDownload({ subject: 'xingce', url: book }, papers).map((p) => p.paperId), ['js-a', 'js-b']);
  assert.deepEqual(originalsForDownload({ subject: 'xingce', url: 'https://example.test/unseen.pdf', year: 2024, region: '江苏' }, papers), []);
  assert.deepEqual(originalsForDownload({ subject: 'shenlun', url: book }, papers), []);
  assert.deepEqual(originalsForDownload({ subject: 'xingce', url: book + '#page=3', note: '页码待核实' }, papers), []);
});
