import { formatTime } from './practice-clock.js';
import {
  main,
  state,
  dayKey,
  dailyProgress,
  getMistakes,
  getWeaknesses,
  methods,
  questions,
  qmap,
  mmap,
  emap,
  heading,
  section,
  titleOf,
  labels,
  link,
  esc,
  uri,
  restore,
  notify,
} from './core.js';
import { exportBackup, getFocus, parseBackup } from '../lib/planner.js';

const questionLink = (id) => '#drill/one/' + uri(id);
const essayLink = (id) => '#essay/' + uri(id);
const shortText = (value, limit = 80) => (value.length > limit ? value.slice(0, limit) + '…' : value);
const pill = (label, warm = false) =>
  '<span class="pill' + (warm ? ' warm' : '') + '">' + esc(label) + '</span>';

function methodRow(row) {
  const method = mmap.get(row.methodId);
  const accuracy = Math.round(row.accuracy * 100);
  return (
    '<div class="row"><div><strong>' +
    esc(method?.title || '历史方法') +
    '</strong>' +
    '<div class="sub">独立作答 ' +
    row.attempts +
    ' 次 · 累计正确率 ' +
    accuracy +
    '%</div>' +
    '<div class="sub">最近 ' +
    row.recentAttempts +
    ' 次中错 ' +
    row.recentWrong +
    ' 次</div></div>' +
    (method ? link('#method/' + uri(method.id), '查看方法', 'textlink') : '') +
    '</div>'
  );
}

function mistakeCard(miss, today, seen) {
  const q = qmap.get(miss.questionId);
  const siblings = q
    ? questions.filter((other) => other.methodId === q.methodId && other.id !== q.id)
    : [];
  const fresh = siblings.find((other) => !seen.has(other.id));
  const transfer = fresh || siblings[0];
  return (
    '<article class="panel"><div class="inline between"><span class="eyebrow">' +
    esc(titleOf(q?.methodId || miss.methodId)) +
    '</span>' +
    pill(miss.nextDue <= today ? '已到复习日' : '等待复习', miss.nextDue <= today) +
    '</div><h3 class="prose">' +
    esc(q ? shortText(q.stem) : '历史题目（已移出题库）') +
    '</h3>' +
    '<p class="sub">上次做错 ' +
    esc(miss.lastWrongDay) +
    ' · 累计错 ' +
    miss.wrong +
    ' 天</p>' +
    '<p class="sub">下次复习 ' +
    esc(miss.nextDue) +
    ' · 已完成 ' +
    miss.stage +
    '/3 次间隔巩固</p>' +
    (q
      ? '<div class="actions">' +
        link('#drill/wrong/' + uri(q.id), '重做原题') +
        (transfer
          ? link(questionLink(transfer.id), fresh ? '练同法新题' : '重练其他同法题', 'textlink')
          : '') +
        '</div>'
      : '') +
    '</article>'
  );
}

export function reviewPage() {
  const today = dayKey();
  const measured = getWeaknesses(state, methods).filter((row) => row.attempts > 0);
  const mistakes = getMistakes(state);
  const seen = new Set(state.attempts.map((attempt) => attempt.questionId));
  const measuredIds = new Set(measured.map((row) => row.methodId));
  const starters = getFocus(state).filter((id) => mmap.has(id) && !measuredIds.has(id));
  const dueCount = mistakes.filter((miss) => miss.nextDue <= today && qmap.has(miss.questionId)).length;
  main.innerHTML =
    heading('错题与弱项', '从错题查原因，隔几天重做，再换一道题检验同一个方法。') +
    section('方法表现') +
    '<section class="panel">' +
    (measured.length
      ? '<p class="sub">有近期错题的方法排在前面。同一天内，同一道题计一次，做错后当天订正仍按错题计。</p>' +
        measured.map(methodRow).join('') +
        '<p class="note">作答较少时，一道题就会明显影响正确率。多练几道不同题目，再判断是否需要专项巩固。</p>'
      : '<p class="prose">完成行测后，这里会显示每种方法的作答次数和正确率。</p>') +
    (starters.length
      ? '<div class="actions">' +
        pill(Array.isArray(state.focusMethods) ? '自选常练方向' : '起步重点') +
        starters.map((id) => link('#method/' + uri(id), titleOf(id), 'textlink')).join('') +
        '</div>'
      : '') +
    '</section>' +
    section('错题本', '<small>共 ' + mistakes.length + ' 题 · 已到期可练 ' + dueCount + ' 题</small>') +
    (mistakes.length
      ? '<p class="sub">按下次复习日期排列。做错后隔 1 天复习，到期答对后分别隔 3 天、7 天再练。连续完成三次后移出错题本。</p>' +
        '<div class="stack previous">' +
        mistakes.map((miss) => mistakeCard(miss, today, seen)).join('') +
        '</div>'
      : '<div class="panel"><p class="prose">当前没有待巩固的错题。提交行测答案后，做错的题会出现在这里。</p><div class="actions">' +
        link('#drill/daily', '进入每日行测', 'btn') +
        '</div></div>');
}

function activityByDay() {
  const days = new Map();
  function group(day) {
    if (!days.has(day)) days.set(day, { questions: [], essays: [], plan: null });
    return days.get(day);
  }
  for (const plan of Object.values(state.plans)) group(plan.day).plan = plan;
  for (const attempt of state.attempts) group(attempt.day).questions.push(attempt);
  for (const essay of state.essayAttempts) group(essay.day).essays.push(essay);
  return days;
}

function answerRow(attempt) {
  const q = qmap.get(attempt.questionId);
  const choice = Number.isInteger(attempt.choice)
    ? (labels[attempt.choice] ?? '历史选项')
    : shortText(attempt.choice, 40);
  return (
    '<div class="row"><div><div class="inline">' +
    pill(attempt.correct ? '答对' : '答错', !attempt.correct) +
    '<span class="sub">' +
    esc(titleOf(attempt.methodId)) +
    ' · 选择 ' +
    esc(choice) +
    (Number.isFinite(attempt.elapsedMs) ? ' · 用时 ' + formatTime(attempt.elapsedMs) : '') +
    '</span></div><div class="prose">' +
    (q ? link(questionLink(q.id), shortText(q.stem, 65), 'textlink') : '历史题目（已移出题库）') +
    '</div></div></div>'
  );
}

function essayRow(entry) {
  const essay = emap.get(entry.essayId);
  const score = entry.score == null ? '未记分' : '参考得分 ' + entry.score + ' / ' + entry.maxScore;
  return (
    '<details class="previous"><summary>' +
    esc(essay?.title || '历史申论题（已移出题库）') +
    ' · ' +
    esc(score) +
    '</summary><p class="prose">' +
    esc(entry.text) +
    '</p>' +
    (essay
      ? '<div class="actions">' + link(essayLink(essay.id), '查看材料与作答', 'textlink') + '</div>'
      : '') +
    '</details>'
  );
}

function dayContents(group) {
  const plan = group.plan;
  let content = '';
  if (plan) {
    const { answered } = dailyProgress(plan);
    const completed = plan.items.filter((item) => answered.has(item.id)).length;
    const essay = emap.get(plan.essayId);
    const submitted = group.essays.some((attempt) => attempt.essayId === plan.essayId);
    content +=
      '<details class="plan-list"><summary>当日计划 · 行测 ' +
      completed +
      '/' +
      plan.items.length +
      (plan.essayId ? ' · 申论' + (submitted ? '已提交' : '未提交') : '') +
      '</summary>';
    for (const item of plan.items) {
      const q = qmap.get(item.id);
      content +=
        '<div class="row"><div><div class="sub">' +
        (answered.has(item.id) ? '已作答' : '未作答') +
        '</div>' +
        (q ? link(questionLink(q.id), shortText(q.stem, 65), 'textlink') : '历史题目（已移出题库）') +
        '<p class="sub prose">' +
        esc(item.reason) +
        '</p></div></div>';
    }
    if (plan.essayId)
      content +=
        '<div class="row"><div>申论　' +
        (essay ? link(essayLink(essay.id), essay.title, 'textlink') : '历史申论题（已移出题库）') +
        '</div></div>';
    content += '</details>';
  }
  if (group.questions.length)
    content +=
      '<h3 class="previous">行测作答</h3>' + [...group.questions].reverse().map(answerRow).join('');
  if (group.essays.length)
    content += '<h3 class="previous">申论提交</h3>' + [...group.essays].reverse().map(essayRow).join('');
  if (!group.questions.length && !group.essays.length)
    content += '<p class="empty">这一天还没有提交作答。</p>';
  return content;
}

function stat(value, label) {
  return '<div><b>' + value + '</b><small>' + label + '</small></div>';
}

function draftList(entries) {
  if (!entries.length) return '';
  return (
    section('申论草稿') +
    '<section class="panel">' +
    entries
      .map(([id, text]) => {
        const essay = emap.get(id);
        return (
          '<details class="previous"><summary>' +
          esc(essay?.title || '历史申论题（已移出题库）') +
          '</summary><p class="prose">' +
          esc(text) +
          '</p>' +
          (essay
            ? '<div class="actions">' + link(essayLink(essay.id), '继续作答', 'textlink') + '</div>'
            : '') +
          '</details>'
        );
      })
      .join('') +
    '</section>'
  );
}

function backupPanel() {
  const offlineDownload =
    document.querySelector('meta[name="offline-edition"]') && location.protocol !== 'file:'
      ? '<a class="outline" download="砚习离线练习册.html" href="./index.html">下载离线练习册</a>'
      : '';
  return (
    section('本机备份') +
    '<section class="panel"><p class="prose">备份包含每日计划、全部作答和申论草稿。换浏览器或设备时，可导入 JSON 文件恢复。</p>' +
    '<div class="actions"><button type="button" class="outline" id="backup-export">导出 JSON 备份</button>' +
    '<button type="button" class="outline" id="backup-import">选择备份文件</button>' +
    offlineDownload +
    '<input id="backup-file" type="file" accept=".json,application/json" aria-label="选择 JSON 备份文件" hidden></div>' +
    '<p id="backup-status" role="status" aria-live="polite" class="sub"></p><div id="backup-preview"></div></section>'
  );
}

function bindBackup() {
  const input = main.querySelector('#backup-file');
  const choose = main.querySelector('#backup-import');
  const status = main.querySelector('#backup-status');
  const preview = main.querySelector('#backup-preview');
  let revision = 0;
  function report(message) {
    status.textContent = message;
  }
  function clearPreview() {
    revision++;
    preview.replaceChildren();
    input.value = '';
  }
  main.querySelector('#backup-export').onclick = () => {
    try {
      const url = URL.createObjectURL(new Blob([exportBackup(state)], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = '砚习-学习记录-' + dayKey() + '.json';
      document.body.append(download);
      try {
        download.click();
      } finally {
        download.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      report('已生成 JSON 备份，请查看浏览器下载记录。');
    } catch (error) {
      report('导出失败。' + error.message);
    }
  };
  choose.onclick = () => {
    clearPreview();
    report('');
    input.click();
  };
  input.onchange = async () => {
    const file = input.files[0];
    clearPreview();
    if (!file) return;
    const current = revision;
    report('正在读取备份…');
    try {
      const next = parseBackup(await file.text());
      if (revision !== current || !preview.isConnected) return;
      report('');
      preview.innerHTML =
        '<div class="feedback"><h3 tabindex="-1">导入预览</h3><p class="prose">' +
        esc(file.name) +
        '</p><p>每日计划 ' +
        Object.keys(next.plans).length +
        ' 份 · 行测作答 ' +
        next.attempts.length +
        ' 次 · 申论提交 ' +
        next.essayAttempts.length +
        ' 篇 · 草稿 ' +
        Object.values(next.drafts).filter((text) => text.trim()).length +
        ' 篇</p><p>确认后，此备份将覆盖当前浏览器的全部学习记录。可以先导出当前记录留存。</p>' +
        '<div class="actions"><button type="button" class="btn" id="backup-apply">确认覆盖并导入</button>' +
        '<button type="button" class="outline" id="backup-cancel">取消</button></div></div>';
      preview.querySelector('h3').focus();
      preview.querySelector('#backup-cancel').onclick = () => {
        clearPreview();
        report('已取消导入，原记录保留。');
        choose.focus();
      };
      preview.querySelector('#backup-apply').onclick = () => {
        try {
          restore(next);
        } catch (error) {
          report('写入本机失败。' + error.message);
          return;
        }
        recordsPage();
        main.focus();
        notify('备份已导入。');
      };
    } catch (error) {
      if (revision === current && preview.isConnected)
        report('读取备份失败。' + error.message + '。原记录保留。');
    }
  };
}

export function recordsPage() {
  const days = activityByDay();
  const ordered = [...days.keys()].sort().reverse();
  const active = ordered.filter((day) => days.get(day).questions.length || days.get(day).essays.length);
  const drafts = Object.entries(state.drafts).filter(([, text]) => text.trim());
  main.innerHTML =
    heading('学习记录', '按日期回看行测选项、申论原文和当天的练习计划。') +
    '<section class="panel" aria-label="作答统计"><div class="gridstats">' +
    stat(active.length, '有作答的天数') +
    stat(state.attempts.length, '行测作答次数') +
    stat(state.essayAttempts.length, '申论提交次数') +
    stat(drafts.length, '申论草稿') +
    '</div><p class="sub">每次提交都会留存，包括重做和修改后提交的作答。</p></section>' +
    section('每日记录') +
    (ordered.length
      ? '<div class="stack">' +
        ordered
          .map((day) => {
            const group = days.get(day);
            return (
              '<details class="panel compact" data-day="' +
              esc(day) +
              '"><summary><time datetime="' +
              esc(day) +
              '">' +
              esc(day) +
              '</time>　<span class="sub">行测 ' +
              group.questions.length +
              ' 次 · 申论 ' +
              group.essays.length +
              ' 次</span></summary><div data-entries></div></details>'
            );
          })
          .join('') +
        '</div>'
      : '<div class="panel"><p class="prose">还没有练习记录。打开今日计划，完成第一份练习。</p><div class="actions">' +
        link('#today', '查看今日练习', 'btn') +
        '</div></div>') +
    draftList(drafts) +
    backupPanel();
  for (const details of main.querySelectorAll('[data-day]')) {
    details.ontoggle = () => {
      const entries = details.querySelector('[data-entries]');
      if (details.open && !entries.hasChildNodes())
        entries.innerHTML = dayContents(days.get(details.dataset.day));
    };
  }
  bindBackup();
}
