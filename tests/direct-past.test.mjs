import assert from 'node:assert/strict';
import test from 'node:test';
import {directPastQuestions} from '../data/direct-past.js';
import {regionalDrills} from '../data/regional-drills.js';
import {topics} from '../data/topics.js';
import {methods} from '../data/methods.js';
import {jiangsuMath} from '../data/jiangsu-math.js';
import {pastQuestions} from '../data/past-papers.js';
import {reconstructedQuestions} from '../data/exam-material.js';

const originals = new Map(regionalDrills.map(q => [q.id, q]));
const byId = new Map(directPastQuestions.map(q => [q.id,q]));
const topicIds = new Set(topics.map(t => t.id));
const methodIds = new Set(methods.map(m => m.id));

test('self-contained adapted questions preserve the exact paper, number, physical pages and answer slot', () => {
  assert.equal(byId.size,directPastQuestions.length);
  assert.equal(new Set(directPastQuestions.map(q => q.originalId)).size,directPastQuestions.length);
  assert.equal(new Set(directPastQuestions.map(q => q.stem)).size,directPastQuestions.length);
  for (const q of directPastQuestions) {
    const ref = originals.get(q.originalId);
    assert.ok(ref,q.id);
    assert.deepEqual([q.answer,q.year,q.region,q.sourceUrl,q.keyUrl],[ref.answer,ref.year,ref.region,ref.pageUrl,ref.keyUrl],q.id);
    assert.ok(q.sourceTitle.includes('第'+ref.questionNo+'题') && q.optionNote,q.id);
    assert.equal(q.origin,'past');
    assert.equal(q.adapted,true);
    assert.ok(topicIds.has(q.topicId) && methodIds.has(q.methodId),q.id);
    assert.ok(q.stem.length > 15 && q.explanation.length > 15,q.id);
    assert.equal(q.options.length,4,q.id);
    assert.equal(new Set(q.options).size,4,q.id);
    assert.ok(q.options.every(o => typeof o === 'string' && o.trim().length > 0),q.id);
  }
});

test('new source references avoid other direct adaptations of the same numbered questions', () => {
  const other = [...jiangsuMath,...pastQuestions,...reconstructedQuestions];
  for (const q of directPastQuestions) {
    const ref = originals.get(q.originalId);
    assert.ok(!other.some(old => old.sourceUrl === q.sourceUrl
      && old.sourceTitle?.includes('第 '+ref.questionNo+' 题')
      && old.year === ref.year),q.id);
  }
});

test('reworded calculation and logic questions keep the independently solved result', () => {
  const key = id => { const q = byId.get('direct-'+id); return q.options[q.answer]; };
  const close = (id, value, places = 0) => assert.equal(parseFloat(key(id)), Number(value.toFixed(places)), id);
  close('ah-2019-103',322 * 4.15);
  close('ah-2019-106',(223+33)/1102*100);
  close('zj-2024-a-117',(2894.97 + 2610.26 + 1697.25)/13102.09*100);
  close('zj-2023-a-122',(4405-2807)/7);
  close('zj-2023-a-123',4774/(2828/1.106),1);
  close('zj-2024-a-57',13*60+7*70);
  close('zj-2022-a-16',168*6);
  close('zj-2022-a-18',2*27+12);
  close('zj-2022-a-19',13+19-4);
  close('zj-2022-a-20',71+18+7);
  close('zj-2022-a-6',2*4*3*(6*5-2));
  const results = [];
  for (const x of [false,true]) for (const y of [false,true]) {
    if ([!x||y,x,x&&!y,x||y].filter(Boolean).length===2) results.push([x,y]);
  }
  assert.deepEqual(results,[[false,true]]);
  assert.equal(key('zj-2022-a-125'),'甲未进，乙进了');
});
