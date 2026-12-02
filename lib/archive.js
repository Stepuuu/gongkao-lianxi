import { regionalPapers } from '../data/regional-papers.js';
import { pastPapers } from '../data/past-papers.js';

export const archiveSubjects = { xingce: '行测', shenlun: '申论' };
const sourceAreas = { 国考: 281, 江苏: 291, 浙江: 292, 山东: 296 };

// Each attachment is linked from its regional index and contains materials and writing prompts.
function essayPaper(region, year, edition, path, pages) {
  const exam = region === '国考' ? region : region + '省考';
  return {
    subject: 'shenlun', region, year, exam,
    title: exam + '申论 · ' + edition,
    note: '星光公考整理的考生回忆版，含给定资料和作答要求，共 ' + pages + ' 页。',
    url: 'https://upload.xingguanggongkao.com/admin/' + path + '.pdf',
    sourceUrl: 'https://www.xingguanggongkao.com/ShenQuestion/paperList/subject_id/3/area_id/' + sourceAreas[region] + '.html',
    fileType: 'PDF',
  };
}

const essayPapers = [
  essayPaper('国考', 2026, '行政执法卷', '20260603/6a1ffd231fbe5', 7),
  essayPaper('国考', 2026, '副省卷', '20261123/6b040affcf4a8', 7),
  essayPaper('国考', 2026, '地市卷', '20261123/6b0409cb5f1ae', 7),
  essayPaper('国考', 2025, '地市卷', '20250916/68c8c90135e9a', 7),
  essayPaper('国考', 2025, '副省卷', '20250916/68c8c9169cf8a', 7),
  essayPaper('国考', 2025, '行政执法卷', '20260722/6a602fde82770', 7),
  essayPaper('国考', 2024, '行政执法卷', '20240220/65d40909933f1', 10),
  essayPaper('国考', 2024, '地市卷', '20240823/66c8082709675', 9),
  essayPaper('国考', 2024, '副省卷', '20240823/66c808515397f', 9),
  essayPaper('国考', 2023, '行政执法卷', '20231221/6583fc129dc44', 9),
  essayPaper('国考', 2023, '副省卷', '20231226/658a9ecbb6282', 9),
  essayPaper('国考', 2023, '地市卷', '20231226/658a9eeb59607', 9),
  essayPaper('江苏', 2025, 'A卷', '20251015/68ef5b0f46f14', 7),
  essayPaper('江苏', 2025, 'B卷', '20251015/68ef5b28f3cd3', 6),
  essayPaper('江苏', 2025, 'C卷', '20251015/68ef5b3cec0f4', 7),
  essayPaper('江苏', 2024, 'A卷', '20251205/693292cd37918', 7),
  essayPaper('江苏', 2024, 'B卷', '20240823/66c80869e0db3', 9),
  essayPaper('江苏', 2024, 'C卷', '20240823/66c8087b19e2b', 8),
  essayPaper('江苏', 2023, 'A卷', '20231226/658a9ff757f46', 10),
  essayPaper('江苏', 2023, 'B卷', '20231226/658a9fe15feb3', 9),
  essayPaper('浙江', 2026, 'A卷', '20260827/6a8ffedc0f50d', 7),
  essayPaper('浙江', 2026, 'B卷', '20260819/6a855975d6e29', 5),
  essayPaper('浙江', 2026, 'C卷', '20260827/6a8ffe8575131', 7),
  essayPaper('浙江', 2025, 'A卷', '20251015/68ef601bafa96', 7),
  essayPaper('浙江', 2025, 'C卷', '20251015/68ef602e2c1d5', 6),
  essayPaper('浙江', 2025, 'B卷', '20251015/68ef603faa416', 6),
  essayPaper('浙江', 2024, 'A卷', '20240823/66c808a22b257', 8),
  essayPaper('浙江', 2024, 'B卷', '20250122/679055da38d9d', 6),
  essayPaper('浙江', 2023, 'A卷', '20231226/658aa1b0ccb21', 9),
  essayPaper('浙江', 2023, 'B卷', '20231226/658aa19df0a0d', 7),
  essayPaper('浙江', 2023, 'C卷', '20231226/658aa1827e7ae', 7),
  essayPaper('山东', 2024, 'B卷', '20260123/697345912ed91', 7),
  essayPaper('山东', 2023, 'A卷', '20260104/695a136d9e601', 6),
];
const regions = { 浙江省考: '浙江', 上海市考: '上海', 国考: '国考' };
const choicePapers = [...regionalPapers, ...pastPapers].map((paper) => ({
  ...paper,
  subject: 'xingce',
  region: paper.region || regions[paper.exam] || paper.exam,
}));

export const archivePapers = [...choicePapers, ...essayPapers].sort((a, b) => b.year - a.year);
