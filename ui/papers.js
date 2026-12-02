import { archiveSolution, bindArchiveMedia, hasOriginalMedia } from './archive-media.js';
import { isExamQuestion } from '../lib/bank-inventory.js';
import { figureStem, figureChoice } from './figures.js';
import { topics, topicIdFor } from '../data/topics.js';
import {
  duration,
  finishPaper,
  origins,
  paperScore,
  poolsFor,
  sections,
  setChoice,
  startPaper,
  validatePapers,
} from '../lib/papers.js';
import {
  main,
  state,
  questions,
  dayKey,
  esc,
  uri,
  heading,
  back,
  link,
  persist,
  reloadStored,
  questionSources,
  scrollToContent,
} from './core.js';

const topicSections = new Map(topics.map((topic) => [topic.id, topic.section]));
const sectionOf = (q) => topicSections.get(topicIdFor(q));
const examHref = (paper) => '#papers/' + uri(paper.id);
const findPaper = (id) => state.papers?.exams.find((p) => p.id === id);
const sourceLabel = (q) => q.origin === 'original' && q.practiceLevel === 'exam'
  ? '原创考场模拟' : origins[q.origin] + (q.adapted ? '（改述）' : '');
const letter = (index) => String.fromCharCode(65 + index);
const dateText = (time) =>
  new Date(time).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
let timer;

function historyList() {
  const exams = [...(state.papers?.exams || [])].reverse();
  if (!exams.length) return '';
  return (
    '<section class="panel previous"><h2>我的试卷</h2>' +
    exams
      .map((paper) => {
        const complete = paper.finishedAt !== null;
        const { correct, total } = paperScore(state.papers, paper);
        return (
          '<a class="row" href="' +
          esc(examHref(paper)) +
          '"><div><strong>' +
          esc(dateText(paper.startedAt)) +
          ' · ' +
          total +
          ' 题</strong><small>' +
          (complete ? '答对 ' + correct + ' 题 · 用时 ' + duration(paper) : '尚未交卷') +
          '</small></div><span>' +
          (complete ? '查看解析' : '继续答题') +
          ' →</span></a>'
        );
      })
      .join('') +
    '</section>'
  );
}

function configure() {
  main.innerHTML =
    heading('自主组卷', '按模块选题量，随机抽取一份试卷。开卷即开始计时，交卷后逐题查看解析。') +
    '<form class="panel" id="paper-config"><div class="inline between"><h2>组卷设置</h2><label>题源　<select class="select" name="origin">' +
    '<option value="exam">考场专项（历年题、官方例题与仿真题）</option>' +
    Object.entries(origins)
      .map(([key, value]) => '<option value="' + key + '">' + value + '</option>')
      .join('') +
    '</select></label></div><div class="paper-counts"></div><div class="actions"><button class="btn" type="submit">生成试卷并计时</button><span class="sub" id="paper-total" role="status"></span></div></form>' +
    historyList();
  const form = main.querySelector('#paper-config');
  let pools;
  function counts() {
    return Object.fromEntries(
      sections.map((section, i) => [section, Number(form.elements['count' + i].value)]),
    );
  }
  function showTotal() {
    const total = Object.values(counts()).reduce((a, b) => a + b, 0);
    const valid = total > 0 && form.checkValidity();
    form.querySelector('[type=submit]').disabled = !valid;
    form.querySelector('#paper-total').textContent = valid
      ? '共 ' + total + ' 题，每题 1 分'
      : total === 0
        ? '请至少选择 1 道题。'
        : '题量须为整数，并在可选范围内。';
  }
  function displayPools() {
    const previous = pools ? counts() : {};
    const origin = form.elements.origin.value;
    pools = origin === 'exam'
      ? poolsFor(questions.filter(isExamQuestion), sectionOf)
      : poolsFor(questions, sectionOf, origin);
    form.querySelector('.paper-counts').innerHTML = sections
      .map((section, i) => {
        const max = pools.get(section).length;
        const count = Math.max(0, Math.min(Math.floor(previous[section] ?? 2), max));
        return (
          '<div class="row"><div><label for="paper-count-' +
          i +
          '"><strong>' +
          section +
          '</strong></label><span class="sub" id="paper-limit-' +
          i +
          '">可选 ' +
          max +
          ' 题</span></div><input class="select" type="number" inputmode="numeric" aria-describedby="paper-limit-' +
          i +
          '" id="paper-count-' +
          i +
          '" name="count' +
          i +
          '" min="0" max="' +
          max +
          '" step="1" value="' +
          count +
          '"' +
          (max ? '' : ' disabled') +
          '></div>'
        );
      })
      .join('');
    showTotal();
  }
  form.elements.origin.onchange = displayPools;
  form.oninput = showTotal;
  displayPools();
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    reloadStored();
    const active = state.papers?.exams.find((p) => p.finishedAt === null);
    if (active) {
      location.hash = examHref(active);
      return;
    }
    try {
      const paper = startPaper(state, pools, counts(), { id: crypto.randomUUID() });
      persist();
      location.hash = examHref(paper);
    } catch (error) {
      form.querySelector('#paper-total').textContent = error.message;
    }
  };
}

function currentPaper(id) {
  reloadStored();
  const paper = findPaper(id);
  if (!paper || paper.finishedAt !== null) {
    paperPage();
    return null;
  }
  return paper;
}

function answerSheet(paper) {
  return (
    '<details class="panel previous" id="paper-sheet" open><summary>答题卡 · 已答 <span id="paper-answered"></span> / ' +
    paper.items.length +
    ' 题</summary><p class="sub">带 ✓ 的题目已有答案，点击题号可以跳转。</p><div class="inline paper-numbers">' +
    paper.items
      .map(
        (_, i) =>
          '<button type="button" class="' +
          (paper.cursor === i ? 'btn' : 'outline') +
          '" data-position="' +
          i +
          '"' +
          (paper.cursor === i ? ' aria-current="step"' : '') +
          '></button>',
      )
      .join('') +
    '</div></details>'
  );
}

function workbench(paper, sheetOpen = true) {
  clearInterval(timer);
  const { id, cursor, items, choices } = paper;
  const q = state.papers.questions[items[cursor]];
  main.innerHTML =
    '<div class="quiz">' +
    heading('组卷练习') +
    '<section class="panel"><div class="inline between"><span class="eyebrow">' +
    esc(q.section) +
    ' · 第 ' +
    (cursor + 1) +
    ' / ' +
    items.length +
    ' 题</span><span>已用时 <time id="paper-clock" role="timer">' +
    duration(paper) +
    '</time></span></div><p class="sub">题源 · ' +
    esc(sourceLabel(q)) +
    '</p><div class="question" id="paper-stem" tabindex="-1">' +
    figureStem(q) +
    '</div><div class="choices" role="group" aria-label="本题选项">' +
    q.options
      .map(
        (opt, i) =>
          '<button class="choice" type="button" data-choice="' +
          i +
          '" aria-label="选择 ' + letter(i) + '"><span class="letter">' +
          letter(i) +
          '</span><span>' +
          figureChoice(q, i) +
          '</span></button>',
      )
      .join('') +
    '</div><div class="actions"><button class="outline" id="paper-prev"' +
    (cursor ? '' : ' disabled') +
    '>上一题</button><button class="outline" id="paper-next"' +
    (cursor + 1 < items.length ? '' : ' disabled') +
    '>下一题</button><button class="textlink" id="paper-clear">清除本题选择</button></div></section>' +
    answerSheet(paper) +
    '<div class="actions"><button id="paper-finish" class="btn">交卷并查看解析</button>' +
    link('#papers/history', '我的试卷', 'textlink') +
    '</div></div>';
  bindArchiveMedia(main);
  const clock = main.querySelector('#paper-clock');
  timer = setInterval(() => {
    if (!clock.isConnected) {
      clearInterval(timer);
      return;
    }
    clock.textContent = duration(paper);
  }, 500);
  const sheet = main.querySelector('#paper-sheet');
  sheet.open = sheetOpen;
  function paint(answers) {
    for (const button of main.querySelectorAll('[data-choice]')) {
      const chosen = Number(button.dataset.choice) === answers[cursor];
      button.classList.toggle('selected', chosen);
      button.setAttribute('aria-pressed', String(chosen));
    }
    main.querySelector('#paper-clear').disabled = answers[cursor] === null;
    main.querySelector('#paper-answered').textContent = answers.filter((a) => a !== null).length;
    for (const button of sheet.querySelectorAll('[data-position]')) {
      const index = Number(button.dataset.position);
      button.textContent = index + 1 + (answers[index] === null ? '' : ' ✓');
      button.setAttribute(
        'aria-label',
        '第 ' + (index + 1) + ' 题，' + (answers[index] === null ? '未作答' : '已作答'),
      );
    }
  }
  function choose(choice) {
    const live = currentPaper(id);
    if (!live) return;
    setChoice(state.papers, live, cursor, choice);
    live.cursor = cursor;
    persist();
    paint(live.choices);
  }
  function jump(to) {
    const live = currentPaper(id);
    if (!live) return;
    live.cursor = to;
    persist();
    workbench(live, sheet.open);
    main.querySelector('#paper-stem').focus();
  }
  paint(choices);
  main
    .querySelectorAll('[data-choice]')
    .forEach((b) => (b.onclick = () => choose(Number(b.dataset.choice))));
  main.querySelector('#paper-clear').onclick = () => choose(null);
  main.querySelector('#paper-prev').onclick = () => jump(cursor - 1);
  main.querySelector('#paper-next').onclick = () => jump(cursor + 1);
  sheet
    .querySelectorAll('[data-position]')
    .forEach((b) => (b.onclick = () => jump(Number(b.dataset.position))));
  main.querySelector('#paper-finish').onclick = () => {
    const live = currentPaper(id);
    if (!live) return;
    const { blank } = paperScore(state.papers, live);
    if (
      !window.confirm(
        (blank ? '还有 ' + blank + ' 题未作答，将计为 0 分并加入错题。' : '全部题目已作答。') +
          '确认交卷并结束计时？',
      )
    )
      return;
    const now = Date.now();
    if (!currentPaper(id)) return;
    finishPaper(state, id, now, dayKey(new Date(now)));
    persist();
    if (location.hash !== examHref(live)) location.hash = examHref(live);
    else paperPage();
    scrollToContent();
  };
}

function result(paper) {
  const store = state.papers;
  const { total, correct, wrong, blank } = paperScore(store, paper);
  main.innerHTML =
    back('#papers', '自主组卷') +
    heading('试卷复盘', dateText(paper.startedAt) + ' 开始 · ' + dateText(paper.finishedAt) + ' 交卷') +
    '<section class="panel"><div class="gridstats"><div><b>' +
    correct +
    ' / ' +
    total +
    '</b><small>卷面得分</small></div><div><b>' +
    duration(paper) +
    '</b><small>总用时</small></div></div><p class="sub">答对 ' +
    correct +
    ' 题 · 答错 ' +
    wrong +
    ' 题 · 未答 ' +
    blank +
    ' 题</p><div class="actions">' +
    link('#papers', '再组一份', 'btn') +
    link('#review', '打开错题本') +
    '</div></section><div class="section-title"><h2>逐题解析</h2><small>共 ' +
    total +
    ' 题</small></div><div class="stack">' +
    paper.items
      .map((key, i) => {
        const q = store.questions[key],
          choice = paper.choices[i];
        const status = choice === null ? '未答' : choice === q.answer ? '答对' : '答错';
        return (
          '<details class="panel compact"' +
          (i === 0 ? ' open' : '') +
          '><summary>第 ' +
          (i + 1) +
          ' 题 · ' +
          esc(q.section) +
          ' · ' +
          status +
          '</summary><div class="question">' +
          figureStem(q) +
          '</div><div class="choices">' +
          q.options
            .map(
              (opt, n) =>
                '<div class="choice' +
                (n === q.answer ? ' correct' : n === choice ? ' wrong' : '') +
                '"><span class="letter">' +
                letter(n) +
                '</span><span>' +
                figureChoice(q, n) +
                (n === q.answer ? '（正确答案）' : '') +
                (n === choice ? '（你的选择）' : '') +
                '</span></div>',
            )
            .join('') +
          '</div><div class="feedback"><h3>正确答案 ' +
          letter(q.answer) +
          ' · 你的选择 ' +
          (choice === null ? '未作答' : letter(choice)) +
          '</h3>' +
          (hasOriginalMedia(q) ? archiveSolution(q) : '<p class="prose">' + esc(q.explanation) + '</p>') +
          '<p class="sub">题源 · ' +
          esc(sourceLabel(q)) +
          '</p>' +
          questionSources(q) +
          '</div></details>'
        );
      })
      .join('') +
    '</div>';
  bindArchiveMedia(main);
}

export function paperPage() {
  clearInterval(timer);
  try {
    validatePapers(state.papers);
  } catch (error) {
    main.innerHTML = heading('套卷记录无法读取', error.message) + link('#records', '管理学习备份');
    return;
  }
  let id;
  try {
    id = decodeURIComponent(location.hash.split('/')[1] || '');
  } catch {
    id = '';
  }
  if (id === 'history') {
    main.innerHTML =
      back('#papers', '自主组卷') +
      heading('套卷记录') +
      (historyList() || '<p class="empty">尚无组卷记录。</p>');
    return;
  }
  const paper = id ? findPaper(id) : state.papers?.exams.find((p) => p.finishedAt === null);
  if (id && !paper) {
    main.innerHTML = heading('找不到这份试卷') + back('#papers', '自主组卷');
    return;
  }
  if (!paper) configure();
  else if (paper.finishedAt === null) workbench(paper);
  else result(paper);
}
