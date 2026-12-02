import { originalsPage } from './ui/originals.js';
import { knowledgeStudyPage } from './ui/knowledge-study.js';
import { xingceHub, shenlunHub } from './ui/subject-hubs.js';
import { materialList } from './ui/materials.js';
import { topics } from './data/topics.js';
import { directPage } from './ui/direct-bank.js';
import { regionalPage } from './ui/regional-bank.js';
import { deckPage } from './ui/decks.js';
import { sourcePractice } from './ui/source-practice.js';
import { readingsPage } from './ui/readings.js';
import { affairsPage } from './ui/affairs.js';
import { stopPracticeClock } from './ui/practice-clock.js';
import { specialtyList, specialty, archivePage } from './ui/specialties.js';
import { paperPage } from './ui/papers.js';
import {
  main,
  dayKey,
  emap,
  esc,
  uri,
  planToday,
  reloadStored,
  STORAGE_KEY,
  heading,
  link,
  scrollToContent,
} from './ui/core.js';
import { home, methodList, methodDetail } from './ui/home.js';
import { drill } from './ui/quiz.js';
import { essayList, essayDetail } from './ui/essays.js';
import { reviewPage, recordsPage } from './ui/records.js';

let displayedDay;
function showDate() {
  displayedDay = dayKey();
  document.getElementById('mast-date').textContent = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(new Date());
}

const sectionLabels = { today: '今日计划', xingce: '行测', shenlun: '申论', affairs: '新闻时政', readings: '文章精读', records: '学习记录' };
function activeSubject(page, value) {
  if (!page || page === 'main' || page === 'today') return 'today';
  if (page === 'affairs' || page === 'readings') return page;
  if (page === 'records') return ['xingce', 'shenlun'].includes(value) ? value : 'records';
  if (page === 'archive') return value === 'shenlun' ? 'shenlun' : 'xingce';
  if (['shenlun', 'essays', 'essay', 'decks', 'readings'].includes(page)) return 'shenlun';
  return 'xingce';
}
function showBreadcrumbs(nav, page, value) {
  const crumbs = [link('#today', '砚习', 'crumb')];
  if (!page || page === nav || page === 'main')
    crumbs.push(esc(page === 'xingce' && value ? sectionLabels.xingce + ' · ' + value : sectionLabels[nav]));
  else {
    crumbs.push(link('#' + nav, sectionLabels[nav], 'crumb'));
    if (page === 'topic') {
      const topic = topics.find((item) => item.id === value);
      if (topic) crumbs.push(link('#xingce/' + uri(topic.section), topic.section, 'crumb'));
    } else if (page === 'essay' && emap.has(value)) {
      const type = emap.get(value).type;
      crumbs.push(link('#essays/' + uri(type), type, 'crumb'));
    }
    crumbs.push(esc(main.querySelector('h1')?.textContent || '练习'));
  }
  document.getElementById('breadcrumbs').innerHTML = crumbs.join('<i aria-hidden="true">/</i>');
}

function render(moveFocus = false) {
  stopPracticeClock();
  const parts = location.hash.slice(1).split('/');
  const [page, raw, extra] = parts;
  let value = '';
  try {
    value = decodeURIComponent(raw || '');
  } catch {
    value = '';
  }
  showDate();
  planToday();
  const nav = activeSubject(page, value);
  for (const element of document.querySelectorAll('[data-nav]')) {
    if (element.dataset.nav === nav) element.setAttribute('aria-current', 'page');
    else element.removeAttribute('aria-current');
  }
  if (!page || page === 'today' || page === 'main') home();
  else if (page === 'xingce') xingceHub(value);
  else if (page === 'shenlun') shenlunHub();
  else if (page === 'materials') materialList(value);
  else if (page === 'topics') specialtyList(value);
  else if (page === 'topic') specialty(value);
  else if (page === 'source') sourcePractice(value);
  else if (page === 'direct') directPage(value);
  else if (page === 'pastbank') regionalPage(value);
  else if (page === 'decks') deckPage(value);
  else if (page === 'archive') archivePage(value);
  else if (page === 'papers') paperPage();
  else if (page === 'readings') readingsPage(value);
  else if (page === 'originals') originalsPage(value);
  else if (page === 'study') knowledgeStudyPage(value);
  else if (page === 'affairs') affairsPage();
  else if (page === 'methods') methodList();
  else if (page === 'method') methodDetail(value);
  else if (page === 'essays') essayList(value);
  else if (page === 'essay') essayDetail(value);
  else if (page === 'drill') {
    let id;
    try {
      id = decodeURIComponent(extra || '');
    } catch {
      id = '';
    }
    drill(raw, id);
  } else if (page === 'review') reviewPage();
  else if (page === 'records') recordsPage(value);
  else main.innerHTML = heading('找不到这页') + link('#today', '回到今日练习', 'btn');
  showBreadcrumbs(nav, page, value);
  document.title = (main.querySelector('h1')?.textContent || '练习册') + ' · 砚习';
  if (moveFocus) scrollToContent();
}
function syncDay() {
  if (dayKey() !== displayedDay) {
    // Keep an open writing page intact across midnight. Submissions use the current date.
    if (
      location.hash.startsWith('#essay/') ||
      location.hash.startsWith('#drill/') ||
      location.hash === '#papers'
    ) {
      showDate();
      planToday();
      return;
    }
    render();
  }
}
window.addEventListener('hashchange', () => render(true));
window.addEventListener('focus', syncDay);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncDay();
});
setInterval(syncDay, 30_000);
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  reloadStored();
  // Keep the active editor and in-progress answer open when another tab writes.
  if (!/^#(essay|drill)\//.test(location.hash)) render();
});
document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  scrollToContent();
});
render();
