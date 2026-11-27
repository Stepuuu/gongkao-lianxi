import test from 'node:test';
import assert from 'node:assert/strict';
import {regionalDrills, regionalDrillPapers} from '../data/regional-drills.js';
import {topics} from '../data/topics.js';

const papers = new Map(regionalDrillPapers.map(p => [p.id, p]));
const keyed = new Map(regionalDrills.map(q => [q.id, q]));
const sectionNames = new Set(['常识判断','政治理论','言语理解','数量关系','判断推理','资料分析']);
const topicSections = new Map(topics.map(t => [t.id,t.section]));
function page(url) { return Number(new URL(url).hash.slice(6)); }

test('regional answer sheets use unique original numbers and physical publisher PDF anchors', () => {
  assert.equal(keyed.size, regionalDrills.length);
  const counted = new Map();
  const previous = new Map();
  for (const q of regionalDrills) {
    const p = papers.get(q.paperId);
    assert.ok(p && Number.isInteger(q.questionNo) && q.questionNo > (previous.get(p.id) || 0), q.id);
    assert.ok(sectionNames.has(q.section) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
    assert.equal(q.year, p.year);
    assert.equal(q.region, p.region);
    assert.match(p.sha256,/^[a-f0-9]{64}$/);
    if (q.topicId) assert.equal(topicSections.get(q.topicId),q.section,q.id);
    for (const url of [q.pageUrl, q.keyUrl, ...(q.materialUrl ? [q.materialUrl] : [])]) {
      assert.equal(url.split('#')[0], p.url);
      assert.match(url, /^https:\/\/.*\.pdf#page=[1-9][0-9]*$/);
    }
    if (q.materialUrl) assert.ok(page(q.materialUrl) <= page(q.pageUrl), q.id);
    assert.ok(page(q.keyUrl) > page(q.pageUrl), q.id);
    counted.set(p.id,(counted.get(p.id) || 0) + 1);
    previous.set(p.id,q.questionNo);
  }
  for (const p of regionalDrillPapers) assert.equal(counted.get(p.id),p.count,p.id);
  assert.ok(new Set(regionalDrills.map(q => q.region)).size >= 4);
  for (const s of ['言语理解','判断推理']) {
    assert.ok(regionalDrills.filter(q => q.section === s).length >= 200);
  }
});

test('representative answer letters and pages match the identified editions', () => {
  for (const [paper,no,answer,qPage,keyPage] of [
    ['zj-2024-a',51,1,13,176], ['zj-2023-a',51,2,83,249],
    ['cn-2024-prov',80,0,19,323], ['js-2024-a',79,1,13,47], ['sd-2022',50,1,11,26]
  ]) {
    const q = keyed.get('regional-'+paper+'-'+no);
    assert.deepEqual([q.answer,page(q.pageUrl),page(q.keyUrl)], [answer,qPage,keyPage]);
  }
  // Printed publisher placeholders with four options literally labelled 缺.
  for (const no of [25,40,76,77,78,93,94,95,96,110,111]) {
    assert.ok(!keyed.has('regional-js-2024-a-'+no), '江苏2024 A '+no);
  }
});
