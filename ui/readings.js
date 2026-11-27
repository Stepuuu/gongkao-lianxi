import { readings } from '../data/readings.js';
import { emap, esc, heading, link, main, uri } from './core.js';

function articleCard(article) {
  const essay = emap.get(article.essayId);
  const inputId = 'rewrite-' + article.id;
  return `<article data-reading-theme="${esc(article.theme)}"><div class="panel">
    <div class="eyebrow">${esc(article.theme)} · ${esc(article.publication)} · ${esc(article.column)}</div>
    <h2>${esc(article.title)}</h2>
    <p class="sub">${esc(article.author)} · <time datetime="${esc(article.date)}">${esc(article.date)}</time>
      · <a class="textlink" href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">阅读原文 ↗</a></p>
    <details class="previous"><summary>${esc(article.question)}</summary>
      <h3>作者怎样展开</h3><p class="prose">${esc(article.structure)}</p>
      <h3>哪条证据支持哪句话</h3><p class="prose">${esc(article.evidence)}</p>
      <h3>用到这道申论题</h3><p class="prose">${esc(article.transfer)}</p>
      <label class="field-label" for="${esc(inputId)}">改写练习</label><p class="prose" id="${esc(inputId)}-prompt">${esc(article.exercise)}</p>
      <textarea class="answer" rows="3" id="${esc(inputId)}" aria-describedby="${esc(inputId)}-prompt" placeholder="在此试写。离开本页后清空。"></textarea>
      <details class="previous"><summary>对照一种写法</summary><p class="prose">${esc(article.example)}</p></details>
      <div class="actions">${link('#essay/' + uri(essay.id), '练笔 · ' + essay.title)}</div>
    </details>
  </div></article>`;
}

export function readingsPage() {
  const themes = [...new Set(readings.map(article => article.theme))];
  main.innerHTML = heading('申论精读', '读原文，看看作者用什么事实支撑判断，再用题目里的材料改写一段。') +
    '<div class="controls"><label for="reading-theme">按主题选读</label>' +
    '<select id="reading-theme"><option value="">全部主题</option>' +
    themes.map(theme => '<option>' + esc(theme) + '</option>').join('') +
    '</select><span class="sub" id="reading-count" role="status"></span></div>' +
    '<div class="stack">' + readings.map(articleCard).join('') + '</div>';
  const filter = main.querySelector('#reading-theme');
  const count = main.querySelector('#reading-count');
  const cards = [...main.querySelectorAll('[data-reading-theme]')];
  function showTheme() {
    let visible = 0;
    for (const card of cards) {
      card.hidden = Boolean(filter.value && filter.value !== card.dataset.readingTheme);
      if (!card.hidden) visible++;
    }
    count.textContent = visible + ' 篇';
  }
  filter.onchange = showTheme;
  showTheme();
}
