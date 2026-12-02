import { questions, essays, historicalVariants } from '../data/catalog.js';
import { methods } from '../data/methods.js';
import {
  createState,
  dayKey,
  ensurePlan,
  getMistakes,
  getWeaknesses,
  loadState,
  saveState,
  STORAGE_KEY,
} from '../lib/planner.js';

export { questions, methods, essays, dayKey, getMistakes, getWeaknesses, STORAGE_KEY };
export const qmap = new Map([...questions, ...historicalVariants].map((q) => [q.id, q]));
export const mmap = new Map(methods.map((m) => [m.id, m]));
export const emap = new Map(essays.map((e) => [e.id, e]));
export const main = document.getElementById('main');
export let state;
const alert = document.getElementById('storage-alert');
let writable = true;
function storageError(error) {
  alert.hidden = false;
  alert.textContent = '本机保存遇到问题。' + error.message + '。可以在「学习记录」导出本次练习。';
}
try {
  state = loadState(localStorage);
} catch (error) {
  state = createState();
  writable = false;
  storageError(error);
}
export function persist() {
  if (!writable) return false;
  try {
    saveState(localStorage, state);
    return true;
  } catch (error) {
    writable = false;
    storageError(error);
    return false;
  }
}
export function restore(next) {
  saveState(localStorage, next, { replace: true });
  state = next;
  writable = true;
  alert.hidden = true;
}
export function reloadStored() {
  if (!writable) return;
  try {
    state = loadState(localStorage);
  } catch (error) {
    writable = false;
    storageError(error);
  }
}
export function planToday() {
  const day = dayKey();
  const existing = state.plans[day];
  if (existing?.coverageVersion === 1 && existing.items.every(item => qmap.has(item.id))) return existing;
  const plan = ensurePlan(state, day, questions, essays);
  persist();
  return plan;
}
export function dailyProgress(plan) {
  const answered = new Set(
    state.attempts.filter((a) => (a.planDay ?? a.day) === plan.day).map((a) => a.questionId),
  );
  const items = plan.items.filter((i) => qmap.has(i.id));
  const done = items.filter((i) => answered.has(i.id)).length;
  const essayDone = state.essayAttempts.some((a) => a.day === plan.day && a.essayId === plan.essayId);
  return { items, answered, done, essayDone };
}
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => entities[c]);
export const uri = (value) => encodeURIComponent(value);
export const titleOf = (id) => mmap.get(id)?.title || '历史方法';
export function heading(title, desc = '') {
  return (
    '<header class="head"><h1>' +
    esc(title) +
    '</h1>' +
    (desc ? '<p class="lead">' + esc(desc) + '</p>' : '') +
    '</header>'
  );
}
export function link(href, label, style = 'outline') {
  return '<a class="' + style + '" href="' + esc(href) + '">' + esc(label) + '</a>';
}
export function section(title, right = '') {
  return '<div class="section-title"><h2>' + esc(title) + '</h2>' + right + '</div>';
}
export function back(href, label) {
  return link(href, '← ' + label, 'back');
}
export function sourceList(sources = []) {
  return sources
    .filter((s) => /^https?:\/\//.test(s.url))
    .map(
      (s) =>
        '<div class="source"><a target="_blank" rel="noopener noreferrer" href="' +
        esc(s.url) +
        '">' +
        esc(s.title) +
        ' ↗</a>' +
        (s.note ? '<p class="sub">' + esc(s.note) + '</p>' : '') +
        '</div>',
    )
    .join('');
}
export function questionSources(q) {
  const entries = [];
  if (q.sourceUrl)
    entries.push({
      title: q.sourceTitle || '查看来源',
      url: q.sourceUrl,
      note: q.optionNote && !q.sourceTitle?.includes(q.optionNote) ? q.optionNote : '',
    });
  if (q.keyUrl && q.keyUrl !== q.sourceUrl)
    entries.push({ title: q.keyTitle || '核对参考解析（请按选项内容对照）', url: q.keyUrl });
  return sourceList(entries);
}
let noticeTimer;
export function notify(message) {
  document.querySelector('#notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    document.querySelector('#notice').textContent = '';
  }, 4500);
}
export const labels = ['A', 'B', 'C', 'D'];
export function scrollToContent() {
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
export function formatRange(e) {
  return e.minWords ? e.minWords + '–' + e.maxWords + ' 字' : e.maxWords + ' 字以内';
}
