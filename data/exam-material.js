// The quantitative relationships come from the numbered papers. Wording, choices and derivations below are our own.
const compilation = 'https://static.32xueyuan.com/zq/u/cms/www/202410/23103951dzu6.pdf';
function reconstructed(id, volume, number, stem, options, answer, explanation) {
  return {
    id: 'exam-2024-' + id,
    methodId: 'quantity',
    topicId: 'math-equation',
    origin: 'past',
    adapted: true,
    year: 2024,
    difficulty: '进阶',
    stem,
    options,
    answer,
    explanation,
    sourceTitle:
      '2024 国考' + volume + '第 ' + number + ' 题 · 展鸿教育整理卷，按原数量关系改述，选项重编',
    sourceUrl: compilation,
  };
}
export const reconstructedQuestions = [
  reconstructed(
    'province-61',
    '副省级',
    61,
    '四人中前三人的现龄之比为 3∶4∶5。八年后，前两人的年龄和等于第三人届时年龄的 1.5 倍，且届时四人平均 43 岁。从八年后的时点再过十五年，有几人超过 60 岁？',
    ['1 人', '2 人', '3 人', '4 人'],
    1,
    '前三人现龄设为 3x、4x、5x，则 7x+16＝1.5(5x+8)，得 x＝8。八年后四人分别为 32、40、48、52 岁，再过十五年为 47、55、63、67 岁。',
  ),
  reconstructed(
    'province-62',
    '副省级',
    62,
    '甲、乙、丙、丁四家车行原有车辆数之比为 5∶4∶3∶2。甲调给丙 4 辆，丁调给乙 1 辆后，丁的车辆数相当于丙的六成。调车后甲比乙多几辆？',
    ['7 辆', '12 辆', '17 辆', '22 辆'],
    1,
    '设比例单位为 x，2x−1＝0.6(3x+4)，得 x＝17。调车之后，两家相差 (5x−4)−(4x+1)＝12 辆。',
  ),
  reconstructed(
    'province-63',
    '副省级',
    63,
    '两种灯带每条分别装有 30 和 60 颗灯珠，单价分别为 20 和 30 元。某批采购中，第一种灯带的灯珠总数为第二种的两倍，采购金额比第二种高 3 万元。该批共有多少条灯带？',
    ['1,500', '2,400', '3,000', '3,600'],
    2,
    '第二种有 n 条，则第一种有 4n 条。金额差为 80n−30n＝30000，解得 n＝600，总量 5n＝3000。',
  ),
  reconstructed(
    'city-61',
    '地市级',
    61,
    '一家工厂原先预计全年亏损，亏损额相当于营业额的 0.8%。获得相当于全年营业额 2% 的税收优惠后，预计盈利 300 万元。营业额为多少亿元？',
    ['1.5', '2.5', '3.0', '3.6'],
    1,
    '设营业额为 R 万元，净改善为 0.02R，先填补 0.008R 的亏损，剩余 0.012R＝300。R＝25000 万元，即 2.5 亿元。',
  ),
];
const material =
  '根据国家统计局《2024年国民经济和社会发展统计公报》，全国全年粮食产量为70650万吨，同比增加1109万吨。按季节分，夏粮14989万吨，同比增长2.6%；早稻2817万吨，同比下降0.6%；秋粮52843万吨，同比增长1.4%。各数值均为公报公布的取整值。';
function stats(id, topicId, ask, options, answer, explanation) {
  return {
    id: 'material-grain-' + id,
    methodId: 'data',
    topicId,
    difficulty: '进阶',
    stem: material + '\n\n' + ask,
    options,
    answer,
    explanation,
    sourceTitle: '国家统计局 · 2024年国民经济和社会发展统计公报（数据来源，设问原创）',
    sourceUrl: 'https://www.stats.gov.cn/sj/zxfb/202502/t20250228_1958817.html',
  };
}
export const grainQuestions = [
  stats(
    '01',
    'stats-base',
    '2023 年全国粮食产量约为多少亿吨？',
    ['6.84', '6.95', '7.07', '7.18'],
    1,
    '现期减去增量得 69541 万吨，即 6.9541 亿吨。',
  ),
  stats(
    '02',
    'stats-share',
    '2024 年秋粮产量约占全国粮食产量的多少？',
    ['69.1%', '72.4%', '74.8%', '77.6%'],
    2,
    '将 52843 除以 70650，约为 74.8%。分母须用全年粮食产量。',
  ),
  stats(
    '03',
    'stats-increment',
    '2024 年夏粮增产量约占全年粮食增产量的多少？',
    ['21%', '28%', '34%', '46%'],
    2,
    '夏粮增量约为 14989×2.6%÷1.026＝380 万吨，占总增量 1109 万吨的 34.3%。',
  ),
  stats(
    '04',
    'stats-average',
    '2023 年秋粮产量约为同年夏粮的多少倍？',
    ['3.25', '3.40', '3.57', '3.78'],
    2,
    '两项分别还原基期，(52843÷1.014)÷(14989÷1.026)≈3.57。',
  ),
  stats(
    '05',
    'stats-integrated',
    '根据上述资料，可以推出下列哪项？',
    [
      '2023 年早稻产量低于 2817 万吨',
      '2024 年夏粮占全国粮食的比重上升',
      '2024 年秋粮增产量超过 1109 万吨',
      '2024 年三季粮食同比增速的算术平均等于全年增速',
    ],
    1,
    '全年同比增速约 1109÷69541＝1.59%，低于夏粮增速，夏粮占比上升。早稻减产，基期值更大；秋粮增量约 730 万吨；全年增速应按基期产量加权。',
  ),
];
