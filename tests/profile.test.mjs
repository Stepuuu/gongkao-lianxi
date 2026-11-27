import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { yjiaoEnvironment } from '../scripts/yjiao-profile.mjs';
test('reads the selected CC Switch profile without switching it or forwarding unrelated settings', async () => {
  const path = join(await mkdtemp(join(tmpdir(), 'yanxi-profile-')), 'models.json');
  const raw = JSON.stringify({
    defaultModel: 'elsewhere',
    models: {
      'yjiao-ds': {
        env: {
          ANTHROPIC_BASE_URL: 'https://example.test/gateway/v1/123',
          ANTHROPIC_MODEL: 'test[1m]',
          ANTHROPIC_AUTH_TOKEN: 'dummy',
          UNRELATED: 'private',
        },
      },
    },
  });
  await writeFile(path, raw);
  const e = await yjiaoEnvironment('yjiao-ds', path);
  assert.equal(e.REVIEW_PROTOCOL, 'anthropic');
  assert.equal(e.REVIEW_MODEL, 'test');
  assert.equal(e.REVIEW_API_KEY, 'dummy');
  assert.ok(!Object.hasOwn(e, 'UNRELATED'));
  assert.equal(await readFile(path, 'utf8'), raw);
  await assert.rejects(yjiaoEnvironment('other', path));
});
