import { readFile, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { affairs } from '../data/affairs.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://stepuuu.github.io/gongkao-lianxi/';
export const sources = [
  { name: '生态环境部', url: 'https://www.mee.gov.cn/ywdt/szyw/' },
  { name: '国家统计局', url: 'https://www.stats.gov.cn/sj/zxfb/' },
  { name: '国家发展改革委', url: 'https://www.ndrc.gov.cn/xwdt/xwfb/' },
  { name: '国家发展改革委 · 政策通知', url: 'https://www.ndrc.gov.cn/xwdt/tzgg/', topic: '经济政策' },
  { name: '新华网', url: 'https://www.news.cn/', indexUrl: 'https://www.xinhuanet.com/politics/szlb/index.html', format: 'xinhua' },
];

function clean(text) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ensp: ' ', emsp: ' ' };
  return text.replace(/<[^>]*>/g, '').replace(/&(\w+);/g, (full, key) => entities[key] ?? full)
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (full, code) => {
      const number = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : ' ';
    }).replace(/\s+/g, ' ').trim();
}

export function extractLinks(html, source) {
  const links = new Set();
  for (const match of html.matchAll(/<a\b[^>]*?\shref=["']([^"']+)["']/gi)) {
    let url;
    try { url = new URL(match[1], source.url); } catch { continue; }
    const pathPattern = source.format === 'xinhua'
      ? /^\/politics\/\d{8}\/[0-9a-f]{32}\/c\.html$/
      : /\/\d{6}\/t\d{8}_\d+\.s?html?$/;
    if (!url.href.startsWith(source.url) || !pathPattern.test(url.pathname)) continue;
    url.search = '';
    url.hash = '';
    links.add(url.href);
  }
  return [...links];
}

function meta(html, name) {
  for (const [tag] of html.matchAll(/<meta\b[^>]+>/gi)) {
    if (tag.match(/\bname=["']([^"']+)["']/i)?.[1]?.toLowerCase() !== name.toLowerCase()) continue;
    return clean(tag.match(/\bcontent=(["'])([\s\S]*?)\1/i)?.[2] || '');
  }
  return '';
}

const perspectives = [
  [/改革|营商|民营|投资|经济|能源|价格|消费|产业|就业/, '经济发展', '将政策对象、措施和预期作用连起来，分清宏观目标与具体实施工具。'],
  [/生态|环境|绿色|低碳|气候|保护/, '生态文明', '提取生态保护对象和治理措施，分析保护与发展的关系。'],
  [/文化|新闻|记协|非遗|互联网|教育|科技|创新/, '文化科技', '结合报道辨认创新主体、文化传承方式和公共服务措施。'],
  [/卫生|健康|医疗|养老|残疾|社会保障/, '民生保障', '梳理政策面向的人群、服务方式和实际需求，积累申论民生素材。'],
  [/基层|群众工作|安全治理|交通事故/, '基层治理', '梳理参与者、群众诉求和具体做法，用一句话说明治理措施回应了什么问题。'],
  [/法规|法治|条例|立法/, '制度建设', '标出文件名称、发布主体和程序阶段。涉及草案、公布或施行时，分别核对报道用词。'],
  [/外长|外交|国际|会晤|贺电|峰会|亚太经合|会见/, '对外交流', '写清参与方、活动名称和议题，区分会议举办地、参与方和倡议提出方。'],
  [/党内|党建|干部|从严治党|政法|审查调查/, '党的建设', '从材料提取工作要求，再配对落实主体和具体措施。'],
];

function studyQuestion(fact, title, stats) {
  const rules = stats ? [
    [/\d+(?=种(?:产品)?(?:价格)?(?:上涨|上升|下降))/, '从涨跌分布读出产品数量。'],
    [/[+-]?\d+(?:\.\d+)?(?=%|％|个百分点)/, '给这个变化幅度标出比较基准和统计时期。'],
    [/\d+(?:\.\d+)?(?=亿元|万人|万吨|亿吨|万千瓦时|万家)/, '标注数量单位以及统计对象的覆盖范围。']
  ] : [
    [/《[^》]{2,70}》/, '把文件全称与报道中的程序动作配对。'],
    [/审议通过|听取汇报|签署|出席|致贺电|主持召开|举行会晤|会见|举行会谈/, '分清参与主体所采取的具体行动。'],
    [/亚太经合组织|全国人大常委会|国务院常务会议|联合国|全国政协|国务院|党中央/, '区分会议、组织和具体行动主体。'],
    [/\d{1,2}月\d{1,2}日/, '区分事件发生日与报道发布日期。']
  ];
  for (const [pattern, angle] of rules) {
    const match = pattern.exec(fact);
    if (!match) continue;
    const answer = match[0];
    const masked = fact.slice(0, match.index) + '____' + fact.slice(match.index + answer.length);
    return { focus: angle + '用“' + answer + '”还原材料，再到原文核对前后限定词。',
      quiz: { prompt: '根据报道补全空缺：' + masked, solution: answer, explanation: '应填“' + answer + '”。' + fact } };
  }
  return { focus: '结合《' + title + '》，用一句话概括材料交代的具体事项，保留原文的主体和限定条件。',
    quiz: { prompt: '《' + title + '》具体报告了什么？请用自己的话写出一项事实。', explanation: fact } };
}

export function parseArticle(html, source, url, today) {
  const title = meta(html, 'ArticleTitle') || (source.format === 'xinhua'
    ? clean(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/[-_—]新华网$/, '').trim() : '');
  const date = (meta(html, 'PubDate') || (source.format === 'xinhua' ? meta(html, 'publishdate') : '')).slice(0, 10).replaceAll('/', '-');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || !title || title.length > 240) return null;
  const instant = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(instant.getTime()) || !instant.toISOString().startsWith(date)) return null;
  const marker = source.format === 'xinhua'
    ? html.search(/<span\b[^>]*id=["']detailContent["']/i)
    : html.search(/<div\b[^>]*class=["']?(?:TRS_Editor\b|trs_editor_view\b)/i);
  if (marker < 0) return null;
  const body = html.slice(marker, marker + 32_000).split(/<table\b|相关阅读推荐|相关推荐/i)[0]
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(?:p|div)>|<br\s*\/?>/gi, '\n');
  const sentences = body.split('\n').flatMap(line => clean(line).match(/[^。！？]+[。！？]/gu) || [])
    .map(line => line.replace(/^新华社[^。]{1,35}?日电(?:[（(]记者[^）)]*[）)])?\s*/, '').trim())
    .filter(line => line.length >= 14 && line.length <= 150 && !/^(图为|【图|图\d|新华社记者)|\b(?:var|function)\b/.test(line));
  if (!sentences.length) return null;
  const stats = source.name === '国家统计局';
  const perspective = perspectives.find(([pattern]) => pattern.test(title));
  const topic = stats ? '经济运行' : (perspective?.[1] || source.topic || '公共治理');

  const attribution = meta(html, 'ContentSource');
  const factual = stats ? /\d+(?:\.\d+)?(?:%|％|亿元|万吨|种产品|万人)/ : /《[^》]+》|\d+月\d+日|签署|审议|宣布|召开|举行|出席|致贺电|会见/;
  const fact = (sentences.find(line => factual.test(line)) || sentences[0]).replace(/\[\d+\]/g, '');
  return { date, title, url, source: attribution && attribution !== source.name ? source.name + '刊载 · ' + attribution : source.name,
    topic, fact, ...studyQuestion(fact, title, stats) };
}

export function mergeArchive(existing, incoming) {
  const seenUrls = new Set(), seenTitles = new Set();
  return [...existing, ...incoming].filter(item => {
    const key = item.date + ' ' + item.title.replace(/\s+/g, '');
    if (seenUrls.has(item.url) || seenTitles.has(key)) return false;
    seenUrls.add(item.url);
    seenTitles.add(key);
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
}

async function fetchText(url) {
  const result = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: 'error',
    headers: { 'User-Agent': 'YanxiStudy/1.0 (public education archive)' } });
  if (!result.ok) throw Error('HTTP ' + result.status);
  return result.text();
}

export async function collect(existing, { request = fetchText, today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date()), log = console.warn, onSource = () => {} } = {}) {
  const generic = item => item.quiz.prompt.startsWith('合上材料，');
  const known = new Set(existing.filter(item => !generic(item)).map(item => item.url));
  const results = await Promise.allSettled(sources.map(async source => {
    const links = extractLinks(await request(source.indexUrl || source.url), source);
    if (!links.length) throw Error('栏目中没有可识别的文章');
    let valid = links.some(url => known.has(url));
    const fresh = [];
    for (const url of links.slice(0, 24).filter(url => !known.has(url))) {
      try {
        const item = parseArticle(await request(url), source, url, today);
        if (!item) throw Error('无法核对正文或发布日期');
        fresh.push(item);
        valid = true;
      } catch (error) { log(url + ' ' + error.message); }
    }
    if (!valid) throw Error('没有可核对的发布日期和正文');
    return fresh;
  }));
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    onSource({ name: sources[i].name, url: sources[i].url, ok: result.status === 'fulfilled',
      added: result.status === 'fulfilled' ? result.value.length : 0 });
    if (result.status === 'rejected') log(sources[i].name + ' ' + result.reason.message);
  }
  if (results.every(result => result.status === 'rejected')) throw Error('所有新闻来源均未取到有效数据，保留原快照。');
  const updates = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
  const refreshed = new Set(updates.map(item => item.url));
  return mergeArchive(existing.filter(item => !generic(item) || !refreshed.has(item.url)), updates);
}

function xml(text) {
  return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
}

function digest(items, period, monthly) {
  const topics = [...new Set(items.map(item => item.topic))];
  const examples = topics.map(topic => {
    const item = items.find(article => article.topic === topic && article.quiz.options) || items.find(article => article.topic === topic);
    return topic + ' · ' + item.title + '。复习要点：' + item.focus;
  });
  const nextMonthStart = monthly ? new Date(period + '-01T00:00:00Z') : null;
  if (monthly) nextMonthStart.setUTCMonth(nextMonthStart.getUTCMonth() + 1);
  const name = monthly ? '月度汇总' : '每日精读';
  return { date: monthly ? nextMonthStart.toISOString().slice(0, 10) : period,
    title: period + ' ' + name, url: site + '#affairs/' + (monthly ? 'month/' : 'day/') + period,
    topic: name, description: items.length + ' 篇报道，专题包括' + topics.join('、') + '。' + examples.join('　') };
}

export function renderFeed(items, today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date())) {
  const days = new Map(), months = new Map();
  for (const item of items) {
    const month = item.date.slice(0, 7);
    if (!days.has(item.date)) days.set(item.date, []);
    if (!months.has(month)) months.set(month, []);
    days.get(item.date).push(item);
    months.get(month).push(item);
  }
  const daily = [...days].slice(0, 31).map(([date, articles]) => digest(articles, date, false));
  // Issue the completed month once on the first day of the next month (Beijing time).
  const monthly = [...months].filter(([month]) => month < today.slice(0, 7))
    .map(([month, articles]) => digest(articles, month, true));
  const feed = [...monthly, ...daily, ...items.slice(0, 50)].sort((a, b) => b.date.localeCompare(a.date));
  const entries = feed.map(item => {
    const link = xml(item.url);
    const pub = new Date(item.date + 'T00:00:00+08:00').toUTCString();
    return '    <item><title>' + xml(item.title) + '</title><link>' + link + '</link><guid>' + link +
      '</guid><pubDate>' + pub + '</pubDate><category>' + xml(item.topic) + '</category><description>' +
      xml(item.description ?? (item.source + '（' + item.date + '）　' + item.fact + '　备考角度：' + item.focus)) + '</description></item>';
  });
  return ['<?xml version="1.0" encoding="UTF-8"?>','<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    '  <title>砚习 · 时政学习</title><link>' + site + '#affairs</link>',
    '  <atom:link href="' + site + 'affairs.xml" rel="self" type="application/rss+xml"/>',
    '  <description>官方报道与时政考点练习</description><language>zh-CN</language>',
    ...entries, '</channel></rss>', ''].join('\n');
}

async function replaceIfChanged(path, contents) {
  if (await readFile(path, 'utf8').catch(error => { if (error.code !== 'ENOENT') throw error; }) === contents) return;
  const temporary = path + '.' + process.pid + '.tmp';
  await writeFile(temporary, contents);
  await rename(temporary, path);
}

async function run() {
  const offline = process.argv.includes('--rss-only');
  const checkedSources = [];
  const items = offline ? affairs : await collect(affairs, { onSource: source => checkedSources.push(source) });
  if (!offline) {
    const status = { checkedAt: new Date().toISOString(), sources: checkedSources };
    await replaceIfChanged(resolve(root, 'data/affairs.js'),
      '// Archive of dated official reports and study notes.\nexport const affairs = ' + JSON.stringify(items, null, 2) +
      ';\nexport const affairsStatus = ' + JSON.stringify(status, null, 2) + ';\n');
  }
  await replaceIfChanged(resolve(root, 'docs/affairs.xml'), renderFeed(items));
  console.log('时政归档共 ' + items.length + ' 篇，最新发布日期 ' + items[0]?.date);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await run();
