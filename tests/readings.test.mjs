import assert from 'node:assert/strict';
import test from 'node:test';
import { readings, recommendedReading } from '../data/readings.js';
import { essays } from '../data/catalog.js';

test('every reading identifies a published source and links its original writing exercise to an existing essay', () => {
  assert.ok(readings.length >= 6);
  assert.equal(new Set(readings.map(item => item.id)).size, readings.length);
  assert.equal(new Set(readings.map(item => item.url)).size, readings.length);
  const essayIds = new Set(essays.map(essay => essay.id));
  for (const item of readings) {
    for (const key of ['theme', 'title', 'publication', 'column', 'author', 'question', 'structure', 'evidence', 'transfer', 'exercise', 'example']) {
      assert.ok(item[key]?.trim(), item.id + ': ' + key);
    }
    assert.match(item.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new URL(item.url).protocol, 'https:');
    assert.ok(essayIds.has(item.essayId), item.essayId);
  }
});

test('theme filtering keeps matching cards and restores all cards when cleared', async () => {
  const filter = { value: '' };
  const publication = { value: '' };
  const period = { value: '' };
  const count = {};
  const cards = readings.map(item => ({ dataset: {
    readingTheme: item.theme, readingPublication: item.publication, readingDate: item.date,
  } }));
  const main = {
    innerHTML: '',
    querySelector: id => ({ '#reading-theme': filter, '#reading-publication': publication, '#reading-period': period, '#reading-count': count })[id],
    querySelectorAll: () => cards,
  };
  globalThis.localStorage = { getItem: () => null };
  globalThis.document = { getElementById: id => id === 'main' ? main : {} };
  try {
    const { readingsPage } = await import('../ui/readings.js');
    readingsPage();
    assert.equal(count.textContent, readings.length + ' 篇');
    filter.value = '基层治理';
    filter.onchange();
    assert.ok(cards.some(card => card.hidden) && cards.some(card => !card.hidden));
    cards.forEach(card => assert.equal(card.hidden, card.dataset.readingTheme !== filter.value));
    filter.value = '';
    filter.onchange();
    assert.ok(cards.every(card => !card.hidden));
    publication.value = '人民日报';
    publication.onchange();
    assert.ok(cards.some(card => !card.hidden) && cards.some(card => card.hidden));
    cards.forEach(card => assert.equal(card.hidden, card.dataset.readingPublication !== publication.value));
    publication.value = '';
    publication.onchange();
    for (const item of readings) {
      assert.ok(main.innerHTML.includes(item.url));
      assert.ok(main.innerHTML.includes('#essay/' + item.essayId));
    }
    readingsPage('public-service-fit');
    assert.ok(main.innerHTML.includes('content_30194049.html'));
    assert.ok(main.innerHTML.includes('<details class="previous" open>'));
    assert.ok(main.innerHTML.includes('← 全部精读文章'));
    assert.ok(!main.innerHTML.includes('content_30194284.html'));
  } finally {
    delete globalThis.document;
    delete globalThis.localStorage;
  }
});


test('daily reading uses a verified same-day article and does not label older work as newly published', () => {
  assert.equal(recommendedReading('2026-12-02').id, 'governance-new-solutions');
  assert.equal(recommendedReading('2026-12-01').date, '2026-12-01');
  const later = recommendedReading('2026-12-04');
  assert.ok(later && later.date <= '2026-12-04');
  assert.ok(readings.filter(item => item.date >= '2026-11-23').length >= 4);
});
