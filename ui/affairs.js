import { affairs, affairsStatus } from '../data/affairs.js';
import { main, esc, heading, link } from './core.js';

const rss = 'https://stepuuu.github.io/gongkao-lianxi/affairs.xml';
const dates = [...new Set(affairs.map(item => item.date))].sort().reverse();
const months = [...new Set(dates.map(date => date.slice(0, 7)))];

function monthLabel(value) {
  const [year, month] = value.split('-');
  return year + ' 年 ' + Number(month) + ' 月';
}

function articleView(item, index) {
  const url = esc(item.url);
  return '<article class="panel" data-article="' + index + '"><div class="eyebrow">' + esc(item.topic) + ' · 发布于 ' +
    esc(item.date) + '</div><h3>' + esc(item.title) + '</h3><div data-reading><p class="prose"><strong>报道事实</strong>　' +
    esc(item.fact) + '</p><p class="note"><strong>备考推断</strong>　' + esc(item.focus) + '</p></div>' +
    '<div class="actions"><a class="textlink" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
    esc(item.source) + ' · 阅读原文 ↗</a><button class="outline" type="button" data-test>开始自测</button></div>' +
    '<div data-exercise hidden></div></article>';
}

function bindTest(article, item) {
  const toggle = article.querySelector('[data-test]');
  const reading = article.querySelector('[data-reading]');
  const exercise = article.querySelector('[data-exercise]');
  toggle.onclick = () => {
    exercise.hidden = !exercise.hidden;
    reading.hidden = !exercise.hidden;
    article.querySelector('h3').hidden = !exercise.hidden;
    toggle.textContent = exercise.hidden ? '开始自测' : '返回精读';
    if (exercise.hidden) return;
    const quiz = item.quiz;
    const choices = quiz.options
      ? '<div class="choices">' + quiz.options.map((text, index) =>
        '<button type="button" class="choice" data-choice="' + index + '">' + String.fromCharCode(65 + index) + '　' + esc(text) + '</button>').join('') + '</div>'
      : '<label class="stack">我的回答<textarea rows="3" placeholder="先回忆，再核对"></textarea></label><button type="button" class="outline" data-reveal>核对要点</button>';
    exercise.innerHTML = '<h4 tabindex="-1">' + esc(quiz.prompt) + '</h4>' + choices + '<p data-result role="status"></p>';
    exercise.querySelector('h4').focus();
    const result = exercise.querySelector('[data-result]');
    if (!quiz.options) {
      exercise.querySelector('[data-reveal]').onclick = () => {
        const input = exercise.querySelector('textarea');
        const provided = input.value.trim();
        if (!provided) { result.textContent = '请先写下答案，再核对要点。'; input.focus(); return; }
        const normalize = value => value.normalize('NFKC').replace(/[《》“”\s。]/gu, '');
        const prefix = quiz.solution && normalize(provided) === normalize(quiz.solution) ? '回答正确。' : '参考要点　';
        result.textContent = prefix + quiz.explanation;
      };
      return;
    }
    for (const choice of exercise.querySelectorAll('[data-choice]')) {
      choice.onclick = () => {
        const right = Number(choice.dataset.choice) === quiz.answer;
        for (const option of exercise.querySelectorAll('[data-choice]')) {
          option.disabled = true;
          if (Number(option.dataset.choice) === quiz.answer) option.classList.add('correct');
        }
        if (!right) choice.classList.add('wrong');
        result.textContent = (right ? '回答正确。' : '正确答案是 ' + String.fromCharCode(65 + quiz.answer) + '。') + quiz.explanation;
      };
    }
  };
}

export function affairsPage() {
  main.innerHTML = heading('每日新闻与时政', '按日看官方报道，按月复习考点。每条报道都有原文和自测题。');
  if (!dates.length) {
    main.insertAdjacentHTML('beforeend', '<p class="empty">暂时没有可核对的报道。</p>');
    return;
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const todayCount = affairs.filter(item => item.date === today).length;
  const checkedAt = affairsStatus?.checkedAt && new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(affairsStatus.checkedAt));
  const failedSources = affairsStatus?.sources?.filter(source => !source.ok).map(source => source.name) || [];
  const latest = todayCount ? '今日已收录 ' + todayCount + ' 篇报道' : '最新收录日期 ' + dates[0] + '，今日暂未收录新报道';
  main.insertAdjacentHTML('beforeend', '<section class="panel"><strong>' + latest + '</strong>' +
    (checkedAt ? '<p class="sub">最近核查 北京时间 ' + esc(checkedAt) + ' · 计划每天 10:17、19:17 更新，实际时间以核查记录为准。</p>' : '') +
    (failedSources.length ? '<p class="sub">本次未能读取 ' + esc(failedSources.join('、')) + '，已保留历史报道。</p>' : '') +
    '<div class="actions">' + link('#readings', '人民日报等优秀文章精读 →', 'textlink') + '</div></section>');
  const [, selection, period] = location.hash.split('/');
  let mode = selection === 'month' && months.includes(period) ? 'month' : 'day';
  let day = selection === 'day' && dates.includes(period) ? period : dates[0];
  let month = mode === 'month' ? period : day.slice(0, 7);
  main.insertAdjacentHTML('beforeend', '<div class="inline"><button type="button" class="btn" data-mode="day">每日精读</button>' +
    '<button type="button" class="outline" data-mode="month">月度考点</button>' +
    link(rss, '订阅 RSS ↗', 'textlink') + '</div><p class="sub">用 RSS 阅读器订阅可接收每日精读，每月首日另发上月汇总。</p><div id="affairs-body"></div>');
  const outlet = main.querySelector('#affairs-body');
  function render() {
    const periodHash = '#affairs/' + mode + '/' + (mode === 'day' ? day : month);
    if (location.hash !== '#affairs' && location.hash !== periodHash) history.replaceState(null, '', periodHash);
    for (const button of main.querySelectorAll('[data-mode]')) {
      const active = mode === button.dataset.mode;
      button.className = active ? 'btn' : 'outline';
      button.setAttribute('aria-pressed', String(active));
    }
    const daily = mode === 'day', selected = daily ? day : month;
    const options = (daily ? dates : months).map(value => '<option value="' + value + '"' +
      (selected === value ? ' selected' : '') + '>' + (daily ? value : monthLabel(value)) + '</option>').join('');
    const items = affairs.filter(item => daily ? item.date === day : item.date.startsWith(month));
    const topics = [...new Set(items.map(item => item.topic))];
    const controls = '<div class="controls"><label for="affairs-period">' + (daily ? '报道日期' : '归档月份') +
      '</label><select id="affairs-period">' + options + '</select></div>';
    if (daily) {
      const status = dates[0] < today && day === dates[0] ? '<p class="sub">截至北京时间 ' + today + '，本站最新收录的报道发布于 ' + day + '。</p>' : '';
      outlet.innerHTML = controls + status + '<div class="section-title"><h2>' + day + ' 精读</h2><span>' +
        items.length + ' 篇</span></div><div class="stack">' + items.map(articleView).join('') + '</div>';
      for (const article of outlet.querySelectorAll('[data-article]')) bindTest(article, items[Number(article.dataset.article)]);
    } else {
      const days = new Set(items.map(item => item.date));
      outlet.innerHTML = controls + '<div class="section-title"><h2>' + monthLabel(month) + ' 复习提要</h2></div>' +
        '<p class="lead">收录 ' + days.size + ' 个报道日、' + items.length + ' 篇报道，涉及 ' + topics.length + ' 个专题。</p><div class="stack">' +
        topics.map(topic => '<section class="panel"><h3>' + esc(topic) + '</h3>' +
          items.filter(item => item.topic === topic).map(item => '<div class="source"><strong>' + esc(item.title) +
            '</strong><p class="prose">' + esc(item.fact) + '</p><p class="note">复习要点　' + esc(item.focus) + '</p><a class="textlink" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">阅读原文 ↗</a> <button type="button" class="outline" data-day="' + item.date +
            '">' + item.date + ' · 当日精读与自测</button></div>').join('') + '</section>').join('') + '</div>';
      for (const button of outlet.querySelectorAll('[data-day]')) {
        button.onclick = () => { day = button.dataset.day; mode = 'day'; render(); outlet.querySelector('select').focus(); };
      }
    }
    outlet.querySelector('select').onchange = event => {
      if (daily) day = event.target.value;
      else month = event.target.value;
      render();
      outlet.querySelector('select').focus();
    };
  }
  for (const button of main.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      if (mode === 'month') month = day.slice(0, 7);
      else if (!day.startsWith(month)) day = dates.find(value => value.startsWith(month));
      render();
    };
  }
  render();
}
