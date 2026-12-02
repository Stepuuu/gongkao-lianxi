import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { affairs } from '../data/affairs.js';
import { sources, extractLinks, parseArticle, mergeArchive, collect, renderFeed } from '../scripts/update-affairs.mjs';

const [mee, nbs] = sources;
const path = './202611/t20261123_12345.html';
const url = new URL(path, nbs.url).href;
const list = '<li><a href="' + path + '">条目</a><a href="' + path + '">移动版</a></li>';
function article(date, fact, title = '工业增加值统计') {
  return '<meta content="' + title + '" name="ArticleTitle"><meta name="PubDate" content="' + date +
    '"><div class="trs_editor_view"><p>' + fact + '</p></div>';
}
const html = article('2026/11/24 09:00', '编者按。10月份，规模以上工业增加值同比实际增长4.8%。');
const item = parseArticle(html, nbs, url, '2026-11-27');

test('only official reports in the expected column are followed, once per URL', () => {
  assert.deepEqual(extractLinks(list + '<a href="https://other.invalid/' + path +
    '"><a href="https://www.stats.gov.cn/other/202611/t20261123_12345.html">', nbs), [url]);
});

test('published day comes from article metadata and extracted number is used in the question', () => {
  assert.equal(item.date, '2026-11-24');
  assert.equal(item.quiz.solution, '4.8');
  assert.match(item.quiz.prompt, /实际增长____%/);
  assert.doesNotMatch(item.quiz.prompt, /4\.8/);
  for (const date of ['2026-11-28', '2026-02-30', '26-11-27', '']) {
    assert.equal(parseArticle(article(date, item.fact), nbs, url, '2026-11-27'), null);
  }
  assert.equal(parseArticle('<html>暂时无法显示</html>', nbs, url, '2026-11-27'), null);
});

test('meeting actions and named documents generate specific cloze questions', () => {
  for (const [sentence, answer] of [
    ['国务院常务会议听取汇报并研究推进下一步工作。', '听取汇报'],
    ['会议审议通过了《生产安全事故隐患排查治理条例（草案）》。', '《生产安全事故隐患排查治理条例（草案）》']
  ]) {
    const result = parseArticle(article('2026-11-24', sentence, '会议情况'), mee, mee.url + path, '2026-11-27');
    assert.equal(result.quiz.solution, answer);
    assert.ok(result.quiz.explanation.includes(answer));
    assert.ok(!result.quiz.prompt.includes(answer));
  }
});

test('merge retains editorial enrichment, deduplicates same-day reprints and preserves older archives', () => {
  const annotated = { ...item, focus: '精读注解' };
  const older = { ...item, url: url + '?old', date: '2026-10-12' };
  const merged = mergeArchive([older, annotated], [item, { ...item, url: url + '?reprint' }]);
  assert.deepEqual(merged, [annotated, older]);
  assert.deepEqual(mergeArchive(merged, merged), merged);
});

test('source outages retain archive and partial availability still admits verified items', async () => {
  const log = () => {};
  const existing = [{ ...item, url: url + '?archived', date: '2026-10-12' }];
  const archive = structuredClone(existing);
  await assert.rejects(collect(existing, { request: async () => { throw Error('offline'); }, log }), /保留原快照/);
  assert.deepEqual(existing, archive);
  const request = async endpoint => {
    if (endpoint === mee.url) throw Error('offline');
    return endpoint === nbs.url ? list : html;
  };
  assert.deepEqual(await collect(existing, { request, today: '2026-11-27', log }), [item, ...archive]);
});

test('RSS supports individual reports, stable daily digests and completed natural months across year boundaries', () => {
  const older = { ...item, date: '2026-12-31', title: 'A & B', url: url + '?a=1&b=2' };
  const live = { ...item, date: '2027-01-01' };
  const feed = renderFeed([live, older], '2027-01-01');
  assert.ok(feed.includes('<guid>https://stepuuu.github.io/gongkao-lianxi/#affairs/month/2026-12</guid>'));
  assert.ok(feed.includes('#affairs/day/2026-12-31'));
  assert.ok(feed.includes('复习要点'));
  assert.ok(!feed.includes('#affairs/month/2027-01'));
  assert.ok(!renderFeed([older], '2026-12-31').includes('#affairs/month/2026-12'));
  assert.ok(feed.includes('A &amp; B') && feed.includes('?a=1&amp;b=2'));
  assert.equal(new Set([...feed.matchAll(/<guid>([^<]+)<\/guid>/g)].map(match => match[1])).size, 5);
});

test('published archive has individual exercises, real URLs and a concrete feed', async () => {
  assert.ok(affairs.length >= 5);
  for (const article of affairs) {
    assert.ok(article.url.startsWith('https://'));
    assert.ok(article.focus && article.fact && article.quiz.prompt && article.quiz.explanation);
    if (article.quiz.options) assert.ok(article.quiz.options[article.quiz.answer]);
  }
  const feed = await readFile(new URL('../docs/affairs.xml', import.meta.url), 'utf8');
  assert.ok(feed.includes('#affairs/day/' + affairs[0].date));
  assert.ok(feed.includes('#affairs/month/2026-10'));
});

test('Xinhua stories require the political article path, publication metadata and content body', () => {
  const source = sources.find(source => source.format === 'xinhua');
  const path = '/politics/20261202/18f2a012c55c4424b93e7cd9e2a6f4d4/c.html';
  const url = 'https://www.news.cn' + path;
  assert.deepEqual(extractLinks('<a href="' + path + '">新闻</a><a href="https://other.invalid' + path + '">外链</a>', source), [url]);
  const html = '<meta name="publishdate" content="2026-12-02"><title data="source">支持残疾人融入社区-新华网</title>' +
    '<span id="detailContent"><p>12月2日，发布会介绍了残疾人公共服务的多项进展。</p></span>';
  const item = parseArticle(html, source, url, '2026-12-02');
  assert.equal(item.date, '2026-12-02');
  assert.equal(item.title, '支持残疾人融入社区');
  assert.equal(item.topic, '民生保障');
  assert.equal(parseArticle(html, source, url, '2026-12-01'), null);
  assert.equal(parseArticle(html.replace('detailContent', 'navigation'), source, url, '2026-12-02'), null);
});
