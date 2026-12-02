import assert from 'node:assert/strict';
import test from 'node:test';
import { questions } from '../data/exam-figure-v3.js';
import { diagramMap } from '../data/figure-puzzles.js';
import { finishPaper, poolsFor, setChoice, startPaper, validatePapers } from '../lib/papers.js';

test('each graphical specialty has ten or more exam questions with illustrated alternatives', () => {
  for (const topic of ['fig-position', 'fig-style', 'fig-count', 'fig-space']) {
    const matching = questions.filter(q => q.topicId === topic && q.practiceLevel === 'exam');
    assert.ok(matching.length >= 10, topic);
    for (const q of matching) {
      assert.equal(q.origin, 'original');
      assert.ok(q.figure.panels.length > 0 && q.figure.panels.every(p => p.alt), q.id);
      assert.deepEqual(q.figure.choices.map(p => p.alt), q.options);
      assert.equal(new Set(q.options).size, 4, q.id);
    }
  }
});

test('all exam diagrams remain drawable after a paper is answered, saved and reopened', async () => {
  // The quiz renderer shares the same browser boot module as the interactive paper.
  globalThis.document = { getElementById: () => ({}) };
  globalThis.localStorage = { getItem: () => null };
  const { figureChoice, figureStem } = await import('../ui/figures.js');
  const pools = poolsFor(questions, () => '判断推理', 'original');
  const state = { attempts: [] };
  const paper = startPaper(state, pools, { 判断推理: questions.length }, { id: 'diagrams', now: 0 });
  const original = new Map(questions.map((q) => [q.id, q]));
  for (const [pos, key] of paper.items.entries()) {
    const q = state.papers.questions[key];
    assert.ok(diagramMap.has(q.id), q.id);
    setChoice(state.papers, paper, pos, q.answer);
  }
  finishPaper(state, paper.id, 1000, '2026-12-02');
  const saved = JSON.parse(JSON.stringify(state.papers));
  validatePapers(saved);
  for (const key of saved.exams[0].items) {
    const q = saved.questions[key];
    assert.match(figureStem(q), /<svg[^>]*role="img"/, q.id);
    assert.equal(figureStem(q), figureStem(original.get(q.id)), q.id);
    const rendered = q.options.map((_, i) => figureChoice(q, i));
    assert.equal(new Set(rendered).size, 4, q.id);
    assert.ok(
      rendered.every((html) => html.includes('<svg') && !/NaN|undefined/.test(html)),
      q.id,
    );
  }
});
