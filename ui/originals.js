import { mixedDirectSession } from '../lib/bank-inventory.js';
import { topics, topicIdFor } from '../data/topics.js';
import { archiveOriginals } from '../data/archive-originals.js';
import { main, state, heading, link, esc, uri } from './core.js';

const byTopic = new Map(topics.map((t) => [t.id, t]));
const sizes = [10, 20, 30, 50];
function selection(key) {
  if (key.startsWith('topic~')) return { topic: key.slice(6) };
  if (key && !key.includes('=')) return { paper: key };
  return Object.fromEntries(new URLSearchParams(key));
}
function poolFor(filters) {
  const pool = archiveOriginals.filter((q) => {
    const topic = byTopic.get(topicIdFor(q));
    return (
      (!filters.paper || filters.paper === q.archivePaperId) &&
      (!filters.region || filters.region === q.archiveRegion) &&
      (!filters.section || filters.section === topic?.section) &&
      (!filters.topic || filters.topic === topic?.id)
    );
  });
  return filters.paper ? pool.sort((a, b) => a.archiveNumber - b.archiveNumber) : pool;
}
function filterKey(filters) {
  return new URLSearchParams(Object.entries(filters).filter(([, val]) => val)).toString();
}
export function originalRound(key, attempts) {
  const filters = selection(key);
  const last = new Map(attempts.map((a, i) => [a.questionId, i]));
  const pool = poolFor(filters);
  const size = sizes.includes(Number(filters.size)) ? Number(filters.size) : sizes[0];
  const fresh = pool.filter((q) => !last.has(q.id));
  if (fresh.length && filters.paper) return fresh.slice(0, size);
  const bucket = (q) =>
    filters.topic
      ? q.archiveRegion
      : filters.section
        ? topicIdFor(q)
        : byTopic.get(topicIdFor(q))?.section;
  return mixedDirectSession(fresh.length ? fresh : pool, attempts, bucket, size);
}
export function originalsPage(key = '') {
  const filters = selection(key);
  const matched = poolFor(filters);
  const regionSet = [...new Set(archiveOriginals.map((q) => q.archiveRegion))].sort((a, b) =>
    a.localeCompare(b, 'zh'),
  );
  const matchedTopic = byTopic.get(filters.topic);
  if (matchedTopic) filters.section = matchedTopic.section;
  const opt = (value, label, selected) =>
    '<option value="' +
    esc(value) +
    '"' +
    (value === selected ? ' selected' : '') +
    '>' +
    esc(label) +
    '</option>';
  const field = (id, name, values) =>
    '<label>' +
    name +
    ' <select id="orig-' +
    id +
    '">' +
    opt('', '全部', filters[id]) +
    values.map(([v, n]) => opt(v, n, filters[id])).join('') +
    '</select></label>';
  const topicCounts = new Map();
  const sectionCounts = new Map();
  const papers = new Map();
  for (const q of archiveOriginals) {
    if (
      (filters.paper && filters.paper !== q.archivePaperId) ||
      (filters.region && filters.region !== q.archiveRegion)
    )
      continue;
    const topic = byTopic.get(topicIdFor(q));
    if (!topic) continue;
    topicCounts.set(topic.id, (topicCounts.get(topic.id) || 0) + 1);
    sectionCounts.set(topic.section, (sectionCounts.get(topic.section) || 0) + 1);
  }
  const options = archiveOriginals.filter((q) => !filters.region || filters.region === q.archiveRegion);
  for (const q of options) papers.set(q.archivePaperId, q.archiveTitle);
  const done = new Set(state.attempts.map((a) => a.questionId));
  const unseen = matched.filter((q) => !done.has(q.id)).length;
  main.innerHTML =
    heading('历年原卷专项', '按原卷次序保留题图、表格和选项。确认答案后可看这份整理卷的原解析。') +
    '<div class="controls">' +
    field(
      'section',
      '模块',
      [...new Set(topics.map((t) => t.section))]
        .filter((s) => sectionCounts.has(s))
        .map((s) => [s, s + ' · ' + sectionCounts.get(s) + ' 题']),
    ) +
    field(
      'topic',
      '小类',
      topics
        .filter((t) => (!filters.section || t.section === filters.section) && topicCounts.has(t.id))
        .map((t) => [t.id, t.title + ' · ' + topicCounts.get(t.id) + ' 题']),
    ) +
    field(
      'region',
      '考区',
      regionSet.map((s) => [s, s]),
    ) +
    field('paper', '试卷', [...papers]) +
    '</div>' +
    '<section class="panel"><h2>' +
    esc(matchedTopic?.title || filters.section || '原卷练习') +
    '</h2>' +
    '<p>符合条件 ' +
    matched.length +
    ' 道，未练 ' +
    unseen +
    ' 道</p>' +
    (matched.length
      ? '<div class="actions"><label>每组 <select id="orig-size">' +
        sizes
          .filter((s, i) => i === 0 || matched.length > sizes[i - 1])
          .map((s) => opt(String(s), Math.min(s, matched.length) + ' 题', String(filters.size || 10)))
          .join('') +
        '</select></label>' +
        link('#drill/original/' + uri(filterKey(filters)), '开始刷原题', 'btn') +
        '</div>'
      : '<p class="sub">可切换模块或试卷查看其他已核验的原题。</p>') +
    '</section><div id="orig-list" class="panel previous"></div>';
  for (const id of ['section', 'topic', 'region', 'paper', 'size']) {
    const el = main.querySelector('#orig-' + id);
    if (el)
      el.onchange = () => {
        const next = { ...filters, [id]: el.value };
        if (id === 'section') delete next.topic;
        if (id === 'region') delete next.paper;
        if (id !== 'size') delete next.size;
        location.hash = '#originals/' + uri(filterKey(next));
      };
  }
  const box = main.querySelector('#orig-list');
  let page = 0;
  function draw() {
    box.innerHTML =
      matched
        .slice(page * 20, (page + 1) * 20)
        .map(
          (q) =>
            '<a class="row" href="#drill/origone/' +
            uri(q.id) +
            '"><div><small>' +
            esc(q.archiveTitle + ' · 第' + q.archiveNumber + '题') +
            '</small><strong>' +
            esc(byTopic.get(topicIdFor(q))?.title || '') +
            '</strong><small class="orig-excerpt">' +
            esc(q.stem.split('\n').slice(1).join(' ').slice(0, 68)) +
            '</small></div><span>' +
            (done.has(q.id) ? '再练' : '作答') +
            ' →</span></a>',
        )
        .join('') +
      (matched.length > 20
        ? '<div class="actions"><button class="outline" id="orig-prev" ' +
          (!page ? 'disabled' : '') +
          '>上一页</button><span>' +
          (page + 1) +
          ' / ' +
          Math.ceil(matched.length / 20) +
          '</span><button class="outline" id="orig-next" ' +
          ((page + 1) * 20 >= matched.length ? 'disabled' : '') +
          '>下一页</button></div>'
        : '');
    if (matched.length > 20) {
      box.querySelector('#orig-prev').onclick = () => {
        page--;
        draw();
      };
      box.querySelector('#orig-next').onclick = () => {
        page++;
        draw();
      };
    }
  }
  draw();
}
