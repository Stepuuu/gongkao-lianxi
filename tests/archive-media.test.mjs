import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, exportBackup, parseBackup } from '../lib/planner.js';
import { poolsFor, startPaper, validatePapers, finishPaper, setChoice } from '../lib/papers.js';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { createAppServer } from '../server.js';
import { copyOriginalMedia, validOriginalMedia } from '../lib/original-media.js';

globalThis.document = { getElementById: () => ({}), querySelector: () => null };
globalThis.localStorage = { getItem: () => null };
const { archiveQuestion, archiveSolution, mediaUrls } = await import('../ui/archive-media.js');
const { figureStem, figureChoice } = await import('../ui/figures.js');

const source = {
  id: 'archived-source-41', methodId: 'data', topicId: 'stats-base', section: '资料分析',
  questionNo: 41, origin: 'past', stem: '一份真实原题的索引', options: ['A', 'B', 'C', 'D'],
  answer: 2, explanation: '核对原卷解析', sourceUrl: 'https://source.example/paper.pdf#page=5',
  keyUrl: 'https://source.example/paper.pdf#page=12',
  originalMedia: { questionImages: ['source-41-q1.webp', 'source-41-q2.webp'],
    materialImages: ['source-material.webp'], solutionImages: ['source-41-a1.webp'] },
};

test('question rendering preserves material and page order while excluding original solutions', () => {
  const html = figureStem(source);
  assert.match(html, /source-material\.webp/);
  assert.ok(html.indexOf('source-material.webp') < html.indexOf('source-41-q1.webp'));
  assert.ok(html.indexOf('source-41-q1.webp') < html.indexOf('source-41-q2.webp'));
  assert.doesNotMatch(html, /source-41-a1|data-original-solution|#page=12/);
  assert.equal(figureChoice(source, 2), '');
  assert.match(archiveSolution(source), /source-41-a1\.webp/);
  assert.doesNotMatch(archiveSolution(source), /source-41-q1/);
});

test('public, Node-server, source-tree and file editions resolve usable image locations', () => {
  assert.equal(mediaUrls('a.webp', { href: 'https://stepuuu.github.io/gongkao-lianxi/', bundled: true }).primary,
    'https://stepuuu.github.io/gongkao-lianxi/exam-media/a.webp');
  assert.equal(mediaUrls('a.webp', { href: 'http://localhost:4173/', server: true }).primary,
    'http://localhost:4173/exam-media/a.webp');
  assert.equal(mediaUrls('a.webp', { href: 'http://localhost:8000/index.html', bundled: false }).primary,
    'http://localhost:8000/docs/exam-media/a.webp');
  assert.deepEqual(mediaUrls('a.webp', { href: 'file:///Users/me/yanxi.html', bundled: true }), {
    primary: 'file:///Users/me/exam-media/a.webp',
    fallback: 'https://stepuuu.github.io/gongkao-lianxi/exam-media/a.webp',
  });
  for (const name of ['../a.webp', '/a.webp', 'https://host/a.webp', 'a.svg', 'a.webp?x=1', 'a".webp'])
    assert.equal(mediaUrls(name), null);
});

test('paper snapshots keep all original images after grade, backup and bank changes', () => {
  const state = createState();
  const paper = startPaper(state, poolsFor([source], (q) => q.section), { 资料分析: 1 },
    { id: 'source-paper', now: 0 });
  const saved = state.papers.questions[0];
  assert.deepEqual(saved.originalMedia, source.originalMedia);
  assert.notEqual(saved.originalMedia, source.originalMedia);
  assert.notEqual(saved.originalMedia.questionImages, source.originalMedia.questionImages);
  assert.equal(saved.questionNo, 41);
  assert.equal(saved.topicId, 'stats-base');
  setChoice(state.papers, paper, 0, 2);
  finishPaper(state, paper.id, 1000, '2026-12-02');
  const restored = parseBackup(exportBackup(state));
  validatePapers(restored.papers);
  const restoredQuestion = restored.papers.questions[0];
  assert.equal(figureStem(restoredQuestion), figureStem(source));
  assert.equal(archiveSolution(restoredQuestion), archiveSolution(source));
  const malformed = structuredClone(restored.papers);
  malformed.questions[0].originalMedia.solutionImages[0] = '../private.webp';
  assert.throws(() => validatePapers(malformed));
  assert.ok(validOriginalMedia(copyOriginalMedia(source.originalMedia)));
  assert.equal(archiveQuestion({ ...source, originalMedia: { questionImages: [] } }), '');
});


test('the local application serves archived WebP assets through its restricted public path', async (t) => {
  const filename = 'archive-media-test-' + process.pid + '.webp';
  const directory = new URL('../docs/exam-media/', import.meta.url);
  const file = new URL(filename, directory);
  const bytes = Buffer.from('RIFF0000WEBPtest');
  await mkdir(directory, { recursive: true });
  await writeFile(file, bytes);
  t.after(() => rm(file, { force: true }));
  const server = createAppServer({ env: {} });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(base + '/exam-media/' + filename);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  const html = await (await fetch(base)).text();
  assert.match(html, /meta name="archive-media-root"/);
  assert.equal((await fetch(base + '/exam-media/source.js')).status, 404);
});
