import { checkScrollbarCss } from './check-scrollbar-css.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Include bootstrap even though it is dynamically imported on every application start.
const root = process.argv[2] ?? 'dist';
const read = (file) => readFileSync(join(root, file));
const html = read('index.html').toString();
const initial = new Set([...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.js)"/g)].map((m) => m[1]));
const css = new Set([...html.matchAll(/href="\/?(assets\/[^"]+\.css)"/g)].map((m) => m[1]));
const boot = readdirSync(join(root, 'assets')).find((f) => /^bootstrap-.*\.js$/.test(f));
if (!boot || !initial.size || !css.size) throw new Error('Missing entry, bootstrap or stylesheet. Check the build layout.');
initial.add('assets/' + boot);
const scanner = new globalThis.Bun.Transpiler({ loader: 'js' });
let lazyPicker = false;
for (const file of initial) {
  for (const dep of scanner.scanImports(read(file).toString())) {
    if (dep.kind === 'dynamic-import' && dep.path.startsWith('./vue3-persian-datetime-picker')) lazyPicker = true;
    if (dep.kind === 'import-statement' && dep.path.startsWith('./') && dep.path.endsWith('.js'))
      initial.add('assets/' + dep.path.slice(2));
  }
}
if (!lazyPicker || [...initial].some((file) => file.includes('vue3-persian-datetime-picker'))) {
  throw new Error('Expected the Persian date picker in a separate on-demand chunk.');
}
for (const [name, files, limit] of [
  ['Startup JS', initial, 320000],
  ['Initial CSS', css, 82000]
]) {
  const bytes = [...files].reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
  console.log(name, bytes, 'gzip bytes, budget', limit, [...files].join(', '));
  if (name === 'Startup JS' && bytes >= limit * 0.95) console.warn('JS budget warning: >=95%, remaining bytes', limit - bytes);
  if (bytes > limit) process.exitCode = 1;
}

const initialCss = [...css].map((file) => read(file).toString()).join('\n');
checkScrollbarCss(initialCss);

{
  if (/\.(ui-chat-|pdf-viewer-|app-stepper-)/.test(initialCss)) throw new Error('Optional UI Kit styles in initial CSS');
  for (const selector of ['.app-form__', '--ui-color-surface']) {
    if (!initialCss.includes(selector)) throw new Error('Missing core CSS: ' + selector);
  }
}

// Keep startup improvements honest by including the static graph of each
// representative lazy route as well. This excludes later async data and charts.
const assets = readdirSync(join(root, 'assets'));
function routeFile(name) {
  const match = assets.find((file) => file.startsWith(name + '-') && file.endsWith('.js'));
  if (!match) throw new Error('Missing route chunk: ' + name);
  return 'assets/' + match;
}
const tableStyle = '.data-table-container .v-table';
if (initialCss.includes(tableStyle)) throw new Error('Table CSS in startup');
if (
  !assets.some(
    (file) =>
      file.endsWith('.css') &&
      read('assets/' + file)
        .toString()
        .includes(tableStyle)
  )
) {
  throw new Error('Missing on-demand table CSS');
}
for (const name of ['Dashboard', 'BasicInformation']) {
  const files = new Set([...initial, routeFile('FullLayout'), routeFile(name)]);
  let bytes = 0;
  for (const file of files) {
    const source = read(file);
    bytes += gzipSync(source).length;
    for (const dep of scanner.scanImports(source.toString())) {
      if (dep.kind === 'import-statement' && dep.path.startsWith('./') && dep.path.endsWith('.js'))
        files.add('assets/' + dep.path.slice(2));
    }
  }
  const tableLoaded = [...files].some((file) => read(file).toString().includes('formOwnsSubmit'));
  if (tableLoaded !== (name === 'BasicInformation')) throw new Error('Unexpected AtlasTable dependency for ' + name);
  const limit = 380000;
  console.log(name, 'including startup and layout', bytes, 'gzip bytes, budget', limit);
  if (bytes > limit) process.exitCode = 1;
}
{
  const forbidden = /\/(?:xlsx|charts|writeWorkbook|UiChat|PdfViewer|AppStepper|ui-kit\.es)-/;
  for (const file of initial) {
    if (forbidden.test(file)) throw new Error('Optional JS in startup: ' + file);
  }
  if (initialCss.includes('.hljs')) throw new Error('Chat theme in startup CSS');
}
