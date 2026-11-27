/** A local coverage check for the original exercise bank. No answer leaves the browser. */
export const gradingMethod =
  '每题检查四个材料要点。同一短句或紧邻语句中，对应三个信息组都出现可得该项满分，两个信息组可得半分；单个词不计分。另查篇幅和题型格式；答案大段照录材料时下调得分，提示重新组织。分数供练习复盘，同义改写、观点质量与隐含逻辑需要人工复核。';
export const wordCountNote = '按可见字符估算，含标点、数字，空格和换行不计。';

export function countWords(text = '') {
  return (String(text ?? '').match(/[^\s\p{Cf}]/gu) || []).length;
}

const normalize = (value) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const hanCount = (value) => (value.match(/\p{Script=Han}/gu) || []).length;

function windowsOf(text) {
  const windows = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const sentences = paragraph.match(/[^。！？!?；;]+[。！？!?；;]?/gu) ?? [];
    for (let i = 0; i < sentences.length; i++) {
      const current = sentences[i].trim();
      if (current && countWords(current) <= 150) windows.push(current);
      if (i + 1 < sentences.length && countWords(current + sentences[i + 1]) <= 90) {
        windows.push((sentences[i] + sentences[i + 1]).trim());
      }
      // An unpunctuated wall of text cannot connect unrelated keywords at arbitrary distances.
      if (countWords(current) > 150) {
        for (const chunk of current.split(/[，,：:]/u)) {
          if (chunk && countWords(chunk) <= 150) windows.push(chunk.trim());
        }
      }
    }
  }
  return windows;
}

function isTokenList(text) {
  const pieces = text
    .replace(/[。；！!?？;]+$/u, '')
    .split(/[、，,／/｜|\s]+/u)
    .filter(Boolean);
  return pieces.length >= 3 && pieces.every((piece) => countWords(piece) <= 5);
}

const explicitNegative =
  /(?:并不|不应该|不应当|不应|不要|不可以|不能|不再|不宜|不用|不必|无须|无需|没有|并未|未能|拒绝|禁止|反对|取消了|放弃|停止|严禁|不建议|杜绝|不|未)(?:继续|再|进行|实行|实施|安排|提供|采取|保留|要求|设置|采用|利用|向居民|为居民|由社区|将|把|对|去|让|其|重新|直接|一律|再行){0,3}$/u;
const discourseBreak = /[，,。；;：:！!？?]|而是|但是|但要|但应|而应|转而|改为|改用|仍可|也能/u;
const rejectedClaim =
  /拒绝|反对|严禁|禁止|废止|不应|不宜|不必|不该|不要|不可以|无需|无须|不建议|不赞成|放弃|不能|无意|不主张|(?:是|属|属于)(?:错误|不妥)|不可取|有误/u;

function isRejected(text, index, length) {
  const before = text.slice(0, index).split(discourseBreak).at(-1);
  const tail = text.slice(index + length);
  const after = tail.split(discourseBreak)[0];
  const claim = before + text.slice(index, index + length) + after;
  return (
    explicitNegative.test(before) ||
    rejectedClaim.test(claim) ||
    /^[?？]/u.test(tail.slice(after.length))
  );
}

function findGroup(text, alternatives) {
  let denied = false;
  for (const alternative of alternatives) {
    // Only the two route variants use a bounded wildcard between fixed place names.
    const pattern = alternative
      .split('.{0,10}')
      .map((part) => normalize(part).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.{0,10}');
    for (const match of text.matchAll(new RegExp(pattern, 'gu'))) {
      if (isRejected(text, match.index, match[0].length)) denied = true;
      else return { found: true, denied: false };
    }
  }
  return { found: false, denied };
}

function inspectPoint(rule, windows, max) {
  let best = { earned: 0, evidence: '', matched: 0 };
  let negative = false;
  for (const window of windows) {
    if (hanCount(window) < 7 || isTokenList(window)) continue;
    const text = normalize(window);
    const matches = rule.groups.map((group) => findGroup(text, group));
    const matched = matches.filter((group) => group.found).length;
    if (matches.some((group) => group.denied)) {
      if (matches.filter((group) => group.found || group.denied).length >= 2) negative = true;
      continue;
    }
    if (matched < 2) continue;
    // A pair may only bridge two sentences when one sentence already supports two parts.
    const separate = window.match(/[^。！？!?；;]+/gu) || [];
    if (
      separate.length > 1 &&
      !separate.some(
        (sentence) =>
          !isTokenList(sentence) &&
          rule.groups.filter((group) => findGroup(normalize(sentence), group).found).length >= 2,
      )
    )
      continue;
    const earned = matched === rule.groups.length ? max : Math.floor(max / 2);
    if (earned > best.earned || (earned === best.earned && window.length < best.evidence.length)) {
      best = { earned, evidence: window, matched };
    }
  }
  const complete = best.matched === rule.groups.length;
  return {
    label: rule.label,
    max,
    ...best,
    source: `材料${rule.material}：${rule.anchor}`,
    feedback: complete
      ? '已识别这项材料信息。对照原句检查表述是否准确。'
      : (negative && !best.earned ? '附近出现了否定表达，请核对动作方向。' : '') + rule.rewrite,
  };
}

// Exact 16-character runs ignore punctuation and whitespace. This flags bulk copying
// of the supplied passages while allowing short terms, dates and quotations.
function largelyCopiesMaterials(materials, text) {
  const prose = (value) => normalize(value).replace(/[^\p{L}\p{N}]/gu, '');
  const answer = prose(text);
  if (answer.length < 55) return false;
  const span = 16;
  const original = new Set();
  for (const material of materials) {
    const source = prose(material);
    for (let i = 0; i <= source.length - span; i++) original.add(source.slice(i, i + span));
  }
  let covered = 0;
  let previousEnd = 0;
  for (let i = 0; i <= answer.length - span; i++) {
    if (original.has(answer.slice(i, i + span))) {
      covered += i + span - Math.max(previousEnd, i);
      previousEnd = i + span;
    }
  }
  return covered / answer.length >= 0.7;
}

function structureChecks(task, text, lines) {
  if (task.type === '文章写作') {
    const body = lines.slice(1);
    return [
      [lines.length > 1 && countWords(lines[0]) <= 35, '独立列出自拟标题'],
      [body.filter((line) => hanCount(line) >= 45).length >= 3, '分段展开论点、解释和结论'],
      [
        /(?:有人|有人说|有人认为|固然|诚然|确实|的确|也许|可能有人|看似|尽管)/u.test(text),
        '写出一种可能的异议并加以回应',
      ],
    ];
  }
  if (task.form) {
    const f = task.form;
    const has = (options, value) => options.split('|').some((option) => value.includes(option));
    if (f.issuer)
      return [
        [
          lines.length >= 2 && countWords(lines[0]) <= 40 && has(f.title, lines[0]),
          `首行单列标题，例如《${task.reference.split(/\r?\n/u, 1)[0]}》`,
        ],
        [
          lines.slice(1, 3).some((line) => has(f.audience, line) && /[：:]/u.test(line)),
          '在正文前写出对收文对象的称呼',
        ],
        [
          lines.slice(-2).some((line) => line.trim() === f.issuer) && has(f.date, lines.at(-1) || ''),
          '文末另行写出发文单位和日期',
        ],
      ];
    return [
      [has(f.audience, text.slice(0, 30)), '开头直接称呼现场听众'],
      [has(f.oral, text), '用适合当面动员的称呼或邀请语'],
    ];
  }
  return [[/[。；;！？!?\n]/u.test(text), '把做法、原因或问题写成可读的短句']];
}

export function gradeEssay(task, answer = '') {
  const text = String(answer ?? '').trim();
  const wordCount = countWords(text);
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
  const windows = windowsOf(text);
  const unit = Math.floor(task.maxScore / 5);
  const points = task.rubric.map((rule) => inspectPoint(rule, windows, unit));
  const copied = largelyCopiesMaterials(task.materials, text);
  if (copied) {
    for (const [index, p] of points.entries()) {
      if (!p.earned) continue;
      p.earned = Math.floor(p.earned * 0.7);
      p.feedback = '识别到材料信息，但整份作答与原材料大段重合。' + task.rubric[index].rewrite;
    }
  }
  const content = points.reduce((sum, p) => sum + p.earned, 0);
  const checks = structureChecks(task, text, lines);
  const suggestions = [];
  const lengthOK = wordCount >= task.minWords && wordCount <= task.maxWords;
  if (copied)
    suggestions.push(
      '大部分文字与给定材料连续重合。先圈出和设问有关的事实，再合并同类项，用自己的句子提出判断。',
    );
  if (!lengthOK)
    suggestions.push(
      wordCount > task.maxWords
        ? `超出${wordCount - task.maxWords}字。优先删去重复背景，保留材料事实和结论。`
        : `距最低篇幅还差${task.minWords - wordCount}字。选一个材料事例，补出原因、后果和判断。`,
    );
  const formMax = task.maxScore - unit * task.rubric.length;
  const passed = checks.filter(([ok]) => ok).length;
  const incomplete = checks.filter(([ok]) => !ok).map(([, tip]) => tip);
  // Presentation alone earns nothing. Its ceiling grows with recognized material coverage.
  const coverage = content / (unit * task.rubric.length);
  const formEarned = Math.round(
    formMax * (0.4 * Number(lengthOK) + (0.6 * passed) / checks.length) * coverage,
  );
  const shapeFeedback =
    [
      lengthOK ? '' : '调整篇幅至题目要求。',
      ...incomplete.map((tip) => tip + '。'),
      coverage < 0.5 ? '先就材料写出可核对的事实和关系。' : '',
    ]
      .filter(Boolean)
      .join('') || '篇幅及可识别的行文形式符合练习要求。';
  if (!wordCount) suggestions.unshift('先作答，再对照每个要点列出的材料依据补写。');
  suggestions.push(...points.filter((p) => p.earned < p.max).map((p) => p.feedback));
  if (incomplete.length) suggestions.push(incomplete.join('；') + '。');
  if (!suggestions.length)
    suggestions.push('逐句对照材料，检查主体、因果和限定条件；再删去一处重复表达。');
  points.push({
    label: '篇幅与行文形式',
    earned: formEarned,
    max: formMax,
    evidence: '',
    source: '依据本题作答要求；格式分随有效材料覆盖比例折算。',
    feedback: shapeFeedback,
  });
  const score = content + formEarned;
  const full = points.slice(0, -1).filter((p) => p.earned === p.max).length;
  return {
    score,
    maxScore: task.maxScore,
    wordCount,
    points,
    suggestions,
    copied,
    method: gradingMethod,
    wordCountNote,
    overview: wordCount
      ? `本地规则完整识别了${full}/${task.rubric.length}项材料要点。可结合下方答句和材料依据自行复核。`
      : '尚未作答，当前得分为零。',
  };
}
