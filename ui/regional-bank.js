import { regionalDrills } from '../data/regional-drills.js';
import { originalPaperGroups } from '../lib/archive-practice.js';
import { main, state, questions, esc, uri, heading, back, link } from './core.js';
export const byRegionalId = new Map(regionalDrills.map((q) => [q.id, q]));
const originals = originalPaperGroups(questions);
const papers = new Map();
for (const q of regionalDrills) {
  if (!papers.has(q.paperId)) papers.set(q.paperId, []);
  papers.get(q.paperId).push(q);
}
for (const items of papers.values()) items.sort((a, b) => a.questionNo - b.questionNo);
export function paperItems(id) {
  return papers.get(id) || [];
}
function attempts() {
  return new Map((state.sourceDrills || []).map((entry) => [entry.id, entry]));
}
export function regionalPage(paperId) {
  const records = attempts();
  if (papers.has(paperId)) {
    const list = paperItems(paperId),
      first = list[0];
    const answered = list.filter((q) => records.has(q.id)),
      correct = answered.filter((q) => records.get(q.id).choice === q.answer);
    main.innerHTML =
      back('#pastbank', '各地真题库') +
      heading(first.title, first.region + ' · ' + first.year + ' 年 · 已核对 ' + list.length + ' 题') +
      '<section class="panel"><p>已做 ' +
      answered.length +
      ' 题，答对 ' +
      correct.length +
      ' 题。</p><div class="actions">' +
      (originals.has(paperId) ? link('#originals/' + uri(paperId), '在本站做原题（' + originals.get(paperId).items.length + ' 题）', 'btn') : '') +
      (originals.size ? link('#originals', '查看全部原题整理版') : '') +
      link('#source/' + uri((list.find((q) => !records.has(q.id)) || first).id), '继续按卷作答', 'btn') +
      '</div></section>' +
      '<div class="controls"><select aria-label="题目模块" id="src-section"><option value="">全部模块</option>' +
      [...new Set(list.map((q) => q.section))].map((s) => '<option>' + esc(s) + '</option>').join('') +
      '</select><label><input type="checkbox" id="src-wrong"> 只看错题</label></div><div id="paper-items" class="panel paper-numbers"></div>';
    function draw() {
      const section = main.querySelector('#src-section').value,
        wrong = main.querySelector('#src-wrong').checked;
      const rows = list.filter(
        (q) =>
          (!section || q.section === section) &&
          (!wrong || (records.has(q.id) && records.get(q.id).choice !== q.answer)),
      );
      main.querySelector('#paper-items').innerHTML =
        rows
          .map((q) => {
            const entry = records.get(q.id),
              result = !entry ? '' : entry.choice === q.answer ? ' ✓' : ' ×';
            return link('#source/' + uri(q.id), '第 ' + q.questionNo + ' 题' + result, 'outline');
          })
          .join('') || '<p>此筛选下没有题目。</p>';
    }
    main.querySelector('#src-section').onchange = main.querySelector('#src-wrong').onchange = draw;
    draw();
    return;
  }
  const list = [...papers.values()].sort(
    (a, b) => b[0].year - a[0].year || a[0].region.localeCompare(b[0].region, 'zh'),
  );
  const select = (id, label, values) =>
    '<label>' +
    label +
    ' <select class="select" id="' +
    id +
    '"><option value="">全部</option>' +
    values.map((v) => '<option>' + esc(v) + '</option>').join('') +
    '</select></label>';
  main.innerHTML =
    heading('各地真题库', '按试卷找到原题页，选择答案后可核对答案页。题号沿用原卷，未核实的题目跳过。') +
    (originals.size
      ? '<section class="panel previous"><h2>直接做原题</h2><p class="prose">' +
        [...originals.values()].reduce((sum, group) => sum + group.items.length, 0) +
        ' 道已整理原题可在本站作答，保留题面、图表与参考解析。各整理版的具体卷名、题号和出处见原题库。</p><div class="actions">' +
        link('#originals', '查看全部原题整理版', 'btn') + '</div></section>'
      : '') +
    '<details class="panel compact previous"><summary>题目从哪里来？</summary><p class="prose">这里的题按发布机构的原卷题号、原题所在页和答案页编目。' +
    regionalDrills.length +
    ' 个对卷题位可保存作答和成绩，打开原卷需要联网。不同卷型可能共用部分题目。</p><p class="prose">日常训练另有 ' +
    questions.length +
    ' 道内置题，其中 ' +
    questions.filter((q) => q.origin === 'past').length +
    ' 道为历年题或改述，' +
    questions.filter((q) => q.origin === 'official-sample').length +
    ' 道为官方大纲例题；开放数据集与项目原创分别标注。两种题库分别统计。</p></details><div class="inline previous">' +
    link('#direct', '网页内直接做题', 'btn') +
    link('#archive', '下载历年卷') +
    '</div><div class="controls">' +
    select('region', '地区', [...new Set(list.map((q) => q[0].region))]) +
    select('exam-year', '年度', [...new Set(list.map((q) => q[0].year))]) +
    '</div><p class="sub" id="bank-size" role="status"></p><div class="cards previous" id="region-cards"></div>';
  function draw() {
    const region = main.querySelector('#region').value,
      year = main.querySelector('#exam-year').value;
    const visible = list.filter(
      ([q]) => (!region || q.region === region) && (!year || String(q.year) === year),
    );
    main.querySelector('#bank-size').textContent =
      visible.length + ' 份试卷 · ' + visible.reduce((n, qs) => n + qs.length, 0) + ' 道可作答真题';
    main.querySelector('#region-cards').innerHTML =
      visible
        .map((qs) => {
          const q = qs[0];
          return (
            '<article class="card"><span class="eyebrow">' +
            esc(q.region) +
            ' · ' +
            esc(q.year) +
            '</span><h3><a href="#pastbank/' + uri(q.paperId) + '">' +
            esc(q.title) +
            '</a></h3><p>已做 ' +
            qs.filter((q) => records.has(q.id)).length +
            ' / ' +
            qs.length +
            ' 题</p><div class="actions">' +
            (originals.has(q.paperId) ? link('#originals/' + uri(q.paperId), '在本站做原题（' + originals.get(q.paperId).items.length + ' 题）', 'btn') : '') +
            link('#pastbank/' + uri(q.paperId), '查看全卷题号', 'textlink') +
            '</div></article>'
          );
        })
        .join('') || '<p>这个年度暂无已核验的对卷题，可切换地区或查看下载区。</p>';
  }
  main.querySelector('#region').onchange = main.querySelector('#exam-year').onchange = draw;
  draw();
}
