import { regionalDrillPapers } from '../data/regional-drills.js';

const editions = new Map(regionalDrillPapers.map((p) => [p.paperId, p]));
let database, activeDoc;
async function db() {
  if (!database)
    database = new Promise((ok, fail) => {
      const request = indexedDB.open('yanxi-original-pdfs', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('pdfs');
      request.onsuccess = () => ok(request.result);
      request.onerror = () => fail(request.error);
    });
  return database;
}
async function cache(hash, value) {
  const store = await db();
  return new Promise((ok, fail) => {
    const tx = store.transaction('pdfs', value ? 'readwrite' : 'readonly'),
      s = tx.objectStore('pdfs');
    const request = value ? s.put(value, hash) : s.get(hash);
    tx.oncomplete = () => ok(request.result);
    tx.onerror = () => fail(tx.error);
    tx.onabort = () => fail(tx.error);
  });
}
const assetRoot = () =>
  new URL(
    location.protocol === 'file:' ? 'https://stepuuu.github.io/gongkao-lianxi/pdf/' : './pdf/',
    document.baseURI,
  );
async function documentFor(edition, bytes) {
  if (activeDoc?.hash === edition.sha256) return activeDoc.doc;
  const root = assetRoot();
  const lib = await import(new URL('pdf.min.mjs', root).href);
  lib.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', root).href;
  const doc = await lib.getDocument({
    data: new Uint8Array(bytes.slice(0)),
    isEvalSupported: false,
    useSystemFonts: true,
    cMapUrl: new URL('cmaps/', root).href,
    cMapPacked: true,
  }).promise;
  activeDoc?.doc.destroy().catch(() => {});
  activeDoc = { hash: edition.sha256, doc };
  return doc;
}
const physicalPage = (url) => Number(new URL(url).hash.match(/page=(\d+)/)?.[1] || 1);
async function renderSlice(doc, n, questionNo, out, { full = false, continuation = false } = {}) {
  const page = await doc.getPage(n),
    vp = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const labels = [];
  for (const it of content.items) {
    if (!it.str) continue;
    const m = it.str.trim().match(/^(\d{1,3})\s*[.．、](?!\d)/u);
    if (!m) continue;
    const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
    if (x < vp.width * 0.32) labels.push({ num: Number(m[1]), y: y - Math.abs(it.height || 12) * 1.4 });
  }
  const begin = labels.find((it) => it.num === questionNo);
  const top = full || continuation || !begin ? 0 : Math.max(0, begin.y);
  const following = labels.find((it) => it.num === questionNo + 1 && (continuation || it.y > top + 4));
  const end =
    full || (!begin && !continuation) || !following ? vp.height : Math.min(vp.height, following.y - 1);
  const scale = Math.min(2.3, 1250 / vp.width),
    canvas = document.createElement('canvas');
  canvas.width = Math.ceil(vp.width * scale);
  canvas.height = Math.max(2, Math.ceil((end - top) * scale));
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '原卷第 ' + n + ' 页' + (begin ? '，第 ' + questionNo + ' 题' : ''));
  canvas.style.cssText = 'display:block;width:100%;height:auto;background:white';
  await page.render({
    canvasContext: canvas.getContext('2d'),
    viewport: page.getViewport({ scale }),
    transform: [1, 0, 0, 1, 0, -top * scale],
  }).promise;
  if (out.isConnected) out.append(canvas);
  const lines = content.items
    .filter(
      (i) =>
        i.str &&
        vp.convertToViewportPoint(i.transform[4], i.transform[5])[1] >= top &&
        vp.convertToViewportPoint(i.transform[4], i.transform[5])[1] < end,
    )
    .map((i) => i.str)
    .join(' ');
  return { lines };
}
export function bindOriginal(q, next, card) {
  const edition = editions.get(q.paperId);
  if (!edition) return;
  const wrap = document.createElement('section');
  wrap.className = 'previous';
  wrap.innerHTML =
    '<h3>直接显示本题</h3><p class="sub">载入一次原卷后，本卷后续题可直接在这里阅读和选择答案。也可以导入从发布方下载的同版 PDF，文件只保存在这个浏览器。</p><div class="actions"><button class="btn" data-load>载入原卷并显示本题</button><label class="outline">导入本机 PDF<input type="file" accept="application/pdf,.pdf" data-file class="visually-hidden"></label></div><p class="sub" data-status role="status"></p><div data-page></div>';
  card.querySelector('.qclock').before(wrap);
  const load = wrap.querySelector('[data-load]'),
    file = wrap.querySelector('input'),
    status = wrap.querySelector('[data-status]'),
    out = wrap.querySelector('[data-page]');
  let generation = 0;
  async function show(mode, localFile) {
    const token = ++generation;
    let cacheFailed = false;
    try {
      let bytes, doc;
      if (mode === 'auto' && activeDoc?.hash === edition.sha256) doc = activeDoc.doc;
      if (!doc) {
        if (mode === 'auto') bytes = await cache(edition.sha256).catch(() => null);
        if (mode === 'auto' && !bytes) return;
        if (token !== generation || !wrap.isConnected) return;
        load.disabled = true;
        file.disabled = true;
        status.textContent = '正在载入并核对原卷版本…';
        if (mode === 'file') {
          if (!localFile || localFile.size > 110 * 1024 * 1024) throw Error('请选择小于 110 MB 的 PDF');
          bytes = await localFile.arrayBuffer();
        }
        if (mode === 'online') {
          const r = await fetch(edition.url, {
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.timeout(80000),
          });
          if (!r.ok) throw Error();
          bytes = await r.arrayBuffer();
        }
        if (mode !== 'auto') {
          const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) =>
            b.toString(16).padStart(2, '0'),
          ).join('');
          if (actual !== edition.sha256) throw Error('文件与本卷核验版本不同，请使用上方的原卷文件。');
          try {
            await cache(edition.sha256, bytes);
          } catch {
            cacheFailed = true;
          }
        }
        if (token !== generation || !wrap.isConnected) return;
        doc = await documentFor(edition, bytes);
      }
      if (token !== generation || !wrap.isConnected) return;
      out.replaceChildren();
      const n = physicalPage(q.pageUrl);
      const first = await renderSlice(doc, n, q.questionNo, out);
      if (next && physicalPage(next.pageUrl) > n && n < doc.numPages) {
        const more = document.createElement('details');
        more.innerHTML = '<summary>展开下一页（跨页题或选项）</summary>';
        out.append(more);
        more.ontoggle = () => {
          if (more.open && !more.dataset.loaded) {
            more.dataset.loaded = '1';
            renderSlice(doc, n + 1, q.questionNo, more, { continuation: true }).catch(() => {
              more.append('请用原卷链接查看续页。');
            });
          }
        };
      }
      if (q.materialUrl && physicalPage(q.materialUrl) !== n) {
        const m = document.createElement('details');
        m.innerHTML = '<summary>在本页阅读共用材料</summary>';
        out.prepend(m);
        m.ontoggle = () => {
          if (m.open && !m.dataset.loaded) {
            m.dataset.loaded = '1';
            (async () => {
              for (
                let k = physicalPage(q.materialUrl);
                k < n && k <= physicalPage(q.materialUrl) + 3;
                k++
              )
                await renderSlice(doc, k, q.questionNo, m, { full: true });
            })().catch(() => m.append('请用原卷链接打开完整材料。'));
          }
        };
      }
      if (first.lines) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = '显示本题可选文字';
        const text = document.createElement('p');
        text.className = 'prose';
        text.textContent = first.lines;
        details.append(summary, text);
        out.append(details);
      }
      status.textContent = cacheFailed
        ? '已载入本题；当前设备存储不足，重新打开后可能需要再导入。'
        : '已载入第 ' + q.questionNo + ' 题原版图文。';
      load.hidden = true;
    } catch (e) {
      if (token === generation && wrap.isConnected)
        status.textContent =
          e?.message?.startsWith('文件与') || e?.message?.startsWith('请选择')
            ? e.message
            : '此设备未能直接读取源文件。可打开原卷下载后导入，或用原卷页作答。';
    } finally {
      if (token === generation) {
        load.disabled = false;
        file.disabled = false;
      }
    }
  }
  load.onclick = () => show('online');
  file.onchange = () => show('file', file.files?.[0]);
  show('auto');
}
