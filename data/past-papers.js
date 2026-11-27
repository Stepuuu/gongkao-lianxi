// The files stay on their publishers' sites. PDF fragments use physical pages,
// including covers and contents, so readers land on the selected paper.
const huatuIndex = "https://hn.huatu.com/2024/0930/1603351.html";
const nationalBook = "https://static.32xueyuan.com/zq//u/cms/www/202410/23103951dzu6.pdf";
const zhejiangBook = "https://static.32xueyuan.com/zq/u/cms/zj/202503/0314025644si.pdf";
const beijingOutline = "https://www.beijing.gov.cn/gongkai/rsxx/gwyzk/202511/P020251110416492086501.pdf";

function huatu(year, level, lastQuestion, caveat = "") {
  const filename = year + "年国家公务员考试《行测》真题（" + level + "）题干.pdf";
  return {
    year, exam: "国考", title: "国考行测 · " + level,
    url: "https://u3.huatu.com/uploads/soft/240930/" + encodeURIComponent(filename),
    fileType: "PDF", sourceUrl: huatuIndex,
    note: "湖南华图整理的题干卷，编至第 " + lastQuestion + " 题。可直接打开，无需登录。" + caveat
  };
}

function xingguang(year, exam, level, filename, pages) {
  const url = "https://upload.xingguanggongkao.com/pdf/" + encodeURIComponent(filename + ".pdf");
  return {
    year, exam, title: exam + "行测 · " + level + "（考生回忆版）",
    url, fileType: "PDF", sourceUrl: url,
    note: "星光公考整理，" + pages + " 页，可直接打开，无需登录。卷内编至第 130 题，回忆内容与现场试卷可能有出入。"
  };
}

function collection(year, exam, level, book, first, last, extra = "") {
  return {
    year, exam, title: exam + "行测 · " + level, url: book + "#page=" + first,
    fileType: "PDF", sourceUrl: book,
    note: "展鸿历年试卷汇编，可直接打开，无需登录。本卷在 PDF 第 " + first + "—" + last +
      " 页，参考解析在书后。若浏览器未跳页，可手动输入页码。" + extra
  };
}

export const pastPapers = [
  xingguang(2026, "国考", "行政执法卷", "2026年国家公务员录用考试《行测》真题（行政执法卷-考生回忆版）", 25),
  xingguang(2026, "国考", "地市卷", "2026年国家公务员录用考试《行测》真题（地市卷-考生回忆版）-估分", 26),
  xingguang(2025, "国考", "行政执法卷", "2025年国家公务员录用考试《行测》真题（行政执法卷-考生回忆版-估分）", 26),
  xingguang(2025, "上海市考", "A 卷", "2025年上海公务员录用考试《行测》真题（A卷-考生回忆版）", 27),
  collection(2024, "国考", "副省级", nationalBook, 4, 31),
  collection(2024, "国考", "行政执法类", nationalBook, 72, 97),
  collection(2024, "国考", "地市级（部分题缺失）", nationalBook, 39, 64, "回忆版，第 48、56、57 题标注缺失。"),
  collection(2024, "浙江省考", "A 类", zhejiangBook, 3, 26),
  collection(2024, "浙江省考", "B 类", zhejiangBook, 27, 49),
  collection(2024, "浙江省考", "C 类", zhejiangBook, 50, 72),
  huatu(2023, "行政执法类", 130),
  huatu(2023, "副省级", 135),
  collection(2023, "浙江省考", "A 类", zhejiangBook, 73, 96),
  collection(2023, "浙江省考", "B 类", zhejiangBook, 97, 119),
  collection(2023, "浙江省考", "C 类", zhejiangBook, 120, 142),
  huatu(2022, "市地级", 130),
  huatu(2022, "行政执法类", 130),
  huatu(2022, "副省级", 135, "有一道题的配图在文件内标注暂缺。"),
  collection(2022, "浙江省考", "A 类", zhejiangBook, 143, 167),
  huatu(2021, "市地级", 130),
  huatu(2021, "副省级", 135),
  huatu(2020, "市地级", 130),
  huatu(2020, "副省级", 135)
];

// Numerical data and choice values from the cited questions. Prompts are
// independently worded and the worked solutions are written for this site.
function series(year, number, pdfPage, terms, options, answer, explanation) {
  return {
    id: "past-zj-" + year + "-a-" + number, methodId: "quantity", difficulty: "进阶", origin: "past", year,
    stem: "依照已有各项的排列规律，选出下一个数。\n" + terms.join("，") + "，（　）",
    options: options.map(String), answer, explanation,
    sourceTitle: year + " 年浙江省考行测 A 类第 " + number + " 题（展鸿整理，解析重写）",
    sourceUrl: zhejiangBook + "#page=" + pdfPage
  };
}

export const pastQuestions = [
  series(2024, 51, 13, [3, -5, 6, -9, 11, -15, 18, -23], [-33, 27, 35, 45], 1,
    "符号交替，先只看奇数位置的 3、6、11、18。它们依次增加 3、5、7，下一步增加 9，得到 27。偶数位置的绝对值 5、9、15、23 则依次增加 4、6、8。"),
  series(2024, 52, 13, [3, 6, 15, 39, 102, 267], [666, 669, 696, 699], 3,
    "从第三项起，每项等于前一项的三倍减去再前一项。用中段验证，3 × 39 − 15 = 102，3 × 102 − 39 = 267。于是下一项为 3 × 267 − 102 = 699。"),
  series(2024, 55, 13, [1.4, 4.2, 21, 147, 1323], [12043, 13042, 14553, 16048], 2,
    "相邻两项的倍数依次是 3、5、7、9。按连续奇数递增，下一个倍数是 11，1323 × 11 = 14553。"),
  series(2023, 51, 83, [7, 8, 9, 11, 17, 41], [86, 123, 161, 192], 2,
    "先作差，得到 1、1、2、6、24。相邻差值依次乘 1、2、3、4，所以下一个差值是 24 × 5 = 120，下一项是 41 + 120 = 161。"),
  {
    id: "past-zj-2022-a-01", adapted:true, methodId: "quantity", difficulty: "基础", origin: "past", year: 2022,
    stem: "按普通速度，甲货售完需 20 天，乙货需 25 天。两种货从同一天开卖，其间有若干天同步提速，甲按普通速度的 2 倍、乙按普通速度的 3 倍销售，最后同时售完。提速了几天？",
    options: ["3 天", "5 天", "8 天", "10 天"], answer: 1,
    explanation: "设实际共卖 n 天，其中有 t 天提速。甲比全程普通销售多完成 t 天的销量，故 n + t = 20；乙多完成 2t 天的销量，故 n + 2t = 25。两式相减，t = 5。",
    sourceTitle: "2022 年浙江省考行测 A 类第 1 题（展鸿整理，题意重述）",
    sourceUrl: zhejiangBook + "#page=143"
  },
  {
    id: "sample-bj-2026-sequence", methodId: "quantity", difficulty: "基础", origin: "official-sample", year: 2026,
    stem: "数列 2、9、16、23、30 的下一项是多少？",
    options: ["35", "37", "39", "41"], answer: 1,
    explanation: "每次增加 7，30 + 7 = 37。可先检查全部相邻项的差，避免仅凭开头两项判断。",
    sourceTitle: "北京市公务员局 · 2026 年度公共科目笔试考试大纲第 8 页，数字推理例题",
    sourceUrl: beijingOutline + "#page=8"
  },
  {
    id: "sample-bj-2026-walk", methodId: "quantity", difficulty: "基础", origin: "official-sample", year: 2026,
    stem: "调研于 9:00 开始，须早到 10 分钟。从地铁出口步行到目的地全程 1.44 千米，步速为每秒 1.2 米。最迟何时离开地铁出口？",
    options: ["8:26", "8:30", "8:36", "8:40"], answer: 1,
    explanation: "1440 米 ÷ 1.2 米/秒 = 1200 秒，即 20 分钟。须在 8:50 到达，倒推 20 分钟，最迟 8:30 出发。",
    sourceTitle: "北京市公务员局 · 2026 年度公共科目笔试考试大纲第 8—9 页，数学运算例题（题意重述）",
    sourceUrl: beijingOutline + "#page=8"
  }
];
