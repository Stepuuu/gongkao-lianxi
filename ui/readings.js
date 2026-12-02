import { readings, recentReadings, recommendedReading } from '../data/readings.js';
import { dayKey, emap, esc, heading, link, main, uri } from './core.js';

function articleCard(article, open = false) {
  const essay = emap.get(article.essayId);
  const inputId = 'rewrite-' + article.id;
  return `<article data-reading-theme="${esc(article.theme)}" data-reading-publication="${esc(article.publication)}" data-reading-date="${esc(article.date)}"><div class="panel">
    <div class="eyebrow">${esc(article.theme)} · ${esc(article.publication)} · ${esc(article.column)}</div>
    ${open ? '' : '<h2>' + link('#readings/' + uri(article.id), article.title, 'textlink') + '</h2>'}
    <p class="sub">${esc(article.author)} · 原文发表于 <time datetime="${esc(article.date)}">${esc(article.date)}</time>
      · <a class="textlink" href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">阅读原文 ↗</a></p>
    <details class="previous"${open ? ' open' : ''}><summary>${esc(article.question)}</summary>
      <p class="sub">以下解读与练笔由砚习独立整理。</p>
      <h3>作者怎样展开</h3><p class="prose">${esc(article.structure)}</p>
      <h3>哪条证据支持哪句话</h3><p class="prose">${esc(article.evidence)}</p>
      <h3>迁移到申论</h3><p class="prose">${esc(article.transfer)}</p>
      <label class="field-label" for="${esc(inputId)}">改写练习</label><p class="prose" id="${esc(inputId)}-prompt">${esc(article.exercise)}</p>
      <textarea class="answer" rows="3" id="${esc(inputId)}" aria-describedby="${esc(inputId)}-prompt" placeholder="在此试写。离开本页后清空。"></textarea>
      <details class="previous"><summary>对照一种写法</summary><p class="prose">${esc(article.example)}</p></details>
      ${essay ? '<div class="actions">' + link('#essay/' + uri(essay.id), '练笔 · ' + essay.title) + '</div>' : ''}
    </details>
  </div></article>`;
}

export function readingsPage(id = '') {
  const article = readings.find(item => item.id === id);
  if (article) {
    main.innerHTML = link('#readings', '← 全部精读文章', 'back') +
      heading(article.title) + articleCard(article, true);
    return;
  }
  const themes = [...new Set(readings.map(item => item.theme))];
  const publications = [...new Set(readings.map(item => item.publication))];
  const today = dayKey();
  const recommended = recommendedReading(today);
  main.innerHTML = heading('人民日报与优秀文章精读', '读原文，拆解论证，再依据申论材料练习表达。文章按发表日期排列。') +
    (recommended ? `<section class="panel previous"><span class="eyebrow">今日推荐 · ${esc(today)}</span>
      <h2>${link('#readings/' + uri(recommended.id), recommended.title, 'textlink')}</h2>
      <p class="sub">${esc(recommended.publication)} · ${esc(recommended.column)} · 原文发表于 ${esc(recommended.date)}</p>
      <p class="prose">${esc(recommended.question)}</p>
      <div class="actions">${link('#readings/' + uri(recommended.id), '开始精读', 'btn')}</div></section>` : '') +
    '<div class="controls previous"><label>主题 <select id="reading-theme"><option value="">全部主题</option>' +
    themes.map(theme => '<option>' + esc(theme) + '</option>').join('') +
    '</select></label><label>来源 <select id="reading-publication"><option value="">全部来源</option>' +
    publications.map(publication => '<option>' + esc(publication) + '</option>').join('') +
    '</select></label><label>日期 <select id="reading-period"><option value="">全部日期</option><option value="recent">最近30天</option></select></label>' +
    '<span class="sub" id="reading-count" role="status"></span></div>' +
    '<div class="stack">' + recentReadings.map(item => articleCard(item)).join('') + '</div>';
  const theme = main.querySelector('#reading-theme');
  const publication = main.querySelector('#reading-publication');
  const period = main.querySelector('#reading-period');
  const count = main.querySelector('#reading-count');
  const cards = [...main.querySelectorAll('[data-reading-theme]')];
  const start = new Date(today + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - 30);
  const recentStart = start.toISOString().slice(0, 10);
  function showReadings() {
    let visible = 0;
    for (const card of cards) {
      card.hidden = Boolean(
        (theme.value && theme.value !== card.dataset.readingTheme) ||
        (publication.value && publication.value !== card.dataset.readingPublication) ||
        (period.value === 'recent' && (card.dataset.readingDate < recentStart || card.dataset.readingDate > today))
      );
      if (!card.hidden) visible++;
    }
    count.textContent = visible + ' 篇';
  }
  theme.onchange = publication.onchange = period.onchange = showReadings;
  showReadings();
}
