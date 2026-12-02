import { questions as examFigures } from './exam-figure-v3.js';
// Each string lists the black cells of a 3-by-3 tile, numbered in reading order.
const rotate = (s) =>
  [...s]
    .map((n) => '369258147'[Number(n) - 1])
    .sort()
    .join('');
const mirror = (s) =>
  [...s]
    .map((n) => '321654987'[Number(n) - 1])
    .sort()
    .join('');
const union = (a, b) => [...new Set(a + b)].sort().join('');
const intersect = (a, b) =>
  [...a]
    .filter((n) => b.includes(n))
    .sort()
    .join('');
const xor = (a, b) => [...union(a, b)].filter((n) => a.includes(n) !== b.includes(n)).join('');
const minus = (a, b) =>
  [...a]
    .filter((n) => !b.includes(n))
    .sort()
    .join('');
const puzzles = [];
function pattern(id, topicId, name, rows, rule, answer, explanation) {
  const all = rows.flatMap(([a, b]) => [a, b, rule(a, b)]);
  const solution = all.pop();
  const choices = [
    ...new Set([
      rotate(solution),
      mirror(solution),
      union(solution, '5'),
      xor(solution, '1'),
      '246',
      '139',
    ]),
  ]
    .filter((x) => x !== solution)
    .slice(0, 3);
  choices.splice(answer, 0, solution);
  puzzles.push({ id: 'diagram-' + id, topicId, name, tiles: all, choices, answer, explanation });
}
const sets = [
  ['125', '258'],
  ['137', '357'],
  ['146', '467'],
];
pattern(
  'overlap',
  'fig-style',
  '叠合图形',
  sets,
  union,
  1,
  '逐行比较相同格位。只要左图或中图中有黑格，右图的对应位置就涂黑。末行合并后为第 1、4、6、7 格。',
);
pattern(
  'difference',
  'fig-style',
  '黑白方格',
  sets,
  xor,
  2,
  '前两行中，同一位置两次涂黑会抵消，只出现一次的黑格保留。末行第 4、6 格抵消，剩下第 1、7 格。',
);
pattern(
  'shared',
  'fig-style',
  '重合区域',
  [
    ['1235', '2356'],
    ['1467', '1247'],
    ['3459', '4569'],
  ],
  intersect,
  0,
  '观察两张底图的重合部分。前两行都只保留同时涂黑的位置。末行同时出现的是第 4、5、9 格。',
);
pattern(
  'remove',
  'fig-style',
  '遮盖关系',
  [
    ['12358', '258'],
    ['14567', '1237'],
    ['24589', '3458'],
  ],
  minus,
  3,
  '每行第一幅作为底图，把第二幅遮到的黑格去掉。末行去掉第 4、5、8 格后，只剩第 2、9 格。',
);
for (const [id, name, fn, seeds, answer, why] of [
  [
    'turn',
    '方位变化',
    rotate,
    ['124', '278', '156'],
    2,
    '每行从左到右连续顺时针旋转九十度。末行首图连续旋转两次，相当于旋转一百八十度。',
  ],
  [
    'reflect',
    '轴对称变换',
    mirror,
    ['125', '478', '236'],
    1,
    '每行相邻图案互为左右镜像，连续两次镜像回到原图。末行第三幅应与该行第一幅一致。',
  ],
]) {
  pattern(
    id,
    'fig-position',
    name,
    seeds.map((s) => [s, fn(s)]),
    (_a, b) => fn(b),
    answer,
    why,
  );
}
export const diagramMap = new Map([
  ...puzzles.map(p => [p.id, p]),
  ...examFigures.map(q => [q.id, q.figure]),
]);
export const diagramQuestions = puzzles.map((p) => ({
  id: p.id,
  topicId: p.topicId,
  methodId: 'judgment',
  difficulty: '进阶',
  stem:
    '观察下列九宫格中的' +
    p.name +
    '，选择最合适的一项填入问号处，使之呈现一定规律。\n题图文字描述（每幅小图按从左到右、从上到下编号 1—9，数字为黑格位置）：' +
    p.tiles.join(' / ') +
    ' / ？',
  options: p.choices.map((s) => '黑格位置 ' + s),
  answer: p.answer,
  explanation: p.explanation,
}));
