// 改版本號後執行：node tools/stamp.mjs
// 在 index.html 和 debug.html 放一份 import map，讓每個 js 檔（和 style.css）的網址都帶上版本號。
// 這樣更新上線後，瀏覽器不會拿到新舊混在一起的程式（GitHub Pages 會快取 10 分鐘）。
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

const root = new URL('..', import.meta.url).pathname;
const version = readFileSync(join(root, 'js/version.js'), 'utf8').match(/'(v[\d.]+)'/)[1];
const files = [];
(function walk(dir) {
  for (const f of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (f.isDirectory()) walk(`${dir}/${f.name}`);
    else if (f.name.endsWith('.js')) files.push(`./${dir}/${f.name}`);
  }
})('js');
files.sort();
const map = { imports: Object.fromEntries(files.map(f => [f, `${f}?${version}`])) };
// v0.11.0：three.js 放在 js/vendor/three/，用 import 'three' 載入
map.imports.three = `./js/vendor/three/three.module.min.js?${version}`;
const block = `<script type="importmap" data-stamp>\n${JSON.stringify(map, null, 2)}\n</script>`;
for (const page of ['index.html', 'debug.html']) {
  const p = join(root, page);
  if (!existsSync(p)) continue;
  let s = readFileSync(p, 'utf8');
  s = s.replace(/<script type="importmap" data-stamp>[\s\S]*?<\/script>\n?/, '');
  s = s.replace('<script type="module" src="js/main.js"></script>', `${block}\n<script type="module" src="js/main.js?${version}"></script>`)
       .replace(/<script type="module" src="js\/main\.js\?v[\d.]+"><\/script>/, `<script type="module" src="js/main.js?${version}"></script>`);
  if (!s.includes('data-stamp')) s = s.replace(/<script type="module" src="js\/main\.js\?v[\d.]+"><\/script>/, m => `${block}\n${m}`);
  s = s.replace(/href="css\/style\.css(\?v[\d.]+)?"/, `href="css/style.css?${version}"`);
  s = s.replace(/(assets\/ui\/(?:title|body)\.woff2)(\?v[\d.]+)?/g, `$1?${version}`);
  writeFileSync(p, s);
  console.log(page, version, files.length, 'files');
}
// 字型檔也帶版本號：新字才不會因為快取而用成系統字型
const css = join(root, 'css/style.css');
writeFileSync(css, readFileSync(css, 'utf8').replace(/(\.\.\/assets\/ui\/(?:title|body)\.woff2)(\?v[\d.]+)?/g, `$1?${version}`));
