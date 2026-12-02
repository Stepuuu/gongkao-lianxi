import test from 'node:test';
import assert from 'node:assert/strict';
import { knowledgeUnits } from '../data/knowledge-study.js';
import { politicsUnits } from '../data/politics-study.js';
import { topics, topicIdFor } from '../data/topics.js';
import { questions } from '../data/catalog.js';

const unitsBySubject = { knowledge: knowledgeUnits, politics: politicsUnits };
const sectionBySubject = { knowledge: '常识判断', politics: '政治理论' };

test('knowledge and politics lessons cover each topic with sourced points and concrete distinctions', () => {
  for (const [subject, units] of Object.entries(unitsBySubject)) {
    const expected = topics.filter((topic) => topic.section === sectionBySubject[subject]);
    assert.equal(new Set(units.map((unit) => unit.id)).size, units.length);
    assert.deepEqual(new Set(units.map((unit) => unit.topicId)), new Set(expected.map((topic) => topic.id)));
    for (const unit of units) {
      assert.ok(unit.title && unit.pitfall && unit.example, unit.id);
      assert.ok(unit.points.length >= 2 && unit.points.every((point) => typeof point === 'string' && point.trim()), unit.id);
      assert.ok(unit.sources.length > 0, unit.id);
      for (const source of unit.sources) {
        assert.ok(source.title, unit.id);
        assert.equal(new URL(source.url).protocol, 'https:', unit.id);
      }
    }
  }
});

test('study routes show the selected lesson and preserve source and practice navigation', async () => {
  const select = {};
  const main = { innerHTML: '', querySelector: () => select };
  globalThis.document = { getElementById: (id) => id === 'main' ? main : {} };
  const stored = new Map();
  globalThis.localStorage = { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) };
  globalThis.location = { hash: '' };
  try {
    const { knowledgeStudyPage } = await import('../ui/knowledge-study.js');
    for (const [subject, units] of Object.entries(unitsBySubject)) {
      const selected = units[units.length - 1];
      knowledgeStudyPage(subject + '~' + selected.id);
      assert.ok(main.innerHTML.includes('<h2>' + selected.title + '</h2>'));
      assert.ok(main.innerHTML.includes('href="#topic/' + selected.topicId + '"'));
      assert.ok(main.innerHTML.includes('value="' + selected.topicId + '" selected'));
      if (questions.some((question) => question.originalMedia && topicIdFor(question) === selected.topicId)) {
        assert.ok(main.innerHTML.includes('href="#originals/' + encodeURIComponent('topic~' + selected.topicId) + '"'));
      }
      for (const source of selected.sources) assert.ok(main.innerHTML.includes(source.url.replaceAll('&', '&amp;')));
      const other = units.find((unit) => unit.topicId !== selected.topicId);
      select.onchange({ target: { value: other.topicId } });
      assert.equal(globalThis.location.hash, '#study/' + encodeURIComponent(subject + '~' + other.id));
    }
    knowledgeStudyPage('missing~missing');
    assert.ok(main.innerHTML.includes('<h1>常识判断学习</h1>'));
    const { xingceHub } = await import('../ui/subject-hubs.js');
    for (const subject of [undefined, '常识判断', '政治理论']) {
      xingceHub(subject);
      assert.ok(main.innerHTML.includes('href="#study/knowledge"'));
      assert.ok(main.innerHTML.includes('href="#study/politics"'));
    }
  } finally {
    delete globalThis.document;
    delete globalThis.localStorage;
    delete globalThis.location;
  }
});
