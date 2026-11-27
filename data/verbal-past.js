// These links use the PDF viewer's physical page count, including the cover.
// Read the full question on the publisher's site. The notes below are original.
const book = 'https://static.32xueyuan.com/zq/u/cms/zj/202503/0314025644si.pdf';

function item(year, questionNo, topicId, title, page, keyPage, answer, explanation) {
  return {
    id: 'verbal-zj-a-' + year + '-' + questionNo,
    topicId, year, questionNo, title: '浙江省考 A 类 · ' + title,
    pageUrl: book + '#page=' + page, keyUrl: book + '#page=' + keyPage,
    answer, explanation
  };
}

export const verbalPast = [
  item(2024, 21, 'single-fill', '平台抽成与司机收入', 6, 170, 2,
    '先画出两条收益线：司机少交抽成，平台也有机会因乘客增加而受益。空格前已有否定，所以空内要放“一方所得必为另一方所失”的概念。若填入双赢，整句反倒否定了后文说明的结果。'),
  item(2024, 22, 'multi-fill', '蟹壳制电池', 6, 171, 1,
    '先读第二空。作者讨论原料从哪里来、储量是否充足，没有比较哪种原料性能最合适。再回到开头，日常餐桌上的甲壳与电池材料之间的反差，说明的是选材意外。题干始于 PDF 第 6 页，选项在第 7 页。'),
  item(2024, 25, 'multi-fill', '电视剧如何表现现实', 7, 171, 1,
    '把第二空的家国叙事与后半句的街坊日常并读，作者切换的是叙事尺度。感人程度和后世评价都解释不了这个对照。回填第一空时，再看哪个动词能表示创作者借人物故事审视社会生活。'),
  item(2024, 27, 'idiom-meaning', '旅游市场的投诉与经营手段', 7, 172, 0,
    '第一空只需说明投诉多次发生，定性为罄竹难书会把一般纠纷说得过重。第二空要能被商家当成一种经营门路；旁门左道可以指不正当的途径，而歪风邪气是对风气的描述。'),
  item(2024, 28, 'idiom-context', '图画书的内容与品质', 7, 172, 3,
    '先锁定第二空的主语是“品质”。适合评价品质高低不一的是参差不齐。滥竽充数通常指用不合格者凑数，不能直接描述品质的分布。第一空还需解释字少的图画书为何能容纳丰富内容。选项在 PDF 第 8 页。'),
  item(2024, 34, 'sentence-ordering', '街头摊贩的服务与管理', 8, 173, 3,
    '先找问题与回答：③问怎样兼顾各方，⑤给出听取民意的办法，应先问后答。再向前追，⑥引出治理难题，①才展开生计、便利和秩序的冲突。②提供管理实践，④把做法归纳为治理原则。本题跨 PDF 第 8—9 页。'),
  item(2024, 35, 'sentence-ordering', '彩色玻璃与物理实验', 9, 173, 3,
    '分清两组行动者。早期工匠积累配色经验，后来科学家借用这些经验做实验，因此④⑤应在③②之前。⑥给出具体材料与加工条件的例子，①再由实验现象推出关于颜色的结论。'),
  item(2023, 32, 'sentence-ordering', '儿童读物的出版门槛', 78, 247, 1,
    '④提出参与队伍扩大，⑥给出出版社数量，⑤才有依据判断出版格局发生了什么变化。后半段由②提出门槛要求，③说明现实中还缺什么，①给出请专家共同把关的办法。')
];
