import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { essays } from '../data/catalog.js';
import { scoreRubric, validateScoredReview } from '../lib/api-review.js';
import { createState, exportBackup, parseBackup, recordEssay } from '../lib/planner.js';
import { createAppServer } from '../server.js';
import { readReviewConfig } from '../server/review.js';
const task = essays.find((t) => t.type === '文章写作'),
  answer = task.reference;
function sample(task, answer, high = true) {
  return {
    verdict: high ? '切题且材料联系充分' : '未建立中心论点',
    summary: high ? '材料细节与论点对应，可以进一步压缩重复表述。' : '答卷未展开可核对的材料论证。',
    dimensions: scoreRubric(task).map((d) => ({
      id: d.id,
      score: high ? d.maxScore : 0,
      judgment: high ? '答卷提供了可核对的具体表述。' : '没有相关原句。',
      quote: high ? answer.slice(0, 12) : '',
      materials: [1],
    })),
    revisions: high
      ? [
          {
            material: 1,
            quote: answer.slice(0, 12),
            advice: '压缩重复背景。',
            rewrite: '直接说明材料中的具体矛盾。',
          },
        ]
      : [],
    missing: high ? [] : [{ material: 1, point: '补充问题的具体表现及原因。' }],
  };
}
async function listen(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(
    () =>
      new Promise((r) => {
        server.close(r);
        server.closeAllConnections();
      }),
  );
  return 'http://127.0.0.1:' + server.address().port;
}

test('task-specific scoring caps exactly exhaust each question maximum and emphasize the relevant writing skill', () => {
  const patterns = new Set();
  for (const t of essays) {
    const rubric = scoreRubric(t);
    assert.deepEqual(
      rubric.map((d) => d.id),
      ['relevance', 'material', 'logic', 'expression'],
    );
    assert.equal(
      rubric.reduce((sum, d) => sum + d.maxScore, 0),
      t.maxScore,
    );
    assert.ok(rubric.every((d) => Number.isInteger(d.maxScore) && d.maxScore > 0 && d.criterion));
    patterns.add(rubric.map((d) => d.maxScore).join(','));
  }
  assert.equal(patterns.size, 5);
});

test('server computes totals and rejects inconsistent, missing, duplicated, fabricated or out-of-range evidence', () => {
  const valid = sample(task, answer);
  const graded = validateScoredReview(valid, task, answer);
  assert.equal(graded.score, task.maxScore);
  assert.equal(graded.version, 2);
  assert.deepEqual(validateScoredReview(graded, task, answer), graded);
  for (const change of [
    (d) => d.dimensions.pop(),
    (d) => (d.dimensions[0].id = 'logic'),
    (d) => (d.dimensions[0].score += 1),
    (d) => (d.dimensions[0].score = -1),
    (d) => (d.dimensions[0].score = 0.5),
    (d) => (d.dimensions[0].score = '1'),
    (d) => (d.dimensions[0].quote = ''),
    (d) => (d.dimensions[0].quote = '从未写过的句子。'),
    (d) => (d.dimensions[0].materials = [0]),
    (d) => (d.dimensions[1].materials = []),
    (d) => (d.dimensions[1].materials = [1, 1]),
    (d) => (d.dimensions[0].maxScore = 500),
    (d) => (d.score = 999),
    (d) => (d.maxScore = 999),
    (d) => (d.revisions[0].material = 999),
    (d) => (d.revisions[0].quote = '虚构引文'),
    (d) => (d.missing = [{ material: 999, point: '随便写' }]),
    (d) => (d.verdict = ''),
  ]) {
    const value = structuredClone(valid);
    change(value);
    assert.throws(() => validateScoredReview(value, task, answer));
  }
  const empty = validateScoredReview(sample(task, '完全不相关。', false), task, '完全不相关。');
  assert.equal(empty.score, 0);
  assert.ok(empty.dimensions.every((d) => d.quote === ''));
});

test('Anthropic uses the configured gateway and authentication; only the confirmed submitted version travels, and its scores persist with history', async (t) => {
  for (const auth of ['bearer', 'api-key']) {
    let count = 0;
    const upstream = await listen(
      t,
      createServer(async (req, res) => {
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const body = JSON.parse(raw),
          ctx = JSON.parse(body.messages[0].content);
        count++;
        assert.equal(req.url, '/gateway/v1/8686/v1/messages');
        assert.equal(req.headers['anthropic-version'], '2023-06-01');
        assert.equal(
          req.headers[auth === 'bearer' ? 'authorization' : 'x-api-key'],
          auth === 'bearer' ? 'Bearer test-only' : 'test-only',
        );
        assert.equal(body.model, 'mock');
        assert.ok(body.system.includes('四维'));
        assert.deepEqual(ctx.scoreRubric, scoreRubric(task));
        assert.equal(ctx.maxScore, task.maxScore);
        assert.deepEqual(
          ctx.materials.map((m) => m.text),
          task.materials,
        );
        res.end(
          JSON.stringify({
            content: [
              { type: 'thinking', thinking: 'private' },
              { type: 'text', text: JSON.stringify(sample(task, ctx.answer, ctx.answer === answer)) },
            ],
          }),
        );
      }),
    );
    const env = {
      REVIEW_PROTOCOL: 'anthropic',
      REVIEW_AUTH_MODE: auth,
      REVIEW_MODEL: 'mock',
      REVIEW_BASE_URL: upstream + '/gateway/v1/8686',
      REVIEW_API_KEY: 'test-only',
    };
    const base = await listen(t, createAppServer({ env }));
    assert.match(readReviewConfig(env).url, /\/v1\/8686\/v1\/messages$/);
    assert.match(await (await fetch(base)).text(), /name="review-service"/);
    assert.equal(count, 0);
    const state = createState();
    for (const text of [answer, '完全不相关。']) {
      const row = recordEssay(state, { day: '2026-11-27', essayId: task.id, text });
      const response = await fetch(base + '/api/review', {
        method: 'POST',
        headers: { Origin: base, 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, text, score: 99, materials: ['伪造的材料'] }),
      });
      assert.equal(response.status, 200);
      row.semanticReview = await response.json();
      assert.equal(row.semanticReview.score, text === answer ? task.maxScore : 0);
      assert.equal(row.semanticReview.dimensions.length, 4);
    }
    assert.equal(count, 2);
    const restored = parseBackup(exportBackup(state));
    assert.deepEqual(restored.essayAttempts, state.essayAttempts);
  }
});
