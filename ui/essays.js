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

function hasDraft(task, history = attemptsFor(task.id)) {
  const draft = state.drafts[task.id]?.trim();
  return Boolean(draft && draft !== history.at(-1)?.text);
}

function essayCard(task, daily) {
  const history = attemptsFor(task.id);
  const status = hasDraft(task, history) ? '有草稿' : history.length ? '已交 ' + history.length + ' 版' : '待作答';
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

const typeHref = (type) => type ? '#essays/' + uri(type) : '#essays';
const typeGuides = {
  归纳概括: '圈出设问要求概括的对象。把材料中的同类信息合并成一条，用关键词领起，再补上具体表现。',
  综合分析: '先用自己的话解释题干中的观点或现象，再从材料中找出原因、影响或例证，写清它们之间的联系。',
  提出对策: '把材料中的问题逐条列出，为每个问题配上责任主体和具体做法。写完后检查每条措施能解决哪个问题。',
  应用文写作: '先确定发文身份、读者、文种和目的。按题目要求安排格式，再按读者需要组织材料。',
  文章写作: '从题干和材料中提炼中心论点，为每个分论点选择一则材料。说明事例如何支撑分论点，再回扣主题。',
};

function typeFilter(type, count, active) {
  const selected = type === active;
  return '<a class="' + (selected ? 'btn' : 'outline') + '" href="' + esc(typeHref(type)) + '"' +
    (selected ? ' aria-current="page"' : '') + '>' + esc(type || '全部题型') + ' · ' + count + ' 题</a>';
}

function practiceByType(type, tasks) {
  const draft = tasks.find((task) => hasDraft(task));
  const fresh = tasks.find((task) => !attemptsFor(task.id).length);
  const task = draft || fresh || tasks[0];
  return '<section class="panel previous"><h2>' + esc(type) + '</h2>' +
    (typeGuides[type] ? '<p class="prose">' + esc(typeGuides[type]) + '</p>' : '') +
    '<p class="previous"><strong>' + esc(task.title) + '</strong> · ' + esc(formatRange(task)) + '</p>' +
    '<div class="actions">' +
    link('#essay/' + uri(task.id), draft ? '继续草稿' : fresh ? '开始作答' : '回顾作答', 'btn') +
    link('#decks/' + uri(task.id), '学习本题讲义') + '</div></section>';
}

export function essayList(requestedType = '') {
  const today = planToday().essayId;
  const counts = new Map();
  for (const task of essays) counts.set(task.type, (counts.get(task.type) || 0) + 1);
  const type = counts.has(requestedType) ? requestedType : '';
  const tasks = essays.filter((task) => !type || task.type === type)
    .sort((a, b) => Number(b.id === today) - Number(a.id === today));
  main.innerHTML =
    heading(
      '申论练笔',
      essays.length + ' 道材料题，涵盖 ' + counts.size + ' 种题型。写完一版后，可以逐条对照材料修改。',
    ) +
    '<nav class="actions" aria-label="筛选申论题型">' + typeFilter('', essays.length, type) +
    [...counts].map(([name, count]) => typeFilter(name, count, type)).join('') + '</nav>' +
    (type ? practiceByType(type, tasks) : '<div class="actions">' + link('#decks', '作文 AI 讲解 PPT', 'textlink') + '</div>') +
    section(type ? type + '题目' : '全部题目', '<small id="essay-count-list" role="status"></small>') +
    '<div class="controls"><input type="search" id="essay-search" aria-label="搜索申论题目" placeholder="搜索题目或设问"></div><div class="cards" id="essay-cards"></div>' +
    '<details class="panel previous"><summary>题库与大纲出处</summary><p class="sub">本题库使用原创情境与材料。训练题型参照下列公共科目笔试大纲。</p>' +
    sourceList(shenlunSources) +
    '</details>';
  const search = main.querySelector('#essay-search');
  const count = main.querySelector('#essay-count-list');
  const cards = main.querySelector('#essay-cards');
  function update() {
    const query = search.value.trim().toLowerCase();
    const items = tasks.filter(
      (task) => [task.title, task.type, task.prompt].join(' ').toLowerCase().includes(query),
    );
    count.textContent = items.length + ' 题';
    cards.innerHTML = items.length
      ? items.map((task) => essayCard(task, task.id === today)).join('')
      : '<p class="empty">没有找到匹配的题目，请试试其他关键词或题型。</p>';
  }
  search.oninput = update;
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
    back(typeHref(task.type), task.type + '题目') +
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
