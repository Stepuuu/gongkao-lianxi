import { validateScoredReview } from '../lib/api-review.js';
import { shenlunSources } from '../data/shenlun.js';
import { countWords, gradeEssay, wordCountNote } from '../lib/grader.js';
import { recordEssay } from '../lib/planner.js';
import {
  main,
  state,
  essays,
  emap,
  dayKey,
  planToday,
  persist,
  esc,
  uri,
  heading,
  back,
  link,
  section,
  sourceList,
  formatRange,
} from './core.js';

const inputLimit = 6000;
const transitNotice =
  '确认后，本机服务会把所选版本的答卷、题目材料及参考答案发送到已配置的模型服务商，用于 API 评分、判断与评价。';
const attemptsFor = (id) => state.essayAttempts.filter((attempt) => attempt.essayId === id);
const textList = (values) =>
  '<ul class="prose">' + values.map((value) => '<li>' + esc(value) + '</li>').join('') + '</ul>';
const answerLines = (value) => esc(value).replace(/\r?\n/g, '<br>');

function essayCard(task, daily) {
  const history = attemptsFor(task.id);
  const hasDraft =
    Boolean(state.drafts[task.id]?.trim()) && state.drafts[task.id].trim() !== history.at(-1)?.text;
  const status = hasDraft ? '有草稿' : history.length ? '已交 ' + history.length + ' 版' : '待作答';
  return (
    '<a class="card" href="#essay/' +
    uri(task.id) +
    '"><span class="eyebrow">' +
    (daily ? '今日练笔 · ' : '') +
    esc(task.type) +
    '</span><h3>' +
    esc(task.title) +
    '</h3><p>' +
    esc(task.prompt) +
    '</p><div class="card-foot"><span>' +
    esc(formatRange(task)) +
    ' · ' +
    task.materials.length +
    ' 则材料</span><span>' +
    status +
    ' →</span></div></a>'
  );
}

export function essayList() {
  const today = planToday().essayId;
  const types = [...new Set(essays.map((task) => task.type))];
  main.innerHTML =
    heading(
      '申论练笔',
      essays.length + ' 道材料题，涵盖 ' + types.length + ' 种题型。写完一版后，可以逐条对照材料修改。',
    ) +
    '<div class="actions">' +
    link('#decks', '作文 AI 讲解 PPT', 'btn') +
    '</div>' +
    '<div class="controls"><input type="search" id="essay-search" aria-label="搜索申论题目" placeholder="搜索题目或设问"><select id="essay-type" aria-label="筛选申论题型"><option value="">全部题型</option>' +
    types.map((type) => '<option>' + esc(type) + '</option>').join('') +
    '</select></div><div class="cards" id="essay-cards"></div>' +
    '<details class="panel previous"><summary>题库与大纲出处</summary><p class="sub">本题库使用原创情境与材料。训练题型参照下列公共科目笔试大纲。</p>' +
    sourceList(shenlunSources) +
    '</details>';
  const search = main.querySelector('#essay-search');
  const filter = main.querySelector('#essay-type');
  const cards = main.querySelector('#essay-cards');
  function update() {
    const query = search.value.trim().toLowerCase();
    const items = essays.filter(
      (task) =>
        (!filter.value || filter.value === task.type) &&
        [task.title, task.type, task.prompt].join(' ').toLowerCase().includes(query),
    );
    items.sort((a, b) => Number(b.id === today) - Number(a.id === today));
    cards.innerHTML = items.length
      ? items.map((task) => essayCard(task, task.id === today)).join('')
      : '<p class="empty">没有找到匹配的题目，请试试其他关键词或题型。</p>';
  }
  search.oninput = filter.onchange = update;
  update();
}

function localFeedback(grade) {
  return (
    '<div class="between"><h3>本地练习估分</h3><strong>' +
    grade.score +
    ' / ' +
    grade.maxScore +
    ' 分</strong></div><p>' +
    esc(grade.overview) +
    '</p><p class="sub">同义改写可能漏判，观点和论证质量仍需自行核对。本分数仅供练习。</p>' +
    grade.points
      .map(
        (p, i) =>
          '<div class="point"><div class="between"><strong>' +
          esc(p.label) +
          '</strong><small>' +
          p.earned +
          ' / ' +
          p.max +
          ' 分</small></div>' +
          (p.evidence
            ? '<b>你的答句</b><blockquote>' + esc(p.evidence) + '</blockquote>'
            : i < grade.points.length - 1
              ? '<p class="sub">未识别到能支持此项的完整答句。</p>'
              : '') +
          '<p><b>' +
          (i < grade.points.length - 1 ? '材料依据' : '格式依据') +
          '</b>　' +
          esc(p.source) +
          '</p><p><b>批注</b>　' +
          esc(p.feedback) +
          '</p></div>',
      )
      .join('') +
    '<h3>再改一版</h3>' +
    textList(grade.suggestions) +
    '<details class="previous"><summary>估分规则</summary><p class="sub">' +
    esc(grade.method) +
    '</p></details>'
  );
}

function priorVersions(history, selected) {
  if (history.length < 2) return '';
  return (
    '<label class="field-label" for="essay-version">批阅版本</label><select id="essay-version" class="select">' +
    history
      .map(
        (entry, index) =>
          '<option value="' +
          index +
          '"' +
          (index === selected ? ' selected' : '') +
          '>第 ' +
          (index + 1) +
          ' 版 · ' +
          esc(entry.day) +
          '</option>',
      )
      .reverse()
      .join('') +
    '</select>'
  );
}

function comparison(history, selected) {
  const current = history[selected];
  if (selected === 0)
    return (
      '<details class="previous"><summary>查看本版全文</summary><p class="prose">' +
      answerLines(current.text) +
      '</p></details>'
    );
  const original = history[selected - 1];
  const delta =
    Number.isFinite(current.score) &&
    Number.isFinite(original.score) &&
    current.maxScore === original.maxScore
      ? current.score - original.score
      : null;
  return (
    '<details class="previous"><summary>与上一版对照' +
    (delta === null
      ? ''
      : ' · 估分' +
        (delta === 0 ? '持平' : (delta > 0 ? '增加 ' : '减少 ') + Math.abs(delta) + ' 分')) +
    '</summary><div class="twocol">' +
    [original, current]
      .map(
        (entry, i) =>
          '<section class="card compact"><h3>第 ' +
          (selected + i) +
          ' 版</h3><p class="sub">' +
          esc(entry.day) +
          ' · ' +
          countWords(entry.text) +
          ' 字</p><p class="prose">' +
          answerLines(entry.text) +
          '</p></section>',
      )
      .join('') +
    '</div></details>'
  );
}

function reviewEndpoint() {
  const path = document.querySelector('meta[name="review-service"]')?.content;
  if (!path) return null;
  try {
    const url = new URL(path, location.href);
    return url.origin === location.origin && ['http:', 'https:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function validLegacyReview(review, answer) {
  return (
    review?.version === undefined &&
    review?.score === undefined &&
    review?.dimensions === undefined &&
    typeof review?.summary === 'string' &&
    review.summary.trim() &&
    Array.isArray(review.revisions) &&
    Array.isArray(review.missing) &&
    review.revisions.every(
      (r) =>
        typeof r?.quote === 'string' &&
        r.quote.length > 0 &&
        answer.includes(r.quote) &&
        typeof r.advice === 'string' &&
        typeof r.rewrite === 'string',
    ) &&
    review.missing.every((value) => typeof value === 'string')
  );
}

function legacyResult(review) {
  return (
    '<p class="prose">' +
    esc(review.summary) +
    '</p>' +
    review.revisions
      .map(
        (r) =>
          '<div class="point"><b>你的答句</b><blockquote>' +
          esc(r.quote) +
          '</blockquote><p><b>修改理由</b>　' +
          esc(r.advice) +
          '</p><p><b>改写示例</b>　' +
          esc(r.rewrite) +
          '</p></div>',
      )
      .join('') +
    (review.missing.length ? '<h3>待补要点</h3>' + textList(review.missing) : '')
  );
}

function apiResult(review, version) {
  const dimensions = review.dimensions
    .map(
      (d) =>
        '<div class="point"><div class="inline between"><strong>' +
        esc(d.label) +
        '</strong><b>' +
        d.score +
        ' / ' +
        d.maxScore +
        ' 分</b></div><p><b>评分依据</b>　' +
        esc(d.criterion) +
        '</p><p><b>判定</b>　' +
        esc(d.judgment) +
        '</p>' +
        (d.quote
          ? '<b>你的答句</b><blockquote>' + esc(d.quote) + '</blockquote>'
          : '<p class="sub">本版答卷未提供可支持此项的原句。</p>') +
        (d.materials.length ? '<p class="sub">对照材料 ' + d.materials.join('、') + '</p>' : '') +
        '</div>',
    )
    .join('');
  const revisions = review.revisions
    .map(
      (r) =>
        '<div class="point"><b>你的答句</b><blockquote>' +
        esc(r.quote) +
        '</blockquote><p><b>材料 ' +
        r.material +
        ' · 修改理由</b>　' +
        esc(r.advice) +
        '</p><p><b>改写示例</b>　' +
        esc(r.rewrite) +
        '</p></div>',
    )
    .join('');
  return (
    '<div class="inline between"><h3>API 评分 · 第 ' +
    version +
    ' 版</h3><strong>' +
    review.score +
    ' / ' +
    review.maxScore +
    ' 分</strong></div><p class="sub">模型练习参考分，按本题四项分值合计。</p><p class="prose"><b>总体判定</b>　' +
    esc(review.verdict) +
    '</p><p class="prose">' +
    esc(review.summary) +
    '</p>' +
    dimensions +
    (revisions
      ? '<h3>逐句修改</h3>' + revisions
      : '<p class="sub">本次评阅没有列出需要逐句修改的地方。</p>') +
    (review.missing.length
      ? '<h3>待补要点</h3>' +
        textList(review.missing.map((m) => '材料 ' + m.material + ' · ' + m.point))
      : '<p class="sub">本次评阅未列出额外的待补要点。</p>')
  );
}
function storedScore(review, task, answer) {
  if (review?.version !== 2) return null;
  try {
    return validateScoredReview(review, task, answer);
  } catch {
    return null;
  }
}
const pendingReviews = new WeakMap();
function semanticFeedback(container, task, entry, version) {
  const url = reviewEndpoint();
  const previous = validLegacyReview(entry.semanticReview, entry.text)
    ? entry.semanticReview
    : entry.legacySemanticReview;
  const legacy = validLegacyReview(previous, entry.text)
    ? '<details class="previous"><summary>查看旧版语义批注</summary>' +
      legacyResult(previous) +
      '</details>'
    : '';
  const scored = storedScore(entry.semanticReview, task, entry.text);
  if (scored) {
    container.innerHTML = apiResult(scored, version) + legacy;
    return;
  }
  if (!url || entry.text.length > inputLimit) {
    container.innerHTML =
      '<h3>API 评分与评价</h3><p class="sub">' +
      (!url
        ? '本机配置模型服务后，可在这里获取本版的分项得分和逐句评价。'
        : '本版超出 6000 字符的 API 批改限制。') +
      '</p>' +
      legacy;
    return;
  }
  container.innerHTML =
    '<h3>API 评分与评价</h3><p class="sub">' +
    transitNotice +
    '</p><div class="actions"><button type="button" class="outline">请求第 ' +
    version +
    ' 版 API 评分</button></div><p class="sub" role="status"></p>' +
    legacy;
  const button = container.querySelector('button');
  const status = container.querySelector('[role=status]');
  async function showPending(request) {
    button.disabled = true;
    status.textContent = '模型正在分项评阅，服务端将核对引文并汇总分数…';
    try {
      const result = await request;
      if (container.isConnected) container.innerHTML = apiResult(result, version) + legacy;
    } catch {
      if (container.isConnected) {
        status.textContent = '此次 API 评分未完成，没有生成 API 分数。可以重试。';
        button.disabled = false;
      }
    }
  }
  const pending = pendingReviews.get(entry);
  if (pending) showPending(pending);
  button.onclick = () => {
    if (
      button.disabled ||
      !window.confirm(transitNotice + '\n发送第 ' + version + ' 版答卷并请求评分？')
    )
      return;
    const request = (async () => {
      const response = await fetch(url, {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, text: entry.text }),
      });
      if (!response.ok) throw new Error('请求失败');
      const result = storedScore(await response.json(), task, entry.text);
      if (!result) throw new Error('评分格式无效');
      const saved = attemptsFor(task.id)[version - 1];
      if (saved?.text === entry.text && saved.day === entry.day) {
        if (validLegacyReview(saved.semanticReview, saved.text))
          saved.legacySemanticReview = saved.semanticReview;
        saved.semanticReview = result;
        persist();
      }
      return result;
    })().finally(() => pendingReviews.delete(entry));
    pendingReviews.set(entry, request);
    showPending(request);
  };
}

export function essayDetail(id) {
  const task = emap.get(id);
  if (!task) return essayList();
  let today = planToday();
  let history = attemptsFor(id);
  const latest = () => history.at(-1);
  main.innerHTML =
    back('#essays', '申论练笔') +
    '<div>' +
    link('#decks/' + uri(id), '本题讲解 PPT →', 'textlink') +
    '</div>' +
    heading(task.title, task.prompt) +
    '<div class="essay-grid"><section class="panel materials"><span class="eyebrow" id="essay-meta"></span><h2>给定材料</h2>' +
    task.materials
      .map((p, i) => '<h3 class="eyebrow">材料 ' + (i + 1) + '</h3><p>' + esc(p) + '</p>')
      .join('') +
    '</section><section class="panel"><span class="eyebrow">' +
    esc(formatRange(task)) +
    ' · 满分 ' +
    task.maxScore +
    '</span><h2><label for="essay-answer">我的作答</label></h2><textarea class="answer" id="essay-answer" rows="11" aria-describedby="essay-count essay-word-note" placeholder="在这里写下你的答案…"></textarea>' +
    '<div class="between sub"><span id="essay-count"></span><span id="essay-saved"></span></div><p class="sub" id="essay-word-note">' +
    esc(wordCountNote) +
    '</p><p class="sub" role="status" id="essay-message"></p><div class="actions"><button class="btn" type="button" id="essay-submit">提交并批改</button></div></section></div><section id="essay-feedback" aria-label="答卷批阅" tabindex="-1"></section>' +
    '<details class="panel previous"><summary>查看参考答案</summary><p class="prose">' +
    answerLines(task.reference) +
    '</p></details>';
  const editor = main.querySelector('#essay-answer');
  const submit = main.querySelector('#essay-submit');
  const saved = main.querySelector('#essay-saved');
  const message = main.querySelector('#essay-message');
  const feedback = main.querySelector('#essay-feedback');
  editor.value = state.drafts[id] ?? latest()?.text ?? '';
  function updateEditor() {
    const current = attemptsFor(id);
    if (current.length !== history.length || current.at(-1) !== latest()) {
      history = current;
      if (history.length) showVersion(history.length - 1);
      else feedback.replaceChildren();
    }
    if (today.day !== dayKey()) today = planToday();
    main.querySelector('#essay-meta').textContent =
      (today.essayId === id ? '今日练笔 · ' : '') + task.type;
    const words = countWords(editor.value);
    const same = latest()?.text.trim() === editor.value.trim();
    const tooLong = editor.value.trim().length > inputLimit;
    main.querySelector('#essay-count').textContent =
      '已写 ' +
      words +
      ' 字' +
      (words > task.maxWords ? ' · 超出要求 ' + (words - task.maxWords) + ' 字' : '');
    message.textContent = tooLong
      ? '单次批改限 6000 个字符，请缩短后提交。'
      : same
        ? '当前内容与最近提交的版本相同。修改后可再次提交。'
        : '';
    submit.disabled = !words || same || tooLong;
    submit.textContent = history.length ? '提交修改稿' : '提交并批改';
  }
  function showVersion(index, submittedGrade) {
    const entry = history[index];
    if (!entry) return;
    const grade =
      submittedGrade ?? (entry.text.length <= inputLimit ? gradeEssay(task, entry.text) : null);
    feedback.innerHTML =
      section('答卷批阅', '<small>第 ' + (index + 1) + ' 版 · ' + esc(entry.day) + '</small>') +
      '<div class="stack">' +
      priorVersions(history, index) +
      '<div id="essay-semantic"></div><div class="panel">' +
      (grade
        ? localFeedback(grade)
        : '<p class="sub">此历史答卷超过当前批改长度限制，可展开全文查看。</p>') +
      comparison(history, index) +
      '</div></div>';
    const select = feedback.querySelector('#essay-version');
    if (select)
      select.onchange = () => {
        showVersion(Number(select.value));
        feedback.querySelector('#essay-version').focus({ preventScroll: true });
      };
    const semantic = feedback.querySelector('#essay-semantic');
    semanticFeedback(semantic, task, entry, index + 1);
    if (semantic.childElementCount) semantic.className = 'panel';
  }
  editor.oninput = () => {
    state.drafts[id] = editor.value;
    saved.textContent = persist() ? '草稿已存本机' : '草稿暂存在本页';
    updateEditor();
  };
  editor.onfocus = updateEditor;
  submit.onclick = () => {
    updateEditor();
    if (submit.disabled) return;
    const text = editor.value.trim();
    const grade = gradeEssay(task, text);
    const { score, maxScore } = grade;
    const entry = recordEssay(state, { essayId: id, day: dayKey(), text, score, maxScore });
    history.push(entry);
    delete state.drafts[id];
    saved.textContent = persist() ? '答卷已存本机' : '答卷暂存在本页';
    updateEditor();
    showVersion(history.length - 1, grade);
    feedback.focus();
  };
  if (Object.hasOwn(state.drafts, id)) saved.textContent = '已恢复草稿';
  updateEditor();
  showVersion(history.length - 1);
}
