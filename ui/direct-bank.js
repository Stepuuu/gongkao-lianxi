import {
  countDirectBank,
  directOrigins,
  isExamQuestion,
  mixedDirectSession,
} from '../lib/bank-inventory.js';
import { topics, topicIdFor } from '../data/topics.js';
import { main, questions, heading, link, uri, esc } from './core.js';
const topicMap = new Map(topics.map((t) => [t.id, t]));
const sources = {
  all: '全部题源',
  past: '可追溯历年题（含改述）',
  licensed: '开放题库 · 公考推理',
  'official-sample': '官方大纲例题',
  original: '项目原创',
};
const levels = {
  exam: '考场题',
  basic: '基础与专项练习',
  licensed: '开放题库练习',
  all: '全部题目',
};
const defaultKey = 'all~~~exam';
const sourceOf = (q) => q.origin || 'original';
const topicOf = (q) => topicMap.get(topicIdFor(q));
const sectionOf = (q) => topicOf(q)?.section;
function levelOf(q) {
  if (isExamQuestion(q)) return 'exam';
  return q.origin === 'licensed' ? 'licensed' : 'basic';
}
function filtersFor(key) {
  const [origin, section = '', topic = '', level = 'all'] = String(key || defaultKey).split('~');
  return { origin, section, topic, level };
}
function itemLabel(q) {
  if (q.origin === 'past') return q.adapted ? '历年真题改述' : '历年真题';
  if (q.origin === 'official-sample') return '官方大纲例题';
  if (q.origin === 'licensed') return 'LogiQA 开放题库';
  return isExamQuestion(q) ? '原创考场模拟' : '原创基础与专项练习';
}
function inventoryPanel(level, inventory) {
  function cell(amount, source, section) {
    if (!amount) return '<td>0</td>';
    const href = '#direct/' + uri([source, section, '', level].join('~'));
    return (
      '<td><a aria-label="' +
      esc(section + '，' + (sources[source] || '全部') + '，' + amount + '道') +
      '" href="' +
      esc(href) +
      '">' +
      amount +
      '</a></td>'
    );
  }
  return (
    '<details class="panel compact previous"><summary>' +
    esc(levels[level]) + ' · 各模块题量与来源</summary>' +
    '<div class="inventory-scroll"><table class="inventory"><caption class="blind">点击题量进入对应题源与模块</caption><thead><tr><th scope="col">模块</th><th scope="col">合计</th><th scope="col">历年题</th><th scope="col">官方例题</th><th scope="col">开放题库</th><th scope="col">原创</th></tr></thead><tbody>' +
    inventory
      .map(
        (row) =>
          '<tr><th scope="row">' +
          esc(row.section) +
          '</th>' +
          cell(row.total, 'all', row.section) +
          directOrigins.map((o) => cell(row[o], o, row.section)).join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div><p class="sub">点击数字可直接选练。开放题库主要收录言语与判断题；历年题含注明出处的改述题。</p></details>'
  );
}
export function directSet(key) {
  const { origin, section, topic, level } = filtersFor(key);
  const matches = questions.filter((q) => {
    const t = topicOf(q);
    return (
      (level === 'all' || levelOf(q) === level) &&
      (origin === 'all' || sourceOf(q) === origin) &&
      (!section || t?.section === section) &&
      (!topic || t?.id === topic)
    );
  });
  if (origin !== 'all') return matches;
  const buckets = new Map();
  for (const q of matches) {
    const k = sourceOf(q) + '/' + sectionOf(q);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(q);
  }
  const queues = [...buckets.values()].sort(
    (a, b) => directOrigins.indexOf(sourceOf(a[0])) - directOrigins.indexOf(sourceOf(b[0])),
  );
  const out = [];
  for (let i = 0; out.length < matches.length; i++)
    for (const group of queues) if (i < group.length) out.push(group[i]);
  return out;
}
export function directSession(key, attempts) {
  return mixedDirectSession(directSet(key), attempts, sectionOf);
}
export function directPage(key) {
  const { origin, section, topic, level } = filtersFor(key);
  const pool = directSet(key);
  const inventory = countDirectBank(
    questions.filter((q) => level === 'all' || levelOf(q) === level),
    sectionOf,
  );
  let page = 0;
  const option = (v, n, selected) =>
    '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(n) + '</option>';
  main.innerHTML =
    heading('直接刷题', '考场题收录可追溯的历年题、官方大纲例题和原创考场模拟。想拆开练一个考点，可切换到基础与专项练习。') +
    '<div class="controls"><label>练习范围 <select id="direct-level" class="select">' +
    Object.entries(levels).map(([v, n]) => option(v, n, level)).join('') +
    '</select></label><label>题源 <select id="direct-origin" class="select">' +
    Object.entries(sources)
      .filter(([v]) => v === 'all' || v === origin || inventory.some((row) => row[v] > 0))
      .map(([v, n]) => option(v, n, origin))
      .join('') +
    '</select></label><label>模块 <select class="select" id="direct-section">' +
    option('', '全部模块', section) +
    [...new Set(topics.map((t) => t.section))].map((s) => option(s, s, section)).join('') +
    '</select></label><label>小类 <select class="select" id="direct-topic">' +
    option('', '全部小类', topic) +
    topics
      .filter((t) => !section || t.section === section)
      .map((t) => option(t.id, t.title, topic))
      .join('') +
    '</select></label></div>' +
    '<div class="inline"><strong>' +
    pool.length +
    ' 道</strong>' +
    (pool.length
      ? link(
          '#drill/direct/' + uri(key || defaultKey),
          '开始一组 · ' + Math.min(pool.length, 10) + ' 题',
          'btn',
        )
      : '') +
    link('#originals', '刷原题图表与解析') + link('#pastbank', '按整卷对照作答') +
    '</div>' +
    inventoryPanel(level, inventory) +
    '<details class="panel previous"><summary>题库来源与许可</summary><p class="prose">历年题标注年份、卷别与来源；改述题保留考查关系，题目说明中注明改写。Hanmeng Liu 等编制的 LogiQA 2.0 中文数据包含公考与练习题，未逐题标注原考年份和地区。题库提供答案键，缺少原解析的条目会注明。</p><p><a target="_blank" rel="noopener" href="https://github.com/csitfun/LogiQA2.0_Chinese">LogiQA 2.0 中文作者仓库</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></p></details><div class="panel previous" id="direct-items"></div>';
  function draw() {
    const start = page * 18,
      qs = pool.slice(start, start + 18),
      el = main.querySelector('#direct-items');
    el.innerHTML =
      qs
        .map(
          (q, i) =>
            '<a class="row" href="#drill/one/' +
            uri(q.id) +
            '"><div><span class="eyebrow">' +
            (start + i + 1) +
            ' · ' +
            esc(topicOf(q)?.title) +
            ' · ' +
            esc(itemLabel(q)) +
            '</span><strong>' +
            esc(q.stem.slice(0, 80)) +
            (q.stem.length > 80 ? '…' : '') +
            '</strong></div><span>→</span></a>',
        )
        .join('') +
      (pool.length
        ? '<div class="actions"><button class="outline" id="direct-prev" ' +
          (page ? '' : 'disabled') +
          '>上一页</button><span>' +
          (page + 1) +
          ' / ' +
          Math.ceil(pool.length / 18) +
          '</span><button class="outline" id="direct-next" ' +
          (start + 18 >= pool.length ? 'disabled' : '') +
          '>下一页</button></div>'
        : '<p>当前组合暂无题目，可切换练习范围、模块或题源。</p>');
    const prev = el.querySelector('#direct-prev'),
      next = el.querySelector('#direct-next');
    if (prev)
      prev.onclick = () => {
        page--;
        draw();
        el.scrollIntoView();
      };
    if (next)
      next.onclick = () => {
        page++;
        draw();
        el.scrollIntoView();
      };
  }
  const l = main.querySelector('#direct-level'),
    o = main.querySelector('#direct-origin'),
    s = main.querySelector('#direct-section'),
    t = main.querySelector('#direct-topic');
  function change() {
    location.hash = '#direct/' + uri([o.value, s.value, t.value, l.value].join('~'));
  }
  o.onchange = t.onchange = change;
  l.onchange = () => {
    if (!questions.some((q) => sourceOf(q) === o.value && (l.value === 'all' || levelOf(q) === l.value)))
      o.value = 'all';
    change();
  };
  s.onchange = () => {
    t.value = '';
    change();
  };
  draw();
}
