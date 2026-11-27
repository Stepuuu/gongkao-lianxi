import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { essays } from '../data/catalog.js';
import { readDeckConfig, validateLesson } from '../server/deck.js';
import { createAppServer } from '../server.js';
import { createLessonPptx, offlineLesson } from '../lib/deck-pptx.js';
const Zip = createRequire(import.meta.resolve('pptxgenjs'))('jszip');
const task = essays[0];
const clause = task.materials[0].slice(0, 16);
const lesson = {
  evidence: [{ material: 1, quote: clause, reading: '走访能具体定位服务对象的需求。' }],
  outline: [
    { label: '发现需求', text: '先说明走访与试菜。' },
    { label: '改善交付', text: '再写出备料和送餐的做法。' },
  ],
  example: { title: '助餐服务', paragraph: '厨房先问老人需要什么，再调整菜品。' },
  revisions: [
    { quote: '调整菜品', advice: '用具体品种说明怎样调整。', rewrite: '提供软烂菜和小份饭。' },
  ],
};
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
function post(base, data, more = {}) {
  return fetch(base + '/api/deck', {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json', ...more },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  });
}
function config(base, protocol = 'openai') {
  return {
    REVIEW_BASE_URL: base,
    REVIEW_MODEL: 'test-model',
    REVIEW_API_KEY: 'test-server-only',
    REVIEW_PROTOCOL: protocol,
  };
}

test('model configuration preserves gateway prefixes and permits only HTTPS or local HTTP', () => {
  assert.equal(
    readDeckConfig(config('https://provider.example/gateway/v1/8686', 'anthropic')).url,
    'https://provider.example/gateway/v1/8686/v1/messages',
  );
  assert.equal(
    readDeckConfig(config('https://provider.example/v1/')).url,
    'https://provider.example/v1/chat/completions',
  );
  for (const url of [
    'http://provider.example/v1',
    'https://u@provider.example/v1',
    'https://provider.example/v1?x=secret',
    'file:///tmp/x',
  ])
    assert.equal(readDeckConfig(config(url)), null);
});

test('both model protocols generate task-grounded editable lessons without exposing upstream credentials', async (t) => {
  for (const protocol of ['openai', 'anthropic']) {
    const requests = [];
    const upstream = await listen(
      t,
      createServer(async (req, res) => {
        let raw = '';
        for await (const chunk of req) raw += chunk;
        requests.push({ url: req.url, headers: req.headers, body: JSON.parse(raw) });
        res.end(
          JSON.stringify(
            protocol === 'anthropic'
              ? {
                  content: [
                    { type: 'thinking', thinking: 'private' },
                    { type: 'text', text: JSON.stringify(lesson) },
                  ],
                }
              : { choices: [{ message: { content: JSON.stringify(lesson) } }] },
          ),
        );
      }),
    );
    const base = await listen(t, createAppServer({ env: config(upstream + '/gate', protocol) }));
    const page = await (await fetch(base)).text();
    assert.match(page, /name="deck-service"/);
    assert.doesNotMatch(page, /test-server-only|test-model/);
    assert.equal(requests.length, 0);
    const response = await post(base, { taskId: task.id, text: '', materials: ['ignored'] });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).lesson, lesson);
    const [request] = requests;
    assert.equal(
      request.url,
      protocol === 'anthropic' ? '/gate/v1/messages' : '/gate/v1/chat/completions',
    );
    assert.equal(request.headers.authorization, 'Bearer test-server-only');
    const context = JSON.parse(request.body.messages.at(-1).content);
    assert.deepEqual(
      context.materials.map((m) => m.text),
      task.materials,
    );
    assert.equal(context.answer, '');
    if (protocol === 'anthropic') {
      assert.equal(request.headers['anthropic-version'], '2023-06-01');
      assert.ok(request.body.system);
    }
  }
});

test('opt-in endpoint rejects bad inputs, third-party origins, missing service and unsafe quotations', async (t) => {
  const off = await listen(t, createAppServer({ env: {} }));
  assert.equal((await post(off, { taskId: task.id })).status, 503);
  assert.doesNotMatch(await (await fetch(off)).text(), /name="deck-service"/);
  assert.equal((await fetch(off + '/vendor/pptxgen.bundle.js', { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(off + '/api/deck')).status, 405);
  const base = await listen(t, createAppServer({ env: config('http://127.0.0.1:1/v1') }));
  assert.equal(
    (await post(base, { taskId: task.id }, { Origin: 'https://unrelated.example' })).status,
    403,
  );
  for (const data of [
    { taskId: 'absent' },
    { taskId: task.id, text: null },
    { taskId: task.id, text: '文'.repeat(6001) },
    'bad json',
  ])
    assert.equal((await post(base, data)).status, 400);
  assert.equal((await post(base, 'x'.repeat(40000))).status, 413);
  assert.equal((await post(base, {}, { 'Content-Type': 'text/plain' })).status, 415);
  assert.throws(() =>
    validateLesson({ ...lesson, evidence: [{ ...lesson.evidence[0], quote: '伪造的引文' }] }, task),
  );
  assert.throws(() => validateLesson(lesson, task, '这里是一个完全不同的答卷。'));
});

test('a stalled upstream fails within the time limit and returns a generic message', async (t) => {
  const upstream = await listen(
    t,
    createServer((req, res) => {
      res.writeHead(200);
      res.write('{"secret":"upstream-private-data');
    }),
  );
  const base = await listen(t, createAppServer({ env: config(upstream), timeoutMs: 70 }));
  const response = await post(base, { taskId: task.id });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /upstream|test-server-only/);
});

test('original exercises yield complete offline lessons and AI exports contain separate native PowerPoint text shapes', async () => {
  for (const e of essays) {
    const local = offlineLesson(e);
    assert.equal(local.outline.length, e.rubric.length);
    assert.ok(local.example.paragraph.length);
    assert.ok(local.evidence.every((i) => e.materials[i.material - 1].includes(i.quote)));
  }
  const bytes = await createLessonPptx(task, lesson);
  assert.ok(bytes instanceof Uint8Array);
  const zip = await Zip.loadAsync(bytes);
  assert.ok(zip.file('ppt/presentation.xml'));
  const files = zip.file(/^ppt\/slides\/slide\d+\.xml$/);
  assert.ok(files.length >= 5);
  const slides = await Promise.all(files.map((f) => f.async('string')));
  const text = slides.join('');
  for (const s of [task.title, clause, '作答提纲', '段落示例', '句子修改', lesson.revisions[0].rewrite])
    assert.ok(text.includes(s), s);
  assert.ok(slides.every((s) => s.includes('<p:sp>') && s.includes('<a:t>')));
  assert.ok(!text.includes('<p:pic>'));
});
