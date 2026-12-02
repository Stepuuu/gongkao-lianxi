import { knowledgeUnits } from '../data/knowledge-study.js';
import { politicsUnits } from '../data/politics-study.js';
import { topics, topicIdFor } from '../data/topics.js';
import { main, questions, esc, uri, heading, link, back, sourceList } from './core.js';

const subjects = {
  knowledge: { title: '常识判断学习', section: '常识判断', units: knowledgeUnits },
  politics: { title: '政治理论学习', section: '政治理论', units: politicsUnits },
};
const topicMap = new Map(topics.map((topic) => [topic.id, topic]));
const unitHref = (subject, unit) => '#study/' + uri(subject + '~' + unit.id);

export function knowledgeStudyPage(value = '') {
  const [requested, unitId] = value.split('~');
  const subjectId = Object.hasOwn(subjects, requested) ? requested : 'knowledge';
  const subject = subjects[subjectId];
  const units = subject.units;
  const selected = units.find((unit) => unit.id === unitId) || units[0];
  if (!selected) {
    main.innerHTML = back('#xingce', '行测') + heading(subject.title, '学习内容正在整理。');
    return;
  }
  const topicIds = [...new Set(units.map((unit) => unit.topicId))];
  const related = units.filter((unit) => unit.topicId === selected.topicId);
  const originalCount = questions.filter((question) =>
    question.originalMedia && topicIdFor(question) === selected.topicId,
  ).length;
  const options = topicIds.map((id) => '<option value="' + esc(id) + '"' +
    (id === selected.topicId ? ' selected' : '') + '>' + esc(topicMap.get(id)?.title || id) + '</option>');
  const directory = related.map((unit) => '<a class="study-unit-link" href="' + esc(unitHref(subjectId, unit)) + '"' +
    (unit === selected ? ' aria-current="page"' : '') + '>' + esc(unit.title) + '</a>').join('');
  const index = units.indexOf(selected);
  main.innerHTML = back('#xingce/' + uri(subject.section), '行测 · ' + subject.section) +
    heading(subject.title, topicIds.length + ' 个考点，' + units.length + ' 个学习单元。先读知识与易混点，再用历年原卷题检验。') +
    '<nav class="actions" aria-label="选择学习板块">' +
    Object.entries(subjects).map(([id, item]) =>
      '<a class="' + (id === subjectId ? 'btn' : 'outline') + '" href="#study/' + id + '"' +
        (id === subjectId ? ' aria-current="page"' : '') + '>' + esc(item.title) + '</a>',
    ).join('') + '</nav>' +
    '<div class="knowledge-study-layout"><aside class="panel study-directory" aria-label="考点目录">' +
    '<label class="field-label" for="study-topic">选择考点</label><select class="select" id="study-topic">' +
    options.join('') + '</select><p class="sub">本考点 ' + related.length + ' 个学习单元</p>' +
    '<nav class="study-unit-list" aria-label="学习单元">' + directory + '</nav></aside>' +
    '<article class="panel study-lesson"><p class="eyebrow">' + esc(topicMap.get(selected.topicId)?.title) + '</p>' +
    '<h2>' + esc(selected.title) + '</h2><h3>考点要点</h3><ul class="prose study-points">' +
    selected.points.map((point) => '<li>' + esc(point) + '</li>').join('') + '</ul>' +
    '<section class="study-distinction"><h3>易混辨析</h3><p class="prose">' + esc(selected.pitfall) + '</p></section>' +
    '<h3>材料应用</h3><p class="prose">' + esc(selected.example) + '</p>' +
    '<details class="previous"><summary>原文依据</summary>' + sourceList(selected.sources) + '</details>' +
    '<div class="actions previous">' +
    (originalCount ? link('#originals/' + uri('topic~' + selected.topicId), '练本考点原卷题 · ' + originalCount + ' 题', 'btn') : '') +
    link('#topic/' + uri(selected.topicId), '查看本考点专项', originalCount ? 'outline' : 'btn') +
    '</div><nav class="study-page-turn previous" aria-label="切换学习单元">' +
    (index > 0 ? link(unitHref(subjectId, units[index - 1]), '← ' + units[index - 1].title, 'textlink') : '<span></span>') +
    (index + 1 < units.length ? link(unitHref(subjectId, units[index + 1]), units[index + 1].title + ' →', 'textlink') : '') +
    '</nav></article></div>';
  main.querySelector('#study-topic').onchange = (event) => {
    const first = units.find((unit) => unit.topicId === event.target.value);
    if (first) location.hash = unitHref(subjectId, first);
  };
}
