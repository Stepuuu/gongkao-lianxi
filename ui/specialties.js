import { regionalPapers } from '../data/regional-papers.js';
import { sourceListPanel } from './source-practice.js';
import { topics, topicIdFor } from '../data/topics.js';
import { pastPapers as originalPapers } from '../data/past-papers.js';
import { main, questions, esc, uri, heading, back, link, sourceList } from './core.js';

const sections = ['言语理解', '判断推理', '数量关系', '资料分析', '常识判断', '政治理论'];
export function originLabel(q) {
  if (q.origin === 'licensed') return 'LogiQA 中文开放题库';
  return q.origin === 'past'
    ? q.adapted
      ? '历年真题改述'
      : '历年真题'
    : q.origin === 'official-sample'
      ? '官方例题'
      : '原创模拟';
}
function detailUrl(id) {
  return '#topic/' + uri(id);
}
export function specialtyList() {
  main.innerHTML =
    heading('专项训练', '按考点选题。每个小类都可以先看方法，再开始练习。') +
    '<div class="inline">' +
    link('#papers', '按模块自主组卷', 'btn') +
    link('#archive', '下载历年试卷') +
    link('#methods', '查看原有方法卡') +
    '</div>' +
    '<div class="controls"><input type="search" id="topic-query" aria-label="查找小类" placeholder="搜索考点，如增长率、图形推理"><select id="topic-section" aria-label="选择模块"><option value="">全部模块</option>' +
    sections.map((s) => '<option>' + s + '</option>').join('') +
    '</select></div><div id="topic-results"></div>';
  const counts = new Map();
  for (const q of questions) {
    const id = topicIdFor(q);
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  function filter() {
    const keyword = main.querySelector('#topic-query').value.trim(),
      section = main.querySelector('#topic-section').value;
    const groups = sections
      .filter((s) => !section || section === s)
      .map((s) => {
        const subset = topics.filter(
          (t) =>
            t.section === s && (t.title + ' ' + t.section + ' ' + t.steps.join(' ')).includes(keyword),
        );
        if (!subset.length) return '';
        return (
          '<section><div class="section-title"><h2>' +
          s +
          '</h2></div><div class="cards">' +
          subset
            .map(
              (t) =>
                '<a class="card compact" href="' +
                detailUrl(t.id) +
                '"><h3>' +
                esc(t.title) +
                '</h3><div class="card-foot"><span>' +
                (counts.get(t.id) || 0) +
                ' 题</span><span>学习与练习 →</span></div></a>',
            )
            .join('') +
          '</div></section>'
        );
      })
      .join('');
    main.querySelector('#topic-results').innerHTML = groups || '<p class="empty">没有匹配的考点。</p>';
  }
  main.querySelector('#topic-query').oninput = filter;
  main.querySelector('#topic-section').onchange = filter;
  filter();
}
export function specialty(id) {
  const t = topics.find((item) => item.id === id);
  if (!t) return specialtyList();
  const qs = questions.filter((q) => topicIdFor(q) === id);
  main.innerHTML =
    back('#topics', '全部专项') +
    heading(t.title, t.section) +
    '<div class="stack"><section class="panel"><h2>解题步骤</h2><ol class="steps">' +
    t.steps.map((step) => '<li>' + esc(step) + '</li>').join('') +
    '</ol><p class="note">易错点　' +
    esc(t.pitfall) +
    '</p><div class="actions">' +
    (qs.length ? link('#drill/topic/' + uri(id), '练这个考点 · ' + qs.length + ' 题', 'btn') : '') +
    '</div></section><section class="panel"><h2>例子</h2><p class="prose">' +
    esc(t.example) +
    '</p></section><section class="panel"><h2>老师与公开课</h2>' +
    sourceList(t.resources) +
    '</section>' +
    sourceListPanel(t.id) +
    '</div>';
}
export function archivePage() {
  const pastPapers = [...regionalPapers, ...originalPapers];
  const regionOf = (p) =>
    p.region || { 浙江省考: '浙江', 上海市考: '上海', 国考: '国考' }[p.exam] || p.exam;
  const pastQuestions = questions.filter((q) => q.origin === 'past' || q.origin === 'official-sample');
  main.innerHTML =
    heading('历年试卷', '打开原发布方提供的试卷文件，可在阅读器中下载保存。来源和版本见每份试卷说明。') +
    '<div class="actions">' +
    link('#direct', '直接刷题 · 题干和选项在本页', 'btn') +
    link('#pastbank', '各地真题 · 按原卷连续作答') +
    '</div>' +
    '<details class="previous"><summary>对照原卷练言语真题</summary>' +
    sourceListPanel() +
    '</details>' +
    '<div class="controls"><label for="archive-year">试卷年度</label><select id="archive-year"><option value="">全部年度</option>' +
    [...new Set(pastPapers.map((p) => p.year))]
      .sort((a, b) => b - a)
      .map((y) => '<option>' + y + '</option>')
      .join('') +
    '</select><label for="archive-region">地区</label><select id="archive-region"><option value="">全部地区</option>' +
    [...new Set(pastPapers.map(regionOf))]
      .sort((a, b) => a.localeCompare(b, 'zh'))
      .map((r) => '<option>' + esc(r) + '</option>')
      .join('') +
    '</select></div><p class="sub" id="archive-count" role="status"></p>' +
    '<div class="stack">' +
    pastPapers
      .map(
        (p) =>
          '<article class="panel" data-archive-year="' +
          esc(p.year) +
          '" data-archive-region="' +
          esc(regionOf(p)) +
          '"><span class="eyebrow">' +
          esc(p.year) +
          ' · ' +
          esc(p.exam) +
          '</span><h2>' +
          esc(p.title) +
          '</h2><p class="prose">' +
          esc(p.note) +
          '</p><div class="actions"><a class="btn" target="_blank" rel="noopener noreferrer" href="' +
          esc(p.url) +
          '">打开' +
          esc(p.fileType) +
          '并下载 ↗</a><a class="textlink" target="_blank" rel="noopener noreferrer" href="' +
          esc(p.sourceUrl) +
          '">发布来源 ↗</a></div></article>',
      )
      .join('') +
    '</div>' +
    (pastQuestions.length
      ? '<div class="section-title"><h2>在线选练</h2></div><div class="panel">' +
        pastQuestions
          .map(
            (q) =>
              '<a class="row" href="#drill/one/' +
              uri(q.id) +
              '"><div><span class="eyebrow">' +
              originLabel(q) +
              ' · ' +
              esc(q.sourceTitle) +
              '</span><strong>' +
              esc(q.stem.slice(0, 60)) +
              '…</strong></div><span>→</span></a>',
          )
          .join('') +
        '</div>'
      : '');
  const year = main.querySelector('#archive-year');
  const region = main.querySelector('#archive-region');
  function redraw() {
    let count = 0;
    main.querySelectorAll('[data-archive-year]').forEach((article) => {
      article.hidden = Boolean(
        (year.value && article.dataset.archiveYear !== year.value) ||
          (region.value && article.dataset.archiveRegion !== region.value),
      );
      if (!article.hidden) count++;
    });
    main.querySelector('#archive-count').textContent = count + ' 个分卷下载入口';
  }
  year.onchange = region.onchange = redraw;
  redraw();
}
