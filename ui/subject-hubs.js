import { isExamQuestion } from '../lib/bank-inventory.js';
import { topics, topicIdFor } from '../data/topics.js';
import { getFocus } from '../lib/planner.js';
import {
  main,
  state,
  questions,
  essays,
  methods,
  mmap,
  emap,
  planToday,
  dailyProgress,
  getWeaknesses,
  esc,
  uri,
  heading,
  section,
  link,
} from './core.js';

const modules = [...new Set(topics.map((topic) => topic.section))];
const types = [...new Set(essays.map((essay) => essay.type))];
const topicCounts = new Map();
for (const q of questions) {
  const id = topicIdFor(q);
  if (!topicCounts.has(id)) topicCounts.set(id, { total: 0, exam: 0 });
  const counts = topicCounts.get(id);
  counts.total++;
  if (isExamQuestion(q)) counts.exam++;
}
const number = (count) => count.toLocaleString('zh-CN');

function portal(id, name, fullName, inventory) {
  return `<a href="#${id}" class="subject-cover cover-${id}">
    <div class="cover-body"><span class="cover-subtitle">${fullName}</span>
      <h2>${name}</h2><p>${inventory}</p>
    </div>
    <div class="cover-paper" aria-hidden="true"><i></i><b></b></div>
    <span class="cover-action">进入${name}<span aria-hidden="true">↗</span></span>
  </a>`;
}

export function subjectPortals() {
  return (
    '<div class="subject-covers">' +
    portal(
      'xingce',
      '行测',
      '行政职业能力测验',
      modules.length + ' 个模块 · ' + topics.length + ' 个细分考点',
    ) +
    portal(
      'shenlun',
      '申论',
      '材料阅读与写作',
      types.length + ' 类题型 · ' + essays.length + ' 道材料题',
    ) +
    '</div>'
  );
}

function toolList(entries) {
  return (
    '<div class="study-tools">' +
    entries
      .map(
        ([url, label, detail]) =>
          `<a class="study-tool" href="${esc(url)}"><span><strong>${esc(label)}</strong><small>${esc(detail)}</small></span><span aria-hidden="true">→</span></a>`,
      )
      .join('') +
    '</div>'
  );
}

function focusLinks() {
  const candidates = getWeaknesses(state, methods).filter(
    (w) => w.recentWrong > 0 && mmap.has(w.methodId),
  );
  const recent = new Map(candidates.map((w) => [w.methodId, w]));
  const ids = [...new Set([...recent.keys(), ...getFocus(state)])]
    .filter((id) => mmap.has(id))
    .slice(0, 3);
  if (!ids.length) return '';
  return (
    section('重点巩固', link('#methods', '调整重点 →', 'textlink')) +
    toolList(
      ids.map((id) => [
        '#method/' + uri(id),
        mmap.get(id).title,
        recent.has(id)
          ? '最近 ' +
            recent.get(id).recentAttempts +
            ' 次中错 ' +
            recent.get(id).recentWrong +
            ' 次'
          : Object.hasOwn(state, 'focusMethods')
            ? '自选重点'
            : '默认重点',
      ]),
    )
  );
}

export function xingceHub(selected) {
  const current = modules.includes(selected) ? selected : modules[0];
  const subset = topics.filter((t) => t.section === current);
  const { done, items } = dailyProgress(planToday());
  const dailyLabel =
    done === items.length ? '回看今日行测' : done ? '继续今日行测' : '开始今日行测';
  const moduleNav = modules
    .map(
      (name) =>
        `<a href="#xingce/${uri(name)}"${name === current ? ' aria-current="page"' : ''}>${esc(name)}</a>`,
    )
    .join('');
  const topicList = subset
    .map(
      (topic) =>
        `<a class="topic-choice" href="#topic/${uri(topic.id)}"><span>${esc(topic.title)}</span><small>考场 ${number(topicCounts.get(topic.id)?.exam || 0)} / 共 ${number(topicCounts.get(topic.id)?.total || 0)} 题</small></a>`,
    )
    .join('');
  main.innerHTML =
    heading('行测', '行政职业能力测验') +
    '<div class="study-start">' +
    link('#drill/daily', dailyLabel + ' →', 'btn') +
    link('#direct', '直接刷题', 'outline') +
    link('#originals', '历年原卷专项', 'outline') +
    '</div>' +
    section('考点学习') +
    toolList([
      ['#study/knowledge', '常识判断学习', '法律、经济、科技、人文与自然科学的重点与易混点'],
      ['#study/politics', '政治理论学习', '党的创新理论、制度、发展政策和重要会议'],
    ]) +
    section('按题型练习', link('#topics', '搜索考点 →', 'textlink')) +
    `<div class="module-index"><nav class="module-tabs" aria-label="行测模块">${moduleNav}</nav>
      <div class="module-content"><div class="module-title"><h3>${esc(current)}</h3>
      <div class="module-actions">
      ${current === '常识判断' ? link('#study/knowledge', '学习常识考点', 'textlink') : ''}
      ${current === '政治理论' ? link('#study/politics', '学习政治理论考点', 'textlink') : ''}
      ${['资料分析','言语理解','判断推理'].includes(current) ? link('#materials/' + uri(current), '按材料连做', 'textlink') : ''}
      ${link('#direct/' + uri('all~' + current + '~~exam'), '混练本模块 →', 'textlink')}</div></div>
      <div class="topic-choices">${topicList}</div></div></div>` +
    section('练习与学习工具') +
    toolList([
      ['#papers', '自主组卷', '按模块、题量和题源限时练习'],
      ['#archive/xingce', '历年行测试卷', '按年度和地区查找原卷'],
      ['#methods', '行测方法卡', '复习解题步骤，设置练习重点'],
      ['#review', '错题与弱项', '重做错题，再练同类新题'],
      ['#affairs', '时政学习', '读时政报道，练考点辨析'],
      ['#records/xingce', '行测学习记录', '回看选项、答案和用时'],
    ]) +
    focusLinks();
}

const writingSkills = {
  归纳概括: '从材料中提取要点，合并同类信息',
  综合分析: '解释观点，梳理原因与影响',
  提出对策: '找出具体问题，提出可行措施',
  应用文写作: '根据对象、目的与文种组织表达',
  文章写作: '确立论点，用材料和事例展开论证',
};

export function shenlunHub() {
  const plan = planToday();
  const task = emap.get(plan.essayId);
  const submitted = dailyProgress(plan).essayDone;
  const dailyLabel = submitted
    ? '回看今日练笔'
    : state.drafts[task?.id]?.trim()
      ? '继续今日练笔'
      : '开始今日练笔';
  const typeList = types
    .map((type) => {
      const count = essays.filter((essay) => essay.type === type).length;
      return `<a class="writing-choice" href="#essays/${uri(type)}">
      <div><h3>${esc(type)}</h3><p>${esc(writingSkills[type])}</p></div>
      <small>${count} 题 <span aria-hidden="true">→</span></small></a>`;
    })
    .join('');
  main.innerHTML =
    heading('申论', '材料阅读与写作') +
    '<div class="study-start">' +
    (task ? link('#essay/' + uri(task.id), dailyLabel + ' →', 'btn') : '') +
    link('#essays', '全部材料题', 'outline') +
    '</div>' +
    section('按题型练笔') +
    '<div class="writing-index">' +
    typeList +
    '</div>' +
    section('阅读与写作工具') +
    toolList([
      ['#readings', '申论精读', '对照原文，练概括、分析与改写'],
      ['#decks', '作文讲解 PPT', '查看题目讲解，下载写作课件'],
      ['#archive/shenlun', '历年申论试卷', '按年度和地区查找原卷材料'],
      ['#records/shenlun', '申论学习记录', '回看已提交的练笔与修改版本'],
    ]);
}
