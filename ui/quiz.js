import { originalRound } from './originals.js';
import { archiveSolution, bindArchiveMedia, hasOriginalMedia } from './archive-media.js';
import { isExamQuestion } from '../lib/bank-inventory.js';
import { materialSet } from './materials.js';
import { specialtyRound, specialtySources } from '../lib/specialty-practice.js';
import { directSession } from './direct-bank.js';
import { figureStem, figureChoice } from './figures.js';
import { topics, topicIdFor } from '../data/topics.js';
import { originLabel } from './specialties.js';
import { startPracticeClock, stopPracticeClock, formatTime } from './practice-clock.js';
import {
  main,
  state,
  dayKey,
  planToday,
  dailyProgress,
  getMistakes,
  questions,
  qmap,
  mmap,
  titleOf,
  labels,
  heading,
  esc,
  uri,
  link,
  back,
  persist,
  questionSources,
  scrollToContent,
} from './core.js';
import { recordAttempt } from '../lib/planner.js';

export function drill(mode, id) {
  const plan = planToday(),
    progress = dailyProgress(plan);
  const attempted = new Set(state.attempts.map((a) => a.questionId));
  const practiceOrder = (a, b) =>
    Number(attempted.has(a.id)) - Number(attempted.has(b.id)) ||
    Number(isExamQuestion(b)) - Number(isExamQuestion(a));
  let items = [],
    title = '行测练习',
    returnTo = '#today',
    viewOnly = false;
  if (mode === 'original') {
    title = '历年原卷专项';
    returnTo = '#originals/' + uri(id);
    items = originalRound(id, state.attempts).map(question => ({ question, reason: question.archiveTitle + ' · 第' + question.archiveNumber + '题' }));
  } else if (mode === 'origone' && qmap.get(id)?.originalMedia) {
    const q = qmap.get(id);
    returnTo = '#originals/' + uri('topic~' + q.topicId);
    items = [{ question: q, reason: q.archiveTitle + ' · 第' + q.archiveNumber + '题' }];
  } else if (mode === 'material') {
    const set = materialSet(id);
    title = set?.title || '材料组';
    returnTo = set ? '#materials/' + uri(set.section) : '#materials';
    items = (set?.items || []).map((question) => ({ question, reason: '同一材料连续作答' }));
  } else if (mode === 'direct') {
    title = '直接刷题';
    returnTo = '#direct/' + uri(id || 'all');
    items = directSession(id, state.attempts).map((question) => ({
      question,
      reason: originLabel(question),
    }));
  } else if (mode === 'topic') {
    const round = specialtyRound(questions, state.attempts, id);
    const topic = topics.find((t) => t.id === round.topicId);
    title = topic?.title || '专项练习';
    returnTo = topic ? '#topic/' + uri(topic.id) : '#topics';
    items = round.items.map((question) => ({
      question,
      reason: specialtySources[round.source] + (round.unseen ? ' · 未练题' : ' · 重练'),
    }));
  } else if (mode === 'daily') {
    title = '每日行测';
    viewOnly = progress.done === progress.items.length;
    const remaining = viewOnly
      ? progress.items
      : progress.items.filter((i) => !progress.answered.has(i.id));
    items = remaining.map((i) => ({ question: qmap.get(i.id), reason: i.reason }));
  } else if (mode === 'method' && mmap.has(id)) {
    title = titleOf(id);
    returnTo = '#method/' + uri(id);
    items = questions
      .filter((q) => q.methodId === id)
      .sort(practiceOrder)
      .map((question) => ({
        question,
        reason: attempted.has(question.id) ? '同法巩固' : '同法专项练习',
      }));
  } else if (mode === 'one' && qmap.has(id)) {
    items = [{ question: qmap.get(id), reason: '自主选题' }];
    returnTo = '#topic/' + uri(topicIdFor(qmap.get(id)));
  } else if (mode === 'wrong') {
    title = '错题重练';
    returnTo = '#review';
    items = getMistakes(state)
      .filter((m) => qmap.has(m.questionId) && (!id || id === m.questionId))
      .map((m) => ({ question: qmap.get(m.questionId), reason: '间隔复习 · 下次到期 ' + m.nextDue }));
  }
  let index = 0,
    selected = null,
    locked = false,
    score = 0;
  let elapsedMs = null,
    totalMs = 0,
    finishClock = null;
  function finished() {
    const essay = plan.essayId;
    main.innerHTML =
      '<div class="quiz">' +
      back(returnTo, '返回') +
      heading(items.length ? '本组练习完成' : '暂无待练题目') +
      '<div class="panel"><h2>' +
      (viewOnly
        ? '已回顾 ' + items.length + ' 道题'
        : items.length
          ? '本组答对 ' + score + ' / ' + items.length + ' 题'
          : '本次没有可展示的题目') +
      '</h2>' +
      (!viewOnly ? '<p class="sub">本组有效用时 ' + formatTime(totalMs) + '</p>' : '') +
      '<div class="actions">' +
      (mode === 'daily' && essay ? link('#essay/' + uri(essay), '进入今日申论', 'btn') : '') +
      link('#review', '查看错题与弱项') +
      link('#today', '回到今日练习') +
      '</div></div></div>';
    scrollToContent();
  }
  function render() {
    stopPracticeClock();
    if (index >= items.length) return finished();
    const { question: q, reason } = items[index];
    if (viewOnly) {
      const previous = state.attempts.findLast(
        (a) => (a.planDay ?? a.day) === plan.day && a.questionId === q.id,
      );
      selected = Number(previous?.choice);
      elapsedMs = previous?.elapsedMs ?? null;
      locked = true;
    }
    const topic = topics.find((t) => t.id === topicIdFor(q));
    const correct = selected === q.answer;
    const overnight = mode === 'daily' && plan.day !== dayKey();
    const methodHref = topic ? '#topic/' + uri(topic.id) : '#method/' + uri(q.methodId);
    const other = locked && !correct && topic
      ? questions.filter((x) => x.id !== q.id && topicIdFor(x) === topic.id).sort(practiceOrder)[0]
      : null;
    const total = mode === 'daily' ? progress.items.length : items.length;
    const position = index + 1 + (mode === 'daily' && !viewOnly ? progress.done : 0);
    const options = q.options
      .map((s, i) => {
        const style = locked
          ? i === q.answer
            ? ' correct'
            : i === selected
              ? ' wrong'
              : ''
          : i === selected
            ? ' selected'
            : '';
        const mark = locked
          ? i === q.answer
            ? '（正确答案）'
            : i === selected
              ? '（你的选择）'
              : ''
          : '';
        return (
          '<button type="button" class="choice' +
          style +
          '" data-choice="' +
          i +
          '" aria-label="选择 ' + labels[i] + '" aria-pressed="' +
          (i === selected) +
          '" ' +
          (locked ? 'disabled' : '') +
          '><span class="letter">' +
          labels[i] +
          '</span><span>' +
          figureChoice(q, i) +
          mark +
          '</span></button>'
        );
      })
      .join('');
    main.innerHTML =
      '<div class="quiz">' +
      back(returnTo, '返回') +
      '<header class="head"><span class="eyebrow">' +
      esc(title) +
      '　/　第 ' +
      position +
      ' 题，共 ' +
      total +
      ' 题</span><h1>' +
      esc(topic?.title || titleOf(q.methodId)) +
      '</h1></header>' +
      '<section class="panel"><div class="inline between"><span class="pill">' +
      esc(q.originalMedia ? q.archiveTitle || '历年原题' : originLabel(q) + ' · ' + q.difficulty) +
      '</span><span class="sub">' +
      esc(reason) +
      '</span></div>' +
      (locked
        ? elapsedMs === null
          ? ''
          : '<p class="sub">本题用时 ' + formatTime(elapsedMs) + '</p>'
        : '<div class="qclock inline"><span>本题用时 <time>00:00</time></span><button class="light-btn" type="button">暂停计时</button></div>') +
      '<div class="question">' +
      figureStem(q) +
      '</div><div class="choices" role="group" aria-label="答案选项">' +
      options +
      '</div>' +
      (locked
        ? '<div class="feedback" role="region" aria-label="本题解析" tabindex="-1"><h3>' +
          (correct ? '回答正确' : '正确答案 ' + labels[q.answer]) +
          '</h3>' +
          (hasOriginalMedia(q) ? archiveSolution(q) : '<p>' + esc(q.explanation) + '</p>') +
          (overnight && !viewOnly
            ? '<p class="sub">本题计入原计划，学习记录按实际提交日期保存。</p>'
            : '') +
          questionSources(q) +
          '<div class="actions">' +
          link(methodHref, '回看解题方法', 'textlink') +
          (!correct && other ? link('#drill/one/' + uri(other.id), '换一道同法题', 'textlink') : '') +
          '</div></div>'
        : '') +
      '<div class="actions"><button class="btn" id="quiz-submit" ' +
      (!locked && selected === null ? 'disabled' : '') +
      '>' +
      (locked
        ? overnight
          ? '进入今天的计划'
          : index + 1 === items.length
            ? '查看小结'
            : '下一题　→'
        : '确认答案') +
      '</button></div></section></div>';
    bindArchiveMedia(main);
    main.querySelectorAll('[data-choice]').forEach(
      (b) =>
        (b.onclick = () => {
          selected = Number(b.dataset.choice);
          main.querySelectorAll('[data-choice]').forEach((el) => {
            const picked = el === b;
            el.classList.toggle('selected', picked);
            el.setAttribute('aria-pressed', String(picked));
          });
          main.querySelector('#quiz-submit').disabled = false;
        }),
    );
    if (!locked)
      finishClock = startPracticeClock(main.querySelector('.qclock'), location.hash + '/' + q.id);
    const submit = main.querySelector('#quiz-submit');
    submit.onclick = () => {
      if (locked) {
        if (mode === 'daily' && plan.day !== dayKey()) {
          location.hash = '#today';
          return;
        }
        index++;
        selected = null;
        locked = false;
        render();
        scrollToContent();
        return;
      }
      if (selected === null) return;
      elapsedMs = finishClock();
      totalMs += elapsedMs;
      locked = true;
      if (selected === q.answer) score++;
      attempted.add(q.id);
      recordAttempt(state, {
        questionId: q.id,
        methodId: q.methodId,
        choice: selected,
        correct: selected === q.answer,
        elapsedMs,
        day: dayKey(),
        ...(mode === 'daily' ? { planDay: plan.day } : {}),
      });
      persist();
      render();
      const feedback = main.querySelector('.feedback');
      feedback.focus({ preventScroll: true });
      feedback.scrollIntoView({ block: 'start' });
    };
  }
  render();
}
