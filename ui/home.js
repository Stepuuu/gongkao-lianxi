import { affairs } from '../data/affairs.js';
import { topics, topicIdFor } from '../data/topics.js';
import { labPanel, bindLab } from './labs.js';
import { notesFor, teachingGuide } from './lessons.js';
import { getFocus } from '../lib/planner.js';
import { focusPanel, bindFocus } from './focus.js';
import {
  main,
  state,
  dayKey,
  planToday,
  dailyProgress,
  getWeaknesses,
  methods,
  questions,
  essays,
  mmap,
  qmap,
  emap,
  esc,
  uri,
  section,
  heading,
  back,
  link,
  titleOf,
  sourceList,
  formatRange,
} from './core.js';

function methodCard(m) {
  const total = questions.filter((q) => q.methodId === m.id).length;
  return (
    '<a class="card" href="#method/' +
    uri(m.id) +
    '"><span class="eyebrow">' +
    esc(m.section) +
    '</span><h3>' +
    esc(m.title) +
    '</h3><p>' +
    esc(m.summary) +
    '</p><div class="card-foot"><span>' +
    total +
    ' 道配套练习</span><span>查看方法 →</span></div></a>'
  );
}
export function home() {
  const plan = planToday(),
    { items, done, essayDone, answered } = dailyProgress(plan);
  const task = emap.get(plan.essayId);
  const weak = getWeaknesses(state, methods).filter((w) => mmap.has(w.methodId));
  const focus = weak.filter((w) => w.recentWrong > 0).slice(0, 3);
  for (const id of getFocus(state)) {
    if (focus.length === 3) break;
    if (mmap.has(id) && !focus.some((w) => w.methodId === id)) focus.push({ methodId: id });
  }
  const figure = items.find((item) => topicIdFor(qmap.get(item.id))?.startsWith('fig-'));
  const latestNews = [...affairs].sort((a, b) => b.date.localeCompare(a.date))[0];
  const remaining = done < items.length;
  const href = remaining ? '#drill/daily' : task && !essayDone ? '#essay/' + uri(task.id) : '#review';
  const call = remaining
    ? done
      ? '继续行测练习'
      : '开始行测练习'
    : task && !essayDone
      ? '开始申论练笔'
      : '查看学习复盘';
  main.innerHTML =
    heading('今日练习', '先做一组行测，再用一份材料练习申论表达。') +
    '<div class="hero-grid"><section class="feature"><span class="eyebrow">每日课业</span><h2>今日的练习册</h2><p class="tagline">行测 ' +
    items.length +
    ' 道　<span aria-hidden="true">/</span>　申论 ' +
    Number(!!task) +
    ' 篇</p>' +
    link(href, call + '　→', 'btn') +
    '<div class="books" aria-hidden="true"><span class="book-label">练习册</span></div></section>' +
    '<aside class="panel"><span class="eyebrow">专项巩固</span><h2>优先练什么</h2><ul class="focus-list">' +
    focus
      .map(
        (w) =>
          '<li><a href="#method/' +
          uri(w.methodId) +
          '"><div>' +
          esc(titleOf(w.methodId)) +
          '<br><small>' +
          (w.recentWrong
            ? '近期 ' + w.recentAttempts + ' 次中错 ' + w.recentWrong + ' 次'
            : Object.hasOwn(state, 'focusMethods')
              ? '自选重点'
              : '默认重点') +
          '</small></div><span class="next">↗</span></a></li>',
      )
      .join('') +
    '</ul>' +
    (focus.length
      ? ''
      : '<p class="empty">可以在行测方法里选择练习重点。做错题后，这里也会列出对应方法。</p>') +
    '</aside></div>' +
    section('今日进度', '<small>按本机日期更新</small>') +
    '<div class="twocol"><div class="card"><span class="eyebrow">行测</span><h3>六模块综合练习</h3><div class="progress"><span style="width:' +
    Math.round((100 * done) / (items.length || 1)) +
    '%"></span></div><div class="card-foot"><span>已练 ' +
    done +
    ' / ' +
    items.length +
    ' 题</span>' +
    link('#drill/daily', remaining ? '进入练习 →' : '回看作答 →', 'textlink') +
    '</div>' +
    (figure
      ? '<div class="actions">' +
        link('#drill/one/' + uri(figure.id), '做今天的图形推理 →', 'textlink') +
        '</div>'
      : '') +
    '<details class="plan-list"><summary>查看排题理由</summary>' +
    items
      .map(
        (i) =>
          '<div class="row"><div><strong>' +
          esc(
            topics.find((t) => t.id === topicIdFor(qmap.get(i.id)))?.title ||
              titleOf(qmap.get(i.id).methodId),
          ) +
          '</strong><div class="sub">' +
          esc(i.reason) +
          '</div></div><small>' +
          (answered.has(i.id) ? '已练' : '待练') +
          '</small></div>',
      )
      .join('') +
    '</details></div>' +
    (task
      ? '<div class="card"><span class="eyebrow">申论 · ' +
        esc(task.type) +
        '</span><h3>' +
        esc(task.title) +
        '</h3><p>' +
        esc(formatRange(task)) +
        ' · ' +
        task.materials.length +
        ' 则材料</p><div class="card-foot"><span>' +
        (essayDone ? '已提交' : state.drafts[task.id] ? '有草稿' : '待作答') +
        '</span>' +
        link('#essay/' + uri(task.id), essayDone ? '查看与修改 →' : '阅读材料 →', 'textlink') +
        '</div></div>'
      : '') +
    '</div>' +
    '<div class="actions">' +
    link('#direct', '直接刷题', 'btn') +
    link('#pastbank', '各地真题 · 按卷作答') +
    link('#decks', '作文讲解 PPT') +
    '</div>' +
    section('今日阅读') +
    '<div class="twocol">' +
    (latestNews
      ? '<a class="card" href="#affairs"><span class="eyebrow">时政学习 · ' +
        esc(latestNews.date) +
        '</span><h3>' +
        esc(latestNews.title) +
        '</h3><p>读报道、复习考点，查看本月汇总。</p></a>'
      : '') +
    '<a class="card" href="#readings"><span class="eyebrow">申论精读</span><h3>从报道到论证</h3><p>读人民日报等原文，练习概括事实、提炼观点与改写。</p></a></div>';
}
export function methodList() {
  const sections = [...new Set(methods.map((m) => m.section))];
  main.innerHTML =
    heading(
      '行测方法',
      methods.length + ' 张方法卡，' + questions.length + ' 道配套练习。可以按题型或老师姓名查找。',
    ) +
    '<div class="actions">' +
    link('#topics', '按细分考点学习', 'btn') +
    link('#papers', '自主组卷') +
    link('#archive', '历年试卷') +
    '</div>' +
    focusPanel() +
    '<div class="controls"><input type="search" id="find-method" aria-label="搜索方法或老师" placeholder="搜索方法、老师或关键词"><select id="section-filter" aria-label="筛选行测模块"><option value="">全部模块</option>' +
    sections.map((s) => '<option>' + esc(s) + '</option>').join('') +
    '</select></div><div id="method-list" class="cards"></div>';
  const redraw = () => {
    const keyword = document.querySelector('#find-method').value.trim().toLocaleLowerCase(),
      sec = document.querySelector('#section-filter').value;
    const found = methods.filter(
      (m) =>
        (!sec || m.section === sec) &&
        [
          m.title,
          m.summary,
          m.pitfall,
          ...notesFor(m.id).map((n) => n.name + ' ' + n.topic + ' ' + n.approach),
          ...m.steps,
          ...m.sources.map((s) => s.title + ' ' + (s.note || '')),
        ]
          .join(' ')
          .toLocaleLowerCase()
          .includes(keyword),
    );
    document.querySelector('#method-list').innerHTML = found.length
      ? found.map(methodCard).join('')
      : '<p class="empty">没有匹配的方法，可以换个词或切换模块。</p>';
  };
  document.querySelector('#find-method').oninput = redraw;
  document.querySelector('#section-filter').onchange = redraw;
  redraw();
  bindFocus();
}
export function methodDetail(id) {
  const m = mmap.get(id);
  if (!m) return methodList();
  const bank = questions.filter((q) => q.methodId === m.id);
  main.innerHTML =
    back('#methods', '行测方法') +
    heading(m.title, m.summary) +
    '<div class="stack"><section class="panel"><span class="eyebrow">' +
    esc(m.section) +
    '</span><h2>做题步骤</h2><ol class="steps prose">' +
    m.steps.map((s) => '<li>' + esc(s) + '</li>').join('') +
    '</ol><p class="note">容易出错的地方　' +
    esc(m.pitfall) +
    '</p><div class="actions">' +
    link('#drill/method/' + uri(m.id), '开始同法练习 · ' + bank.length + ' 题', 'btn') +
    '</div></section>' +
    labPanel(m.id) +
    teachingGuide(m.id) +
    '<section class="panel"><h2>学习出处</h2><p class="sub">课程目录可帮助定位老师和专题。本页步骤与练习由项目独立整理。</p>' +
    sourceList(m.sources) +
    '</section><details class="panel"><summary>配套题目 · ' +
    bank.length +
    ' 道</summary>' +
    bank
      .map(
        (q, i) =>
          '<a class="row" href="#drill/one/' +
          uri(q.id) +
          '"><div><span class="sub">第 ' +
          (i + 1) +
          ' 题 · ' +
          esc(q.difficulty) +
          '</span><strong class="truncate">' +
          esc(q.stem.split('\n')[0].slice(0, 70)) +
          '</strong></div><span>→</span></a>',
      )
      .join('') +
    '</details></div>';
  bindLab(id);
}
