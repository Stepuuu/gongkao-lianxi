// The provider sees exactly the same dimensions used to validate submitted and saved reviews.
const criteria = {
  归纳概括: [
    [15, 55, 20, 10],
    [
      '是否回答指定对象和设问',
      '关键事实、限定条件与概括是否完整准确',
      '能否合并同类项并分条归纳',
      '表述精确、简洁、符合字数要求',
    ],
  ],
  综合分析: [
    [15, 40, 35, 10],
    [
      '是否准确解释设问、提出明确判断',
      '论断能否从具体材料得到支持',
      '比较、因果、内涵和启示是否连贯',
      '分析用语和篇幅是否得当',
    ],
  ],
  提出对策: [
    [20, 45, 25, 10],
    [
      '是否直接回应问题及主体职责',
      '措施能否对应材料中的成因和约束',
      '主体、操作步骤和反馈是否构成可执行方案',
      '措施是否清楚具体且符合篇幅',
    ],
  ],
  应用文写作: [
    [20, 36, 24, 20],
    [
      '文种、受众、目的、身份是否正确',
      '是否传达必须告知的事实和安排',
      '要素位置和行文顺序是否便于读者行动',
      '语气、称谓、落款、字数是否符合本题要求',
    ],
  ],
  文章写作: [
    [20, 30, 35, 15],
    [
      '中心论点与题意是否一致',
      '材料例证能否支撑观点，是否准确取舍',
      '分论点、推理、回应异议与结论是否成立',
      '段落衔接、语言准确性和规定篇幅',
    ],
  ],
};
const dimensions = [
  ['relevance', '切题程度'],
  ['material', '材料要点'],
  ['logic', '逻辑结构'],
  ['expression', '表达与文体'],
];
export function scoreRubric(task) {
  const [weights, rules] = criteria[task.type];
  const values = weights.map((w) => (task.maxScore * w) / 100);
  const caps = values.map(Math.floor);
  const remainder = task.maxScore - caps.reduce((sum, x) => sum + x, 0);
  [...caps.keys()]
    .sort((a, b) => values[b] - caps[b] - (values[a] - caps[a]))
    .slice(0, remainder)
    .forEach((i) => caps[i]++);
  return dimensions.map(([id, label], i) => ({ id, label, maxScore: caps[i], criterion: rules[i] }));
}
function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
function clean(value, max) {
  requireThat(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= max &&
      !/[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(value),
    'invalid review text',
  );
  return value.trim();
}
function list(value, max) {
  requireThat(Array.isArray(value) && value.length <= max, 'invalid review list');
  return value;
}
function exactQuote(value, answer) {
  const quote = clean(value, 1500);
  requireThat(answer.includes(quote), 'unverified answer quotation');
  return quote;
}
export function validateScoredReview(data, task, answer) {
  const marks = scoreRubric(task);
  function materialNo(n) {
    requireThat(Number.isInteger(n) && n >= 1 && n <= task.materials.length, 'invalid material number');
    return n;
  }
  requireThat(
    Array.isArray(data?.dimensions) && data.dimensions.length === marks.length,
    'missing scoring dimensions',
  );
  const checks = marks.map(({ id, label, maxScore, criterion }) => {
    const item = data.dimensions.find((d) => d?.id === id);
    requireThat(
      item && Number.isInteger(item.score) && item.score >= 0 && item.score <= maxScore,
      'invalid dimension score',
    );
    requireThat(item.maxScore === undefined || item.maxScore === maxScore, 'invalid dimension maximum');
    const quote = item.quote === '' && item.score === 0 ? '' : exactQuote(item.quote, answer);
    const materials = list(item.materials, task.materials.length).map(materialNo);
    requireThat(
      new Set(materials).size === materials.length && (id !== 'material' || materials.length > 0),
      'missing or repeated material references',
    );
    return {
      id,
      label,
      maxScore,
      score: item.score,
      criterion,
      judgment: clean(item.judgment, 600),
      quote,
      materials,
    };
  });
  const score = checks.reduce((sum, d) => sum + d.score, 0);
  requireThat(
    (data.score === undefined || data.score === score) &&
      (data.maxScore === undefined || data.maxScore === task.maxScore),
    'inconsistent review totals',
  );
  const revisions = list(data.revisions, 3).map((r) => ({
    quote: exactQuote(r?.quote, answer),
    advice: clean(r.advice, 650),
    rewrite: clean(r.rewrite, 1500),
    material: materialNo(r.material),
  }));
  const missing = list(data.missing, 6).map((m) => ({
    material: materialNo(m?.material),
    point: clean(m.point, 500),
  }));
  return {
    version: 2,
    score,
    maxScore: task.maxScore,
    verdict: clean(data.verdict, 160),
    summary: clean(data.summary, 900),
    dimensions: checks,
    revisions,
    missing,
  };
}
