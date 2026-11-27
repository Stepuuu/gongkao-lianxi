import test from 'node:test';
import assert from 'node:assert/strict';
import { regionalPapers } from '../data/regional-papers.js';

test('regional editions keep distinct download destinations and traceable publisher sources', () => {
  const regions = new Set();
  const destinations = new Set();
  for (const paper of regionalPapers) {
    const file = new URL(paper.url);
    const source = new URL(paper.sourceUrl);
    assert.equal(file.protocol, 'https:');
    assert.equal(source.protocol, 'https:');
    assert.match(file.pathname, /\.pdf$/);
    assert.equal(paper.fileType, 'PDF');
    assert.ok(paper.region && paper.title.includes('行测') && paper.note);
    assert.ok(paper.exam.includes(paper.region));
    assert.ok(Number.isInteger(paper.year));
    assert.ok(!destinations.has(file.href), paper.url);
    destinations.add(file.href);
    regions.add(paper.region);
    if (paper.keyUrl) {
      const key = new URL(paper.keyUrl);
      assert.match(key.hash, /^#page=[1-9]\d*$/);
      key.hash = '';
      assert.equal(key.href, file.href);
      assert.match(paper.note, /参考答案/);
    } else {
      assert.match(decodeURIComponent(file.pathname), new RegExp('^/pdf/' + paper.year + '年'));
      assert.match(source.pathname, new RegExp('/year/' + paper.year + '\\.html$'));
      assert.match(paper.note, /回忆版/);
    }
  }
  for (const region of ['安徽', '江苏', '山东', '广东', '四川', '福建', '河南', '湖北']) {
    assert.ok(regions.has(region), region);
  }
});

test('different sittings in one region and year retain their own label and links', () => {
  const byRegion = (region, year) => regionalPapers.filter(p => p.region === region && p.year === year);
  assert.equal(new Set(byRegion('江苏', 2022).map(p => p.title)).size, 3);
  assert.equal(new Set(byRegion('广东', 2023).map(p => p.title)).size, 2);
  assert.ok(byRegion('新疆', 2025).every(p => !p.title.includes('兵团')));
  assert.ok(byRegion('新疆兵团', 2025).some(p => p.title.includes('兵团')));
  assert.match(byRegion('北京', 2023)[0].note, /27.*缺失/);
});
