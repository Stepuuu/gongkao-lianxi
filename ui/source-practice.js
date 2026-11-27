import { bindOriginal } from './pdf-practice.js';
import { byRegionalId, paperItems } from './regional-bank.js';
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
  const q = verbalPast.find((d) => d.id === id) || byRegionalId.get(id);
  if (!q) {
    main.innerHTML = link('#archive', '回到历年试卷');
    return;
  }
  const qs = q.paperId ? paperItems(q.paperId) : verbalPast;
  const next = qs[qs.findIndex((it) => it.id === id) + 1];
  const past = (state.sourceDrills || []).filter((x) => x.id === id);
  main.innerHTML =
    (q.paperId ? back('#pastbank/' + uri(q.paperId), '本卷答题卡') : back('#archive', '历年试卷')) +
    heading(
      q.title.includes(String(q.year)) ? q.title : q.year + ' 年 ' + q.title,
      '对卷作答 · 第 ' + q.questionNo + ' 题' + (q.section ? ' · ' + q.section : ''),
    ) +
    '<section class="panel"><a class="btn" rel="noopener noreferrer" target="_blank" href="' +
    esc(q.pageUrl) +
    '">打开原卷题目 ↗</a>' +
    (q.materialUrl && q.materialUrl !== q.pageUrl
      ? '<a class="outline" target="_blank" rel="noopener noreferrer" href="' +
        esc(q.materialUrl) +
        '">查看本组材料 ↗</a>'
      : '') +
    '<p class="sub previous">PDF 阅读器会定位到题目所在页。读完题干和四个选项，再回到这里作答。</p><div class="qclock inline"><span>本题用时 <time>00:00</time></span><button class="light-btn" type="button">暂停计时</button></div><div class="inline" id="source-choices">' +
    [...'ABCD']
      .map((k, i) => '<button class="outline" data-source-choice="' + i + '">选 ' + k + '</button>')
      .join('') +
    '</div><p class="sub">' +
    (past.length ? '历史作答 ' + past.length + ' 次，最近一次用时 ' + formatTime(past.at(-1).ms) : '') +
    '</p><div aria-live="polite" id="source-feedback"></div></section>';
  // The source PDF opens in another tab; the paper-reading interval counts toward the elapsed time.
  const card = main.querySelector('.panel');
  bindOriginal(q, next, card);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'outline';
  button.textContent = '在本页展示原卷';
  card.querySelector('a').after(button);
  button.onclick = () => {
    const frame = document.createElement('iframe');
    frame.title = '原发布方试卷';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer';
    frame.src = q.pageUrl;
    frame.style.cssText = 'width:100%;height:60vh;border:1px solid #cad0c3;margin-top:12px';
    button.after(frame);
    button.remove();
  };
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
          esc(q.explanation || '可在原发布方的答案页，按题号核对答案与解析。') +
          '</p><a href="' +
          esc(q.keyUrl) +
          '" target="_blank" rel="noopener noreferrer">核对答案页 ↗</a><div class="actions">' +
          (next
            ? link('#source/' + uri(next.id), '下一道真题 →', 'btn')
            : q.paperId
              ? link('#pastbank/' + uri(q.paperId), '查看本卷成绩', 'btn')
              : '') +
          '</div></div>';
      }),
  );
}
