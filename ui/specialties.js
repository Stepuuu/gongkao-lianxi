import { archivePapers, archiveSubjects } from '../lib/archive.js';
import { originalPaperGroups, originalsForDownload } from '../lib/archive-practice.js';
import { sourceListPanel } from './source-practice.js';
import { specialtyRound, specialtySource, specialtySources } from '../lib/specialty-practice.js';
import { topics, topicIdFor } from '../data/topics.js';
import { main, state, questions, esc, uri, heading, link, sourceList } from './core.js';

const sections = ['言语理解', '判断推理', '数量关系', '资料分析', '常识判断', '政治理论'];
const originalPapers = originalPaperGroups(questions);
export function originLabel(q) {
  if (q.origin === 'licensed') return 'LogiQA 中文开放题库';
  if (q.origin === 'past') return q.adapted ? '历年真题改述' : '历年真题';
  if (q.origin === 'official-sample') return '官方例题';
  return q.practiceLevel === 'exam' ? '考场专项原创' : '原创模拟';
}

const topicBank = new Map();
for (const q of questions) {
  const id = topicIdFor(q);
  if (!topicBank.has(id)) topicBank.set(id, []);
  topicBank.get(id).push(q);
}

function practicePanel(t) {
  const pool = topicBank.get(t.id) || [];
  const originals = pool.filter((q) => q.originalMedia);
  const exam = pool.filter((q) => specialtySource(q) === 'exam');
  const amounts = { past: 0, 'official-sample': 0, original: 0 };
  for (const q of exam) amounts[q.origin || 'original']++;

  function practiceAction(source) {
    const key = source === 'exam' ? t.id : t.id + '~' + source;
    const round = specialtyRound(pool, state.attempts, key);
    if (!round.total) return '';
    const label = (round.unseen ? '开始' : '重练') + specialtySources[source] + ' · ' + round.items.length + ' 题';
    const button = link('#drill/topic/' + uri(key), label, source === 'exam' ? 'btn' : 'outline');
    if (source === 'exam') return button;
    return `<div class="inline">${button}<span class="sub">共 ${round.total} 题</span></div>`;
  }
  const examAction = exam.length
    ? '<div class="actions">' + practiceAction('exam') + '</div>'
    : '<p class="sub">该小类尚未收录考场专项题。</p>';
  const otherPractice = pool.length > exam.length
    ? `<section class="panel"><h2>其他题源</h2>
        <div class="stack">${practiceAction('basic')}${practiceAction('licensed')}</div></section>`
    : '';
  return `<section class="panel">
    <h2>${esc(t.title)}</h2><p class="prose">考场专项共 ${exam.length} 题</p>
    <p class="sub">历年题（含改述） ${amounts.past} 题 · 官方样题 ${amounts['official-sample']} 题 · 考场专项原创 ${amounts.original} 题</p>
    ${examAction}
    ${originals.length ? '<div class="actions">' + link('#originals/' + uri('topic~' + t.id), '只练原卷 · ' + originals.length + ' 题', 'outline') + '</div>' : ''}</section>
    ${otherPractice}
    <details class="panel"><summary>解题步骤与例子</summary>
      <ol class="steps">${t.steps.map((step) => '<li>' + esc(step) + '</li>').join('')}</ol>
      <p class="note">易错点　${esc(t.pitfall)}</p>
      <h3>例子</h3><p class="prose">${esc(t.example)}</p>
    </details>
    <details class="panel"><summary>老师与公开课</summary>${sourceList(t.resources)}</details>
    ${sourceListPanel(t.id)}`;
}

export function specialtyList(initialSection, initialTopic) {
  const sectionOptions = sections.map((s) =>
    '<option' + (s === initialSection ? ' selected' : '') + '>' + esc(s) + '</option>').join('');
  main.innerHTML = heading('专项练习', '选择模块和小类。每组最多 10 题，先做未练题。') + `
    <div class="controls">
      <label>模块 <select id="topic-section"><option value="">全部模块</option>${sectionOptions}</select></label>
      <label>小类 <select id="topic-choice"></select></label>
    </div>
    <div class="controls">
      <input type="search" id="topic-query" aria-label="搜索小类" placeholder="搜索小类，如增长率、图形推理">
    </div>
    <div class="stack" id="topic-results"></div>
    <div class="actions">${link('#papers', '按模块自主组卷')}${link('#archive/xingce', '行测历年试卷')}${link('#methods', '全部方法卡')}</div>`;
  const section = main.querySelector('#topic-section');
  const search = main.querySelector('#topic-query');
  const choice = main.querySelector('#topic-choice');
  const results = main.querySelector('#topic-results');
  function showTopic() {
    const t = topics.find((item) => item.id === choice.value);
    results.innerHTML = t ? practicePanel(t) : '<p class="empty">没有匹配的小类。</p>';
  }
  function showChoices(preferred) {
    const keyword = search.value.trim();
    const matching = topics.filter((t) => (!section.value || t.section === section.value)
      && (t.title + ' ' + t.section + ' ' + t.steps.join(' ')).includes(keyword));
    choice.disabled = !matching.length;
    choice.innerHTML = sections.map((name) => {
      const options = matching.filter((t) => t.section === name).map((t) => {
        const count = (topicBank.get(t.id) || []).filter((q) => specialtySource(q) === 'exam').length;
        const selected = t.id === preferred ? ' selected' : '';
        return `<option value="${esc(t.id)}"${selected}>${esc(t.title)}（考场 ${count} 题）</option>`;
      }).join('');
      return options ? `<optgroup label="${esc(name)}">${options}</optgroup>` : '';
    }).join('');
    showTopic();
  }
  section.onchange = () => {
    location.hash = section.value ? '#topics/' + uri(section.value) : '#topics';
  };
  choice.onchange = () => {
    showTopic();
    location.hash = '#topic/' + uri(choice.value);
  };
  search.oninput = () => showChoices(choice.value);
  showChoices(initialTopic);
}

export function specialty(id) {
  const t = topics.find((item) => item.id === id);
  return specialtyList(t?.section, t?.id);
}

function paperCard(paper) {
  const originals = originalsForDownload(paper, originalPapers);
  const practice = originals.map((group) =>
    '<div class="inline">' + link('#originals/' + uri(group.paperId), '在本站做原题（' + group.items.length + ' 题）', 'btn') +
      '<span class="sub">' + esc(group.title) + '</span></div>'
  ).join('');
  return `<article class="panel">
    <span class="eyebrow">${paper.year} · ${esc(paper.exam)} · ${archiveSubjects[paper.subject]}</span>
    <h3>${esc(paper.title)}</h3><p class="prose">${esc(paper.note)}</p>
    ${practice ? '<div class="stack previous">' + practice + '</div>' : ''}
    <div class="actions">
      <a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(paper.url)}">打开 ${esc(paper.fileType)} 并下载 ↗</a>
      <a class="textlink" target="_blank" rel="noopener noreferrer" href="${esc(paper.sourceUrl)}">发布来源 ↗</a>
    </div></article>`;
}

function archivePractice(subject) {
  const writing = subject !== 'xingce' ? link('#essays', '申论材料写作') : '';
  if (subject === 'shenlun') return '<div class="actions">' + writing + '</div>';
  const pastQuestions = questions.filter((q) => q.origin === 'past' || q.origin === 'official-sample');
  return (
    '<div class="actions">' +
    link('#direct/past', '行测内置历年题 · 直接作答') +
    link('#pastbank', '行测对卷作答 · 原卷页读题') +
    writing + '</div>' +
    '<details class="previous"><summary>对照原卷练言语真题</summary>' +
    sourceListPanel() + '</details>' +
    '<details class="previous"><summary>行测历年题与官方例题选练</summary><div class="panel">' +
    pastQuestions.map((q) =>
      '<a class="row" href="#drill/one/' + uri(q.id) + '"><div><span class="eyebrow">' +
      originLabel(q) + ' · ' + esc(q.sourceTitle) + '</span><strong>' +
      esc(q.stem.slice(0, 60)) + '…</strong></div><span>→</span></a>'
    ).join('') + '</div></details>'
  );
}

export function archivePage(routeSubject = location.hash.split('/')[1]) {
  const subject = Object.hasOwn(archiveSubjects, routeSubject) ? routeSubject : '';
  const entries = archivePapers.filter((paper) => !subject || paper.subject === subject);
  const years = [...new Set(entries.map((paper) => paper.year))].sort((a, b) => b - a);
  const regions = [...new Set(entries.map((paper) => paper.region))].sort((a, b) => a.localeCompare(b, 'zh'));
  const options = (values) => values.map((v) => '<option>' + esc(v) + '</option>').join('');
  const subjectLinks = Object.entries({ '': '全部科目', ...archiveSubjects }).map(([key, label]) => {
    const active = subject === key;
    return '<a class="' + (active ? 'btn' : 'outline') + '" href="#archive' +
      (key ? '/' + key : '') + '"' + (active ? ' aria-current="page"' : '') + '>' + label + '</a>';
  }).join('');
  main.innerHTML =
    heading((archiveSubjects[subject] || '') + '历年试卷', '按年度和地区查找题本。打开发布方 PDF 后，可用阅读器的下载按钮保存。') +
    '<nav class="actions" aria-label="试卷科目">' + subjectLinks + '</nav>' +
    (subject !== 'shenlun' && originalPapers.size
      ? '<section class="panel previous"><h2>在本站直接做原题</h2><p class="prose">已整理 ' +
        [...originalPapers.values()].reduce((sum, group) => sum + group.items.length, 0) +
        ' 道原题，保留题面、图表和参考解析。同一场考试可能有多份整理版，具体卷名、版次和出处见原题库。</p><div class="actions">' +
        link('#originals', '查看全部原题整理版', 'btn') + '</div></section>'
      : '') +
    '<details class="panel compact previous"><summary>逐题练习</summary>' + archivePractice(subject) + '</details>' +
    '<section><h2>试卷下载</h2><div class="controls">' +
    '<label for="archive-year">试卷年度</label><select id="archive-year"><option value="">全部年度</option>' +
    options(years) + '</select><label for="archive-region">地区</label>' +
    '<select id="archive-region"><option value="">全部地区</option>' + options(regions) +
    '</select></div><p class="sub" id="archive-count" role="status"></p>' +
    '<div class="stack" id="archive-results"></div></section>';
  const year = main.querySelector('#archive-year');
  const region = main.querySelector('#archive-region');
  function redraw() {
    const visible = entries.filter((p) =>
      (!year.value || String(p.year) === year.value) && (!region.value || p.region === region.value)
    );
    main.querySelector('#archive-count').textContent = visible.length + ' 份试卷可下载';
    main.querySelector('#archive-results').innerHTML = visible.map(paperCard).join('') ||
      '<p class="empty">该年度和地区暂无收录的试卷，可切换筛选条件。</p>';
  }
  year.onchange = region.onchange = redraw;
  redraw();
}
