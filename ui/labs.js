import { idiomPairs, idiomSources } from '../data/idiom-lab.js';
import { orderPatterns } from '../data/order-lab.js';
import { esc, link, main, uri } from './core.js';

const dictionary = new Map(
  idiomSources.map((source) => [source.title.split('·').at(-1).trim(), source]),
);
// The dictionary indexes this variant under 走马看花.
const headwords = new Map([['走马观花', '走马看花']]);

function dictionaryLinks(pair) {
  return [pair.a, pair.b]
    .map((term) => {
      const source = dictionary.get(headwords.get(term) || term);
      if (!source) return '';
      return (
        '<a class="textlink" href="' +
        esc(source.url) +
        '" target="_blank" rel="noopener noreferrer">' +
        esc(source.title) +
        '<span class="blind">（在新标签页打开）</span> ↗</a>'
      );
    })
    .join('');
}

function pairEntry(pair) {
  const title = pair.a + ' / ' + pair.b;
  return (
    '<details class="point" data-idiom-pair><summary>' +
    esc(title) +
    '</summary>' +
    '<p><strong>辨析</strong>　' +
    esc(pair.difference) +
    '</p>' +
    '<p><strong>用例</strong>　' +
    esc(pair.example) +
    '</p>' +
    '<div class="inline previous">' +
    dictionaryLinks(pair) +
    '</div>' +
    '<div class="actions">' +
    link('#drill/one/' + uri(pair.questionId), '练这组词', 'outline') +
    '</div></details>'
  );
}

function idiomPanel() {
  return (
    '<details class="panel" id="idiom-lab"><summary>易混成语小词典 · ' +
    idiomPairs.length +
    ' 组</summary>' +
    '<label class="field-label previous" for="idiom-search">查成语、词义或例句</label>' +
    '<div class="controls"><input id="idiom-search" type="search" placeholder="例如：首当其冲、冲击、灯塔" aria-controls="idiom-results"></div>' +
    '<p class="sub" role="status" data-idiom-status>共 ' +
    idiomPairs.length +
    ' 组词</p>' +
    '<div id="idiom-results">' +
    idiomPairs.map(pairEntry).join('') +
    '</div></details>'
  );
}

function orderPanel() {
  return (
    '<section class="panel" aria-labelledby="order-lab-title"><h2 id="order-lab-title">按线索练排序</h2>' +
    orderPatterns
      .map(
        (pattern) =>
          '<article class="row"><div><h3>' +
          esc(pattern.title) +
          '</h3><p class="sub">' +
          esc(pattern.clue) +
          '</p>' +
          link('#drill/one/' + uri(pattern.questionId), '练习' + pattern.title + ' →', 'textlink') +
          '</div></article>',
      )
      .join('') +
    '</section>'
  );
}

export function labPanel(methodId) {
  if (methodId === 'idiom') return idiomPanel();
  if (methodId === 'sentence-order') return orderPanel();
  return '';
}

export function bindLab(methodId) {
  if (methodId !== 'idiom') return;
  const panel = main.querySelector('#idiom-lab');
  if (!panel) return;
  const input = panel.querySelector('#idiom-search');
  const status = panel.querySelector('[data-idiom-status]');
  const entries = panel.querySelectorAll('[data-idiom-pair]');
  input.oninput = () => {
    const keywords = input.value.trim().split(/\s+/u).filter(Boolean);
    let count = 0;
    idiomPairs.forEach((pair, index) => {
      const fields = [
        pair.a,
        pair.b,
        headwords.get(pair.a),
        headwords.get(pair.b),
        pair.difference,
        pair.example,
      ].join(' ');
      const matches = keywords.every((word) => fields.includes(word));
      entries[index].hidden = !matches;
      if (matches) count++;
    });
    status.textContent =
      keywords.length === 0
        ? '共 ' + count + ' 组词'
        : count
          ? '找到 ' + count + ' 组词'
          : '没有找到这组词。可以试试单个字，或输入词义里的关键词。';
  };
}
