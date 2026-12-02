import { isRenderableFigure } from '../lib/daily-coverage.js';
import { affairs } from '../data/affairs.js';
import { recommendedReading } from '../data/readings.js';
import { subjectPortals } from './subject-hubs.js';
import { topics, topicIdFor } from '../data/topics.js';
import { labPanel, bindLab } from './labs.js';
import { notesFor, teachingGuide } from './lessons.js';
import { focusPanel, bindFocus } from './focus.js';
import {
  main,
  state,
  planToday,
  dailyProgress,
  methods,
  questions,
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
  const plan = planToday();
  const { items, done, essayDone, answered } = dailyProgress(plan);
  const task = emap.get(plan.essayId);
  const reading = recommendedReading(plan.day);
  const news = [...affairs].filter(a => a.date <= plan.day).sort((a,b) => b.date.localeCompare(a.date))[0];
  const figure = items.find((item) => isRenderableFigure(qmap.get(item.id)));
  const dailyRows = items.map((item) => {
    const q = qmap.get(item.id);
    const topic = topics.find((t) => t.id === topicIdFor(q));
    return `<div class="row"><div><strong>${esc(topic?.title || titleOf(q.methodId))}</strong>
      <div class="sub">${esc(item.reason)}</div></div><small>${answered.has(item.id) ? '已练' : '待练'}</small></div>`;
  }).join('');
  const xingceAction = done === items.length ? '回看作答' : done ? '继续行测' : '开始行测';
  const hasDraft = Boolean(state.drafts[task?.id]?.trim());
  const essayStatus = essayDone ? '已提交' : hasDraft ? '有草稿' : '待作答';
  main.innerHTML = heading('备考自习室') + subjectPortals() +
    section('今日计划', link('#records', '学习记录 →', 'textlink')) +
    `<div class="agenda">
      <section class="agenda-item">
        <div class="agenda-kicker"><span>行测</span><small>已练 ${done} / ${items.length} 题</small></div>
        <h3>六模块综合练习</h3>
        <div class="progress" aria-hidden="true"><span style="width:${Math.round(100 * done / (items.length || 1))}%"></span></div>
        <div class="agenda-actions">${link('#drill/daily', xingceAction + ' →', 'btn')}
          ${figure ? link('#drill/one/' + uri(figure.id), '今日图形推理', 'textlink') : ''}
        </div>
        <details class="plan-list"><summary>查看排题理由</summary>${dailyRows}</details>
      </section>
      ${task ? `<section class="agenda-item agenda-writing">
        <div class="agenda-kicker"><span>申论 · ${esc(task.type)}</span><small>${essayStatus}</small></div>
        <h3>${esc(task.title)}</h3>
        <p class="sub">${esc(formatRange(task))} · ${task.materials.length} 则材料</p>
        <div class="agenda-actions">${link('#essay/' + uri(task.id), (essayDone ? '回看作答' : hasDraft ? '继续练笔' : '开始练笔') + ' →', 'btn')}</div>
      </section>` : ''}
    </div>` +
    section('新闻与文章') +
    '<div class="study-tools">' +
    '<a class="study-tool" href="#affairs"><span><strong>每日新闻与时政</strong><small>' +
    (news ? esc(news.date + ' · ' + news.title) : '按日或按月查看新闻与考点') + '</small></span><span>→</span></a>' +
    '<a class="study-tool" href="#readings' + (reading ? '/' + uri(reading.id) : '') +
    '"><span><strong>人民日报等优秀文章精读</strong><small>' +
    (reading ? esc(reading.publication + ' · ' + reading.title) : '阅读评论与申论写作解读') +
    '</small></span><span>→</span></a></div>';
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
