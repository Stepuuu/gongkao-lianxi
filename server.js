import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { handleDeck, readDeckConfig } from './server/deck.js';
import { essays } from './data/catalog.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { handleReview, readReviewConfig, sendJson } from './server/review.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const contentTypes = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
};

const require = createRequire(import.meta.url);
const samples = new Set(
  essays.filter((task) => task.type === '文章写作').map((task) => '/examples/' + task.id + '.pptx'),
);
contentTypes.webp = 'image/webp';
contentTypes.pptx = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
async function serveStatic(req, res, config, deckConfig) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return sendJson(res, 405, { error: '此资源仅支持读取。' });
  }
  const pathname = req.url.split('?')[0];
  const file = pathname === '/' ? '/index.html' : pathname;
  const isPageAsset = ['/index.html', '/styles.css', '/app.js'].includes(file);
  const isModuleAsset = /^\/(data|lib|ui)\/(?:[\w-]+\/)*[\w-]+\.(?:js|css|json)$/.test(file);
  const isPdfAsset = /^\/pdf\/(pdf(?:\.worker)?\.min\.mjs|cmaps\/[\w-]+\.bcmap)$/.test(file);
  const isExamMedia = /^\/exam-media\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.webp$/.test(file);
  const isPptxRuntime = file === '/vendor/pptxgen.bundle.js';
  if (!isPageAsset && !isModuleAsset && !isPdfAsset && !isPptxRuntime && !isExamMedia && !samples.has(file))
    return sendJson(res, 404, { error: '资源不存在。' });
  const filename = isPptxRuntime
    ? resolve(dirname(require.resolve('pptxgenjs')), 'pptxgen.bundle.js')
    : resolve(root, samples.has(file) || isPdfAsset || isExamMedia ? 'docs' : '.', '.' + file);
  try {
    if ((await realpath(filename)) !== filename) return sendJson(res, 404, { error: '资源不存在。' });
    let contents = await readFile(filename);
    if (file === '/index.html') {
      const tags = [
        '<meta name="archive-media-root" content="./exam-media/">',
        '<meta name="pptx-library" content="./vendor/pptxgen.bundle.js">',
        config ? '<meta name="review-service" content="./api/review">' : '',
        deckConfig ? '<meta name="deck-service" content="./api/deck">' : '',
      ]
        .filter(Boolean)
        .join('\n');
      contents = Buffer.from(contents.toString('utf8').replace('</head>', tags + '\n</head>'));
    }
    res.writeHead(200, {
      'Content-Type': isExamMedia ? contentTypes.webp : isPdfAsset
        ? file.endsWith('.mjs')
          ? 'text/javascript; charset=utf-8'
          : 'application/octet-stream'
        : contentTypes[file.split('.').at(-1)] + '; charset=utf-8',
      'Content-Length': contents.length,
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : contents);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    sendJson(res, 404, { error: '资源不存在。' });
  }
}

export function createAppServer({
  env = process.env,
  timeoutMs,
  deckTimeoutMs = timeoutMs ?? 90_000,
} = {}) {
  const config = readReviewConfig(env);
  const deckConfig = readDeckConfig(env);
  return createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (req.url.split('?')[0] === '/api/review')
        await handleReview(req, res, config, timeoutMs ?? 90_000);
      else if (req.url.split('?')[0] === '/api/deck')
        await handleDeck(req, res, deckConfig, deckTimeoutMs);
      else await serveStatic(req, res, config, deckConfig);
    } catch {
      if (!res.headersSent) sendJson(res, 500, { error: '暂时无法完成请求。' });
      else res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 4173);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT 必须是有效的端口号。');
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log('砚习已启动 http://127.0.0.1:' + server.address().port);
  });
}
