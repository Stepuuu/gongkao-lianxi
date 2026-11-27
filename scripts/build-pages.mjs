import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile, cp, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
async function scriptsIn(directory) {
  const entries = await readdir(resolve(root, directory), { withFileTypes: true });
  const paths = [];
  for (const entry of entries) {
    const path = directory + '/' + entry.name;
    if (entry.isDirectory()) paths.push(...(await scriptsIn(path)));
    else if (entry.name.endsWith('.js')) paths.push(path);
  }
  return paths;
}

export async function pagesDigest() {
  const inputs = ['index.html', 'styles.css', 'app.js', 'scripts/build-pages.mjs', 'package-lock.json'];
  for (const directory of ['data', 'lib', 'ui']) inputs.push(...(await scriptsIn(directory)));
  const hash = createHash('sha256');
  for (const path of inputs.sort()) {
    hash
      .update(path)
      .update('\0')
      .update(await readFile(resolve(root, path)))
      .update('\0');
  }
  return hash.digest('hex');
}

async function buildPages() {
  const { build } = await import('esbuild');
  const [template, css, bundle, digest] = await Promise.all([
    readFile(resolve(root, 'index.html'), 'utf8'),
    readFile(resolve(root, 'styles.css'), 'utf8'),
    build({
      absWorkingDir: root,
      entryPoints: ['app.js'],
      bundle: true,
      minify: true,
      write: false,
      charset: 'utf8',
      platform: 'browser',
      target: 'es2022',
      format: 'iife',
      legalComments: 'none',
    }),
    pagesDigest(),
  ]);
  const cssTag = /<link\b[^>]*href="\.\/styles\.css"[^>]*>/;
  const jsTag = /<script type="module" src="\.\/app\.js"><\/script>/;
  if (!cssTag.test(template) || !jsTag.test(template))
    throw Error('找不到网页入口，请检查 index.html。');
  const js = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = template
    .replace(cssTag, () => '<style>' + css + '</style>')
    .replace(
      jsTag,
      () =>
        '<meta name="offline-edition" content="self-contained">\n    <meta name="source-digest" content="' +
        digest +
        '">',
    )
    .replace('</body>', () => '<script>' + js + '</script>\n</body>');
  await mkdir(resolve(root, 'docs'), { recursive: true });
  await writeFile(resolve(root, 'docs/index.html'), html);
  const pdf = resolve(root, 'node_modules/pdfjs-dist'),
    dest = resolve(root, 'docs/pdf');
  await mkdir(dest, { recursive: true });
  for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
    await copyFile(resolve(pdf, 'build', name), resolve(dest, name));
  await cp(resolve(pdf, 'cmaps'), resolve(dest, 'cmaps'), { recursive: true });
  await copyFile(resolve(pdf, 'LICENSE'), resolve(dest, 'LICENSE'));
  const fontsLicense=resolve(dest,'cmaps/LICENSE');
  await writeFile(fontsLicense,(await readFile(fontsLicense,'utf8')).replace(/[ \t]+$/gm,''));
  console.log('生成 docs/index.html，' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  await buildPages();
