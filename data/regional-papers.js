// Files remain on the publishers' sites. Each keyed edition represents the same
// sitting only once, even where its publisher also lists a duplicate attachment.
const starIndex = 'https://www.xingguanggongkao.com/XingQuestion/paperList/subject_id/2/area_id/';
const shandong2022 = 'https://sd.lgwy.net/upload/default/20231201/06a047088edf6d29a9d50501c817934b.pdf';
const sourcePages = {
  江苏: 'https://www.chinagwy.net/zjsk/317976.jhtml',
  安徽: 'https://www.gwyks.cn/zjsk/320590.jhtml',
};

function examName(region) {
  if (region === '新疆兵团') return '新疆兵团公务员考试';
  if (['北京', '天津', '重庆'].includes(region)) return region + '市考';
  if (['内蒙古', '广西', '西藏', '宁夏', '新疆'].includes(region)) return region + '区考';
  return region + '省考';
}

// The original filenames are recorded verbatim because some PDFs use different
// regional abbreviations or include an edition suffix absent from the listing.
function recalled(region, areaId, filename, count, pages, hasAnswerQr, gaps = '') {
  const year = Number(filename.slice(0, 4));
  const exam = examName(region);
  const title = filename.slice(5, -4);
  const answer = hasAnswerQr ? '题本末附扫码核对答案入口。' : '本文件为题本，未附逐题文字解析。';
  return {
    region, year, exam, title, fileType: 'PDF',
    url: 'https://upload.xingguanggongkao.com/pdf/' + encodeURIComponent(filename),
    sourceUrl: starIndex + areaId + '/year/' + year + '.html',
    note: '星光公考考生回忆版，共 ' + pages + ' 页，题号编至第 ' + count + ' 题。' + gaps + answer + 'PDF 可直接打开。',
  };
}

function keyed(region, year, level, url, pages, firstKeyPage, detail = '') {
  const exam = examName(region);
  const keyNote = firstKeyPage === 1 ? '' : '参考答案与解析从 PDF 第 ' + firstKeyPage + ' 页起。';
  return {
    region, year, exam, title: exam + '行测' + (level ? ' · ' + level : '') + '（附参考答案）',
    url, fileType: 'PDF', sourceUrl: sourcePages[region], keyUrl: url + '#page=' + firstKeyPage,
    note: '展鸿整理卷，共 ' + pages + ' 页。' + keyNote + detail + 'PDF 可直接打开。',
  };
}

export const regionalPapers = [
  // 2026
  recalled("天津", 323, "2026年天津市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("河北", 324, "2026年河北省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 26, true),
  recalled("山西", 325, "2026年山西公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, false),
  recalled("内蒙古", 326, "2026年内蒙古公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 26, true),
  recalled("辽宁", 327, "2026年辽宁公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, true),
  recalled("黑龙江", 329, "2026年黑龙江公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("安徽", 333, "2026年安徽省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 24, true),
  recalled("福建", 334, "2026年福建省公务员录用考试《行测》真题（考生回忆版--估分版）.pdf", 120, 23, false),
  recalled("江西", 335, "2026年江西公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 25, false),
  recalled("河南", 337, "2026年河南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("湖北", 338, "2026年湖北省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, false),
  recalled("湖南", 339, "2026年湖南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("广东", 340, "2026年广东省公务员录用考试《行测》真题（考生回忆版）.pdf", 90, 20, false),
  recalled("广西", 341, "2026年广西公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 21, true),
  recalled("海南", 342, "2026年海南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 19, true),
  recalled("重庆", 343, "2026年重庆市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("四川", 344, "2026年四川省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 22, true),
  recalled("贵州", 345, "2026年贵州省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, true),
  recalled("云南", 346, "2026年云南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 20, true),
  recalled("陕西", 348, "2026年陕西省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("甘肃", 349, "2026年甘肃省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("青海", 350, "2026年青海公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("新疆", 352, "2026年新疆公务员录用考试《行测》真题（考生回忆版）.pdf", 115, 22, true),
  // 2025
  recalled("天津", 323, "2025年天津市公务员录用考试《行测》真题（考生回忆版）---估分.pdf", 120, 23, true),
  recalled("河北", 324, "2025年河北省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 26, true),
  recalled("山西", 325, "2025年山西公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 26, false),
  recalled("内蒙古", 326, "2025年内蒙古公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 24, true),
  recalled("辽宁", 327, "2025年辽宁公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("黑龙江", 329, "2025年黑龙江公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("江苏", 331, "2025年江苏省公务员录用考试《行测》真题（A卷-考生回忆版）.pdf", 135, 28, true),
  recalled("江苏", 331, "2025年江苏省公务员录用考试《行测》真题（B卷-考生回忆版）.pdf", 135, 27, false),
  recalled("江苏", 331, "2025年江苏省公务员录用考试《行测》真题（C卷-考生回忆版）.pdf", 130, 25, true),
  recalled("安徽", 333, "2025年安徽省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 26, true),
  recalled("福建", 334, "2025年福建省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("江西", 335, "2025年江西公务员录用考试《行测》真题（考生回忆版）.pdf", 135, 26, true),
  recalled("山东", 336, "2025年山东省公务员考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("河南", 337, "2025年河南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("湖北", 338, "2025年湖北省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, true),
  recalled("湖南", 339, "2025年湖南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("广东", 340, "2025年广东省公务员录用考试《行测》真题（考生回忆版）.pdf", 90, 17, true),
  recalled("广西", 341, "2025年广西公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, true),
  recalled("海南", 342, "2025年海南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 20, true),
  recalled("重庆", 343, "2025年重庆市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, true),
  recalled("四川", 344, "2025年四川省公务员录用考试《行测》真题（考生回忆版）---估分.pdf", 100, 21, true),
  recalled("贵州", 345, "2025年贵州省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, true),
  recalled("云南", 346, "2025年云南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 21, true),
  recalled("陕西", 348, "2025年陕西省公务员录用考试《行测》真题（考生回忆版）---估分.pdf", 120, 25, true),
  recalled("甘肃", 349, "2025年甘肃省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("青海", 350, "2025年青海公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, true),
  recalled("宁夏", 351, "2025年宁夏公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("新疆", 352, "2025年新疆公务员录用考试《行测》真题（考生回忆版）.pdf", 115, 23, true),
  recalled("新疆兵团", 352, "2025年新疆兵团公务员录用考试《行测》真题（考生回忆版）.pdf", 115, 22, true),
  // 2024
  keyed("安徽", 2024, "", "https://static.32xueyuan.com/zq//u/cms/ah/202501/23111930v9rh.pdf", 30, 1, "每道题后附参考答案字母。"),
  keyed("江苏", 2024, "A 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/221409378lxq.pdf", 64, 24, "部分题目在本版中标为缺失。"),
  recalled("天津", 323, "2024年天津市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, true),
  recalled("河北", 324, "2024年河北省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 26, true),
  recalled("山西", 325, "2024年山西省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, true),
  recalled("辽宁", 327, "2024年辽宁省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("吉林", 328, "2024年吉林省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 17, true),
  recalled("黑龙江", 329, "2024年黑龙江省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("江苏", 331, "2024年江苏省公务员录用考试《行测》真题（B卷-考生回忆版）.pdf", 135, 27, true),
  recalled("江苏", 331, "2024年江苏省公务员录用考试《行测》真题（C卷-考生回忆版）.pdf", 130, 26, false),
  recalled("福建", 334, "2024年福建省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("江西", 335, "2024年江西省公务员录用考试《行测》真题（考生回忆版）.pdf", 135, 27, true),
  recalled("山东", 336, "2024年山东省公务员考试《行测》真题（考生回忆版）.pdf", 120, 25, true),
  recalled("河南", 337, "2024年河南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, false),
  recalled("湖北", 338, "2024年湖北省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 26, true),
  recalled("湖南", 339, "2024年湖南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("广东", 340, "2024年广东省公务员录用考试《行测》真题（考生回忆版）.pdf", 90, 20, false),
  recalled("广西", 341, "2024年广西公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 21, true),
  recalled("海南", 342, "2024年海南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 20, true),
  recalled("重庆", 343, "2024年重庆市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("四川", 344, "2024年四川省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 21, false),
  recalled("贵州", 345, "2024年贵州省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 20, true),
  recalled("云南", 346, "2024年云南省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 18, true),
  recalled("陕西", 348, "2024年陕西省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("甘肃", 349, "2024年甘肃省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  recalled("青海", 350, "2024年青海省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("宁夏", 351, "2024年宁夏公务员录用考试《行测》真题（考生回忆版）.pdf", 115, 21, true),
  recalled("新疆", 352, "2024年新疆公务员考试《行测》真题（考生回忆版）.pdf", 115, 23, true),
  // 2023
  keyed("江苏", 2023, "A 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/221409492igb.pdf", 67, 26),
  keyed("江苏", 2023, "B 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141018p80w.pdf", 63, 24),
  recalled("北京", 322, "2023年北京市公务员录用考试《行测》真题（考生回忆版）.pdf", 135, 23, true, "第 27 题在该文件中标为缺失。"),
  recalled("天津", 323, "2023年天津市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("河北", 324, "2023年河北省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 25, false),
  recalled("山西", 325, "2023年山西省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, true),
  recalled("内蒙古", 326, "2023年内蒙古公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("辽宁", 327, "2023年辽宁省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, false),
  recalled("吉林", 328, "2023年吉林省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 21, true),
  recalled("黑龙江", 329, "2023年黑龙江省公务员录用考试《行测》真题（考生回忆版）.pdf", 119, 22, true),
  recalled("安徽", 333, "2023年安徽省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, true),
  recalled("福建", 334, "2023年福建省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("江西", 335, "2023年江西省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 24, true),
  recalled("山东", 336, "2023年山东省公务员录用考试《行测》真题（考生回忆版）.pdf", 90, 17, true),
  recalled("河南", 337, "2023年河南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, false),
  recalled("湖北", 338, "2023年湖北省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 25, true),
  recalled("湖南", 339, "2023年湖南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("广东", 340, "2023年广东省公务员录用考试《行测》真题（乡镇卷-考生回忆版）.pdf", 100, 18, true),
  recalled("广东", 340, "2023年广东省公务员录用考试《行测》真题（县级卷-考生回忆版）.pdf", 100, 20, true),
  recalled("广西", 341, "2023年广西公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 23, false),
  recalled("海南", 342, "2023年海南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, false),
  recalled("重庆", 343, "2023年重庆市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  recalled("四川", 344, "2023年四川省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 21, true),
  recalled("贵州", 345, "2023年贵州省公务员录用考试《行测》真题（考生回忆版）.pdf", 109, 21, true),
  recalled("云南", 346, "2023年云南省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 20, false),
  recalled("陕西", 348, "2023年陕西省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 25, false),
  recalled("甘肃", 349, "2023年甘肃省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, false),
  recalled("青海", 350, "2023年青海省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("宁夏", 351, "2023年宁夏公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, true),
  // 2022
  {
    region: '山东', year: 2022, exam: '山东省考', title: '山东省考行测（附参考答案）', fileType: 'PDF',
    url: shandong2022, sourceUrl: shandong2022, keyUrl: shandong2022 + '#page=22',
    note: '联创世华整理卷，共 30 页。前 21 页为 90 题的题本，第 22 页起为参考答案与解析。PDF 可直接打开。',
  },
  keyed("安徽", 2022, "", "https://static.32xueyuan.com/zq//u/cms/ah/202501/23111927qi0v.pdf", 41, 24),
  keyed("江苏", 2022, "A 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141044qnui.pdf", 66, 27),
  keyed("江苏", 2022, "B 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141041pls8.pdf", 67, 25),
  keyed("江苏", 2022, "C 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141019a8r7.pdf", 61, 24),
  recalled("北京", 322, "2022年北京市公务员录用考试《行测》真题（考生回忆版）.pdf", 135, 25, true),
  recalled("天津", 323, "2022年天津市公务员录用考试《行测》真题（考生回忆版）.pdf", 90, 17, true),
  recalled("河北", 324, "2022年河北省公务员录用考试《行测》真题（考生回忆版）.pdf", 130, 23, true),
  recalled("山西", 325, "2022年山西省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 24, true),
  recalled("内蒙古", 326, "2022年内蒙古公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("辽宁", 327, "2022年辽宁省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, false),
  recalled("吉林", 328, "2022年吉林省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 20, false),
  recalled("黑龙江", 329, "2022年黑龙江省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("福建", 334, "2022年福建省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("江西", 335, "2022年江西省公务员录用考试《行测》真题（考生回忆版）.pdf", 135, 25, true),
  recalled("河南", 337, "2022年河南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("湖北", 338, "2022年湖北省公务员录用考试《行测》真题（考生回忆版）.pdf", 125, 24, false),
  recalled("湖南", 339, "2022年湖南省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, false),
  recalled("广东", 340, "2022年广东省公务员录用考试《行测》真题（乡镇卷-考生回忆版）.pdf", 100, 21, false),
  recalled("广东", 340, "2022年广东省公务员录用考试《行测》真题（县级卷-考生回忆版）.pdf", 100, 23, false),
  recalled("广西", 341, "2022年广西公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 21, true),
  recalled("海南", 342, "2022年海南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 22, true),
  recalled("重庆", 343, "2022年重庆市公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("四川", 344, "2022年四川省公务员录用考试《行测》真题（下半年-考生回忆版）.pdf", 100, 21, true),
  recalled("四川", 344, "2022年四川省公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 20, true),
  recalled("贵州", 345, "2022年贵州省公务员录用考试《行测》真题（考生回忆版）.pdf", 115, 22, false),
  recalled("云南", 346, "2022年云南省公务员录用考试《行测》真题（考生回忆版）.pdf", 110, 19, true),
  recalled("陕西", 348, "2022年陕西省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 23, true),
  recalled("甘肃", 349, "2022年甘肃省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 24, false),
  recalled("青海", 350, "2022年青海省公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 22, true),
  // 2021
  keyed("安徽", 2021, "", "https://static.32xueyuan.com/zq//u/cms/ah/202501/23111927bs4v.pdf", 54, 1, "每道题后附参考答案和解析。"),
  keyed("江苏", 2021, "A 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141229nfbp.pdf", 64, 27),
  keyed("江苏", 2021, "B 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141227sfi7.pdf", 66, 28),
  keyed("江苏", 2021, "C 类", "https://static.32xueyuan.com/zq//u/cms/zj/202411/22141227aujv.pdf", 60, 25),
  // 2020
  keyed("安徽", 2020, "A 卷", "https://static.32xueyuan.com/zq//u/cms/ah/202501/231119252dib.pdf", 37, 23),
  // 2019
  keyed("安徽", 2019, "A 卷", "https://static.32xueyuan.com/zq//u/cms/ah/202501/23111920bgyn.pdf", 34, 22),
  recalled("西藏", 347, "2019年西藏公务员录用考试《行测》真题（考生回忆版）.pdf", 100, 20, true),
  // 2016
  recalled("西藏", 347, "2016年西藏公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 21, true),
  // 2010
  recalled("西藏", 347, "2010年西藏公务员录用考试《行测》真题（考生回忆版）.pdf", 120, 19, true),
];
