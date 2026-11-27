import { access, mkdir, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { essays } from '../data/catalog.js';
import { yjiaoEnvironment } from './yjiao-profile.mjs';
import { generateLesson, readDeckConfig } from '../server/deck.js';
import { createLessonPptx } from '../lib/deck-pptx.js';

const tasks = essays.filter((task) => task.type === '文章写作');
const dir = fileURLToPath(new URL('../docs/examples/', import.meta.url));
const args = process.argv.slice(2);
if (args.some((a) => a !== '--refresh' && !tasks.some((t) => t.id === a)))
  throw Error('请输入有效的大作文题号，或用 --refresh 更新已有课件。');
const ids = args.filter((a) => a !== '--refresh');
const config = readDeckConfig(await yjiaoEnvironment());
await mkdir(dir, { recursive: true });
for (const task of tasks.filter((t) => !ids.length || ids.includes(t.id))) {
  const dest = join(dir, task.id + '.pptx');
  if (
    !args.includes('--refresh') &&
    (await access(dest).then(
      () => true,
      () => false,
    ))
  )
    continue;
  const lesson = await generateLesson(config, task, '', 120000);
  const bytes = await createLessonPptx(task, lesson, { mode: 'ai', hasDraft: false });
  const temp = dest + '.' + process.pid + '.tmp';
  await writeFile(temp, bytes);
  await rename(temp, dest);
  console.log('已生成 ' + task.title);
}
