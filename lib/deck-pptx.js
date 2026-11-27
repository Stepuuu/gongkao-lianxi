// Browser builds bundle the same writer used by the local CLI. The native-module
// development server supplies PptxGenJS's browser distribution as a local script.
let browserWriter;
async function writer() {
  if (globalThis.PptxGenJS) return globalThis.PptxGenJS;
  const library = globalThis.document?.querySelector('meta[name="pptx-library"]')?.content;
  if (library) {
    if (!browserWriter)
      browserWriter = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = library;
        script.onload = () =>
          globalThis.PptxGenJS
            ? resolve(globalThis.PptxGenJS)
            : reject(new Error('PPTX 导出程序未就绪'));
        script.onerror = () => reject(new Error('PPTX 导出程序加载失败'));
        document.head.append(script);
      }).catch((error) => {
        browserWriter = null;
        throw error;
      });
    return browserWriter;
  }
  return (await import('pptxgenjs')).default;
}

function closestSentence(material, target) {
  const terms = new Set(
    Array.from(target)
      .slice(1)
      .map((_, i) => target.slice(i, i + 2)),
  );
  const sentences = material.match(/[^。！？\n]+[。！？]?/gu) || [material];
  const score = (sentence) => [...terms].filter((term) => sentence.includes(term)).length;
  return sentences.reduce((a, b) => (score(b) > score(a) ? b : a)).trim();
}

export function offlineLesson(task) {
  const paragraph = task.reference
    .split(/\n+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const example =
    paragraph.find((s) => s.length >= 65) ||
    paragraph.reduce((a, b) => (a.length >= b.length ? a : b), '');
  return {
    evidence: task.rubric.map((r) => ({
      material: r.material,
      quote: closestSentence(task.materials[r.material - 1], r.anchor),
      reading: r.anchor,
    })),
    outline: task.rubric.map((r) => ({ label: r.label, text: r.anchor })),
    example: { title: '题库参考写法', paragraph: example },
    revisions: task.rubric.map((r) => ({ advice: r.rewrite })),
  };
}

const ink = '193629',
  green = '305F47',
  paper = 'F9F8F1',
  muted = '52675A';
const font = 'Microsoft YaHei';
const bodySize = 21;
const fullWidth = 11.72;
const lineHeight = 0.43;

// Explicit lines make long Chinese passages wrap consistently in different viewers.
function linesFor(text, capacity = 37) {
  const lines = [];
  for (const para of String(text).trim().split(/\r?\n/u)) {
    let line = '',
      used = 0;
    for (const char of para) {
      const width = /[\u0020-\u007e]/u.test(char) ? 0.56 : 1;
      if (used + width > capacity && line) {
        lines.push(line);
        line = '';
        used = 0;
      }
      line += char;
      used += width;
    }
    if (line) lines.push(line);
  }
  return lines;
}
function textBox(slide, text, x, y, w, h, extra = {}) {
  slide.addText(text, {
    x,
    y,
    w,
    h,
    fontFace: font,
    fontSize: bodySize,
    margin: 0,
    color: ink,
    lang: 'zh-CN',
    breakLine: false,
    verticalAnchor: 'top',
    valign: 'top',
    align: 'left',
    lineSpacingMultiple: 1,
    paraSpaceAfterPt: 0,
    paraSpaceBeforePt: 0,
    ...extra,
  });
}
function rule(slide, y, color = 'BAC8B9') {
  slide.addShape('line', { x: 0.8, y, w: fullWidth, h: 0, line: { color, width: 1 } });
}
function addPages(pptx, title, rows) {
  let slide,
    y,
    number = 0;
  function page() {
    slide = pptx.addSlide();
    slide.background = { color: paper };
    number++;
    textBox(slide, title + (number > 1 ? '（续）' : ''), 0.8, 0.49, fullWidth, 0.74, {
      fontSize: 32,
      bold: true,
    });
    rule(slide, 1.43);
    y = 1.74;
  }
  for (const row of rows) {
    const lines = linesFor(row.body);
    for (let i = 0; i < lines.length; i += 9) {
      const chunk = lines.slice(i, i + 9);
      const h = 0.43 + chunk.length * lineHeight + 0.26;
      if (!slide || y + h > 7.12) page();
      textBox(slide, row.label + (i ? '（续）' : ''), 0.82, y, fullWidth, 0.38, {
        fontSize: 17,
        bold: true,
        color: green,
      });
      textBox(slide, chunk.join('\n'), 0.82, y + 0.47, fullWidth, chunk.length * lineHeight + 0.18, {
        fontSize: bodySize,
        lineSpacingMultiple: 1.06,
      });
      y += h + 0.13;
    }
  }
}

export async function createLessonPptx(task, lesson, { mode = 'ai', hasDraft = false } = {}) {
  const Pptx = await writer();
  const pptx = new Pptx();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = '砚习';
  pptx.subject = '申论写作课件';
  pptx.title = task.title;
  pptx.lang = 'zh-CN';
  pptx.theme = { headFontFace: font, bodyFontFace: font, lang: 'zh-CN' };
  const cover = pptx.addSlide();
  cover.background = { color: '163D30' };
  textBox(
    cover,
    task.type + '  /  ' + (mode === 'offline' ? '题库基础讲义' : 'AI 写作讲义'),
    0.85,
    0.84,
    fullWidth,
    0.52,
    { fontSize: 19, color: 'CBDBCB' },
  );
  textBox(cover, task.title, 0.83, 1.93, 11.72, 1.45, { fontSize: 42, bold: true, color: 'FFFFFF' });
  rule(cover, 3.78, '809E87');
  textBox(cover, task.prompt, 0.86, 4.13, 11.54, 2.65, {
    fontSize: 23,
    color: 'EFF4E9',
    fit: 'shrink',
  });
  lesson.evidence.forEach((e) =>
    addPages(pptx, '材料 ' + e.material + ' 的写作依据', [
      { label: '材料原文', body: e.quote },
      { label: '怎样用于作答', body: e.reading },
    ]),
  );
  addPages(
    pptx,
    '作答提纲',
    lesson.outline.map((e, i) => ({ label: i + 1 + '　' + e.label, body: e.text })),
  );
  addPages(pptx, '段落示例', [{ label: lesson.example.title, body: lesson.example.paragraph }]);
  if (mode === 'offline')
    addPages(
      pptx,
      '修改时逐项检查',
      lesson.revisions.map((r, i) => ({ label: task.rubric[i]?.label || '检查表达', body: r.advice })),
    );
  else
    lesson.revisions.forEach((r) =>
      addPages(pptx, '句子修改', [
        { label: hasDraft ? '你的原句' : '示范段原句', body: r.quote },
        { label: '修改理由', body: r.advice },
        { label: '改写示例', body: r.rewrite },
      ]),
    );
  return new Uint8Array(await pptx.write({ outputType: 'arraybuffer', compression: true }));
}
