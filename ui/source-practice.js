import { verbalPast } from '../data/verbal-past.js';
import { main, state, persist, esc, uri, heading, link, back, dayKey } from './core.js';
import { formatTime } from './practice-clock.js';
export function sourceListPanel(topicId) {
  const drills = verbalPast.filter((d) => !topicId || d.topicId === topicId);
  if (!drills.length) return '';
  return (
    '<section class="panel"><h2>言语真题 · 对卷作答</h2><p class="sub">在原卷页读题，在这里选择答案、查看解题依据。</p>' +
    drills
      .map(
        (d) =>
          '<a class="row" href="#source/' +
          uri(d.id) +
          '"><div>' +
          esc(d.year) +
          ' 年 ' +
          esc(d.title) +
          ' · 第 ' +
          esc(d.questionNo) +
          ' 题</div><span>→</span></a>',
      )
      .join('') +
    '</section>'
  );
}
export function sourcePractice(id) {
  const q = verbalPast.find((d) => d.id === id);
  if (!q) {
    main.innerHTML = link('#archive', '回到历年试卷');
    return;
  }
  const past = (state.sourceDrills || []).filter((x) => x.id === id);
  main.innerHTML =
    back('#archive', '历年试卷') +
    heading(q.year + ' 年 ' + q.title, '对卷作答 · 第 ' + q.questionNo + ' 题') +
    '<section class="panel"><a class="btn" rel="noopener noreferrer" target="_blank" href="' +
    esc(q.pageUrl) +
    '">打开原卷题目 ↗</a><p class="sub previous">PDF 阅读器会定位到题目所在页。读完题干和四个选项，再回到这里作答。</p><div class="qclock inline"><span>本题用时 <time>00:00</time></span><button class="light-btn" type="button">暂停计时</button></div><div class="inline" id="source-choices">' +
    [...'ABCD']
      .map((k, i) => '<button class="outline" data-source-choice="' + i + '">选 ' + k + '</button>')
      .join('') +
    '</div><p class="sub">' +
    (past.length ? '历史作答 ' + past.length + ' 次，最近一次用时 ' + formatTime(past.at(-1).ms) : '') +
    '</p><div aria-live="polite" id="source-feedback"></div></section>';
  // The source PDF opens in another tab; the paper-reading interval counts toward the elapsed time.
  const start = Date.now();
  let pausedAt = null,
    pausedMs = 0;
  const clock = main.querySelector('.qclock time'),
    toggle = main.querySelector('.qclock button');
  const elapsed = () => Math.max(0, (pausedAt ?? Date.now()) - start - pausedMs);
  const timer = setInterval(() => {
    if (!clock.isConnected) clearInterval(timer);
    else clock.textContent = formatTime(elapsed());
  }, 250);
  toggle.onclick = () => {
    if (pausedAt !== null) {
      pausedMs += Date.now() - pausedAt;
      pausedAt = null;
    } else pausedAt = Date.now();
    toggle.textContent = pausedAt === null ? '暂停计时' : '继续计时';
  };
  main.querySelectorAll('[data-source-choice]').forEach(
    (b) =>
      (b.onclick = () => {
        const choice = Number(b.dataset.sourceChoice),
          ms = elapsed();
        (state.sourceDrills ??= []).push({ id, choice, ms, day: dayKey() });
        persist();
        clearInterval(timer);
        clock.textContent = formatTime(ms);
        toggle.disabled = true;
        main.querySelectorAll('[data-source-choice]').forEach((btn) => (btn.disabled = true));
        main.querySelector('#source-feedback').innerHTML =
          '<div class="feedback"><h3>' +
          (choice === q.answer ? '回答正确' : '正确答案 ' + 'ABCD'[q.answer]) +
          '</h3><p>' +
          esc(q.explanation) +
          '</p><a href="' +
          esc(q.keyUrl) +
          '" target="_blank" rel="noopener noreferrer">核对答案页 ↗</a></div>';
      }),
  );
}
