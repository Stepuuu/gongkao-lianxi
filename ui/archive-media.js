import { isMediaFile, validOriginalMedia } from '../lib/original-media.js';
import { esc } from './core.js';

const publishedRoot = 'https://stepuuu.github.io/gongkao-lianxi/exam-media/';

export function mediaUrls(filename, context) {
  if (!isMediaFile(filename)) return null;
  const href = context?.href ?? globalThis.location?.href ?? 'https://stepuuu.github.io/gongkao-lianxi/';
  const bundled = context?.bundled ?? Boolean(globalThis.document?.querySelector?.('meta[name="offline-edition"]'));
  const current = new URL(href);
  const localFile = current.protocol === 'file:';
  const directory = bundled || localFile ? './exam-media/' : './docs/exam-media/';
  // The optional Node server maps the public media path to docs/exam-media.
  const server = context?.server ?? Boolean(globalThis.document?.querySelector?.('meta[name="archive-media-root"]'));
  return {
    primary: new URL((server ? './exam-media/' : directory) + filename, current).href,
    fallback: localFile ? publishedRoot + filename : null,
  };
}

export const hasOriginalMedia = (q) => validOriginalMedia(q.originalMedia);

function sourceLink(q, solution) {
  const href = solution ? q.keyUrl || q.sourceUrl : q.sourceUrl;
  if (!/^https?:\/\//.test(href || '')) return '';
  return '<a class="textlink" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
    (solution ? '核对原卷答案与解析' : '打开完整原卷') + ' ↗</a>';
}

function images(files, label, solution = false) {
  return files.map((filename, index) => {
    const urls = mediaUrls(filename);
    if (!urls) return '';
    const description = label + (files.length > 1 ? ' · 第 ' + (index + 1) + ' 幅' : '');
    return '<figure class="archive-image"><div class="archive-image-view" tabindex="0" role="region" aria-label="' + esc(description) + '"><a href="' + esc(urls.primary) +
      '" target="_blank" rel="noopener noreferrer" aria-label="放大' + esc(description) + '">' +
      '<img src="' + esc(urls.primary) + '" alt="' + esc(description) +
      '" decoding="async"' + (solution ? ' loading="lazy"' : '') +
      (urls.fallback ? ' data-media-fallback="' + esc(urls.fallback) + '"' : '') + '></a></div>' +
      '<figcaption>' + esc(description) + ' · <button type="button" class="textlink" data-media-zoom aria-expanded="false">放大阅读</button></figcaption>' +
      '<p class="archive-image-error" hidden>图片暂时无法载入。可联网后重试，或通过下方链接核对完整原卷。</p></figure>';
  }).join('');
}

export function archiveQuestion(q) {
  if (!hasOriginalMedia(q)) return '';
  const media = q.originalMedia;
  const material = media.materialImages?.length
    ? '<section class="archive-shared"><h3>给定材料</h3>' + images(media.materialImages, '原卷材料') + '</section>' : '';
  const offline = globalThis.location?.protocol === 'file:'
    ? '<p class="sub">原卷图文可连同 exam-media 文件夹保存到本机；缺少本机图片时将尝试加载在线图文。</p>' : '';
  return '<div class="archive-media" data-original-question>' + material +
    '<section class="archive-prompt"><h3>原题</h3>' + images(media.questionImages, '原卷第 ' +
    (q.questionNo || '') + ' 题') + '</section>' + offline +
    '<div class="actions">' + sourceLink(q, false) + '</div></div>';
}

export function archiveSolution(q) {
  if (!hasOriginalMedia(q)) return '';
  return '<section class="archive-media archive-solution" data-original-solution><h4>原卷答案与解析</h4>' +
    images(q.originalMedia.solutionImages, '原卷解析', true) +
    '<div class="actions">' + sourceLink(q, true) + '</div></section>';
}

export function bindArchiveMedia(root) {
  for (const button of root.querySelectorAll?.('[data-media-zoom]') || []) {
    button.onclick = () => {
      const expanded = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(expanded));
      const figure = button.closest('figure');
      figure.toggleAttribute('data-zoomed', expanded);
      button.textContent = expanded ? '适应宽度' : '放大阅读';
      if (expanded) figure.querySelector('.archive-image-view').focus({ preventScroll: true });
    };
  }
  for (const image of root.querySelectorAll?.('.archive-image img') || []) {
    if (image.dataset.mediaBound) continue;
    image.dataset.mediaBound = 'true';
    const unavailable = () => {
      if (image.dataset.mediaFallback) {
        const fallback = image.dataset.mediaFallback;
        delete image.dataset.mediaFallback;
        image.closest('a').href = fallback;
        image.src = fallback;
        return;
      }
      image.closest('a').hidden = true;
      image.closest('figure').querySelector('.archive-image-error').hidden = false;
    };
    image.addEventListener('error', unavailable);
    if (image.complete && image.naturalWidth === 0) unavailable();
  }
}
