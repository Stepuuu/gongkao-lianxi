import test from 'node:test';
import assert from 'node:assert/strict';
import { archivePapers } from '../lib/archive.js';
import { regionalPapers } from '../data/regional-papers.js';
import { pastPapers } from '../data/past-papers.js';

const elements = new Map();
function element(selector) {
  if (!elements.has(selector)) elements.set(selector, { value: '', querySelector: element });
  return elements.get(selector);
}
globalThis.document = { getElementById: element };
globalThis.localStorage = { getItem: () => null };
const { archivePage } = await import('../ui/specialties.js');

function visit(hash) {
  element('#archive-year').value = '';
  element('#archive-region').value = '';
  globalThis.location = { hash };
  archivePage();
}

test('archive retains all old editions and gives every essay edition a distinct publisher PDF', () => {
  const choice = archivePapers.filter((paper) => paper.subject === 'xingce');
  assert.deepEqual(new Set(choice.map((p) => p.url)), new Set([...regionalPapers, ...pastPapers].map((p) => p.url)));
  const essays = archivePapers.filter((paper) => paper.subject === 'shenlun');
  assert.ok(new Set(essays.map((p) => p.year)).size > 1);
  assert.ok(new Set(essays.map((p) => p.region)).size > 1);
  assert.equal(new Set(essays.map((p) => p.url)).size, essays.length);
  for (const p of essays) {
    assert.match(p.url, /^https:\/\/.+\.pdf$/);
    assert.match(p.sourceUrl, /^https:\/\//);
    assert.match(p.title, /申论/);
    assert.match(p.note, /回忆版/);
  }
});

test('legacy and subject archive routes show the matching download count and practice entrance', () => {
  for (const subject of ['', 'xingce', 'shenlun']) {
    visit('#archive' + (subject ? '/' + subject : ''));
    const papers = archivePapers.filter((p) => !subject || p.subject === subject);
    assert.equal(element('#archive-count').textContent, papers.length + ' 份试卷可下载');
    const main = document.getElementById('main').innerHTML;
    assert.equal(main.includes('href="#essays"'), subject !== 'xingce');
    assert.equal(main.includes('href="#direct/past"'), subject !== 'shenlun');
    assert.equal(element('#archive-results').innerHTML.match(/<article /g).length, papers.length);
  }
});

test('essay year and region filters intersect, including an empty result', () => {
  visit('#archive/shenlun');
  element('#archive-year').value = '2025';
  element('#archive-region').value = '江苏';
  element('#archive-year').onchange();
  assert.equal(element('#archive-count').textContent, '3 份试卷可下载');
  assert.doesNotMatch(element('#archive-results').innerHTML, /浙江|国考|行测/);
  element('#archive-region').value = '山东';
  element('#archive-region').onchange();
  assert.match(element('#archive-results').innerHTML, /暂无收录/);
});
