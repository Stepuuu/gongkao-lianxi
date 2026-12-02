import { essays, emap, state, main, esc, uri, heading, link } from './core.js';
import { offlineLesson, createLessonPptx } from '../lib/deck-pptx.js';

const temporaryDrafts = new Map();
const sampleRoot = 'https://stepuuu.github.io/gongkao-lianxi/examples/';
const mime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const publishedSamples = new Set(['sl-09', 'sl-10', 'x-argument-01', 'x-argument-02', 'x-argument-03', 'x-argument-04']);
function download(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
function service() {
  const meta = document.querySelector('meta[name="deck-service"]');
  if (!meta) return null;
  const url = new URL(meta.content, location.href);
  return url.origin === location.origin ? url : null;
}
export function deckPage(id) {
  const articles = essays.filter((task) => task.type === '文章写作');
  const task = emap.get(id) || articles[0] || essays[0];
  if (!task) {
    main.innerHTML = heading('申论写作课件', '当前题库暂无可用题目。');
    return;
  }
  const endpoint = service();
  const sample =
    publishedSamples.has(task.id)
      ? (location.protocol === 'file:' ? sampleRoot : './examples/') + uri(task.id) + '.pptx'
      : null;
  const existing =
    state.drafts[task.id] || state.essayAttempts.findLast((a) => a.essayId === task.id)?.text;
  main.innerHTML =
    heading(
      '申论写作课件',
      '用一份可编辑的 PowerPoint，逐页核对材料依据、作答提纲、示范段和修改建议。',
    ) +
    '<div class="stack"><section class="panel"><label class="field-label" for="deck-task">选择题目</label><select class="select" id="deck-task">' +
    [...new Set(essays.map((e) => e.type))]
      .map(
        (type) =>
          '<optgroup label="' +
          esc(type) +
          '">' +
          essays
            .filter((e) => e.type === type)
            .map(
              (e) =>
                '<option value="' +
                esc(e.id) +
                '"' +
                (e === task ? ' selected' : '') +
                '>' +
                esc(e.title) +
                '</option>',
            )
            .join('') +
          '</optgroup>',
      )
      .join('') +
    '</select><p class="prose previous">' +
    esc(task.prompt) +
    '</p><div class="actions">' +
    link('#essay/' + uri(task.id), '阅读材料与作答', 'textlink') +
    '</div></section>' +
    (sample
      ? '<section class="panel"><h2>本题 AI 示范课件</h2><p class="sub">根据本题材料预先生成，含提纲、示范段和逐句改写。</p><div class="actions"><a class="btn" download="' +
        esc(task.title) +
        '-AI示范.pptx" href="' +
        esc(sample) +
        '">下载 AI 示范 PPTX</a></div></section>'
      : '') +
    '<section class="panel"><h2>基础讲义</h2><p class="sub">从题库的材料、训练要点和参考答案整理，可在当前浏览器离线生成。</p><div class="actions"><button class="outline" type="button" id="deck-offline">导出基础讲义 PPTX</button></div><p class="sub" id="deck-offline-status" role="status"></p></section>' +
    '<section class="panel"><h2>生成我的 AI 课件</h2>' +
    (endpoint
      ? '<label class="field-label previous" for="deck-answer">附上自己的作文（可选）</label><textarea class="answer" id="deck-answer" rows="6" maxlength="6000" placeholder="留空可生成本题示范讲义；填入作文可获得针对原句的改写。"></textarea><div class="inline between"><small id="deck-count"></small>' +
        (existing
          ? '<button type="button" class="textlink" id="deck-load">载入本机作答</button>'
          : '') +
        '</div><p class="note">确认生成后，本机服务会把本题材料、参考答案和上方作文发送给配置的模型服务商，用于编写课件。</p><div class="actions"><button class="btn" type="button" id="deck-ai">发送并生成 AI 课件</button></div><p class="sub" id="deck-ai-status" role="status"></p><div id="deck-generated"></div>'
      : '<p class="sub">个性化生成需要在配置了模型的本机服务中打开本页。公开版可直接下载已有的 AI 示范课件，所有题目均可导出基础讲义。</p>') +
    '</section></div>';
  main.querySelector('#deck-task').onchange = (e) => {
    location.hash = '#decks/' + uri(e.target.value);
  };
  const offline = main.querySelector('#deck-offline'),
    offlineStatus = main.querySelector('#deck-offline-status');
  offline.onclick = async () => {
    offline.disabled = true;
    offlineStatus.textContent = '正在整理基础讲义…';
    try {
      const bytes = await createLessonPptx(task, offlineLesson(task), { mode: 'offline' });
      if (!offline.isConnected) return;
      download(bytes, task.title + '-基础讲义.pptx');
      offlineStatus.textContent = '已生成基础讲义，可在 PowerPoint 中编辑。';
    } catch {
      offlineStatus.textContent = '讲义导出失败，请重试。';
    } finally {
      offline.disabled = false;
    }
  };
  if (!endpoint) return;
  const answer = main.querySelector('#deck-answer'),
    count = main.querySelector('#deck-count'),
    load = main.querySelector('#deck-load');
  const generate = main.querySelector('#deck-ai'),
    status = main.querySelector('#deck-ai-status'),
    output = main.querySelector('#deck-generated');
  answer.value = temporaryDrafts.get(task.id) || '';
  function track() {
    count.textContent = answer.value.length + ' / 6000 字符';
    temporaryDrafts.set(task.id, answer.value);
    generate.disabled = answer.value.length > 6000;
  }
  answer.oninput = track;
  track();
  if (load)
    load.onclick = () => {
      answer.value = existing;
      track();
      answer.focus();
    };
  generate.onclick = async () => {
    const text = answer.value.trim();
    if (
      generate.disabled ||
      !confirm(
        '将本题材料、参考答案' +
          (text ? '和已填写的作文' : '') +
          '发送给配置的模型服务商，生成这份 PowerPoint？',
      )
    )
      return;
    generate.disabled = true;
    answer.disabled = true;
    if (load) load.disabled = true;
    output.replaceChildren();
    status.textContent = '模型正在编写并核对材料引文…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, text }),
        redirect: 'error',
      });
      if (!response.ok) throw new Error('generation failed');
      const { lesson } = await response.json();
      if (!generate.isConnected) return;
      const bytes = await createLessonPptx(task, lesson, { mode: 'ai', hasDraft: Boolean(text) });
      if (!generate.isConnected) return;
      status.textContent = '课件已生成。';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'outline';
      button.textContent = '下载本次 AI 课件 PPTX';
      button.onclick = () => download(bytes, task.title + '-AI讲义.pptx');
      output.append(button);
    } catch {
      if (generate.isConnected) status.textContent = '本次生成未完成，可重试或导出基础讲义。';
    } finally {
      generate.disabled = false;
      answer.disabled = false;
      if (load) load.disabled = false;
    }
  };
}
