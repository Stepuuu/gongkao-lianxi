import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pagesDigest } from '../scripts/build-pages.mjs';

test('the downloadable edition contains all application code and matches the current source', async () => {
  const html = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  const digest = html.match(/<meta name="source-digest" content="([0-9a-f]+)">/);
  assert.equal(digest?.[1], await pagesDigest(), '运行 npm ci 和 npm run build:pages 以更新发布版');
  assert.match(html, /<meta name="offline-edition" content="self-contained">/);
  assert.match(html, /<script>[^<]/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+rel="stylesheet"/);
});
