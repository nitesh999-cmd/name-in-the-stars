// Packs everything into one file that works offline: node build.mjs  ->  dist/name-in-the-stars.html
import fs from 'node:fs';
import path from 'node:path';

const root = import.meta.dirname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const inline = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`;

const css = read('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, file) => `url(${inline(file, 'font/woff2')})`);
const script = (file) => `<script>\n${read(file).replaceAll('</script', '<\\/script')}</script>`;
const html = read('index.html')
  .replace(/<meta (property="og:image"|name="twitter:card")[^>]*>\n/g, '')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace(
    '<script src="occasions.js"></script>',
    () => `<script>window.EARTH = '${inline('earth.webp', 'image/webp')}';</script>\n${script('occasions.js')}`,
  )
  .replace('<script src="link.js"></script>', () => script('link.js'))
  .replace('<script src="game.js"></script>', () => script('game.js'));

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/name-in-the-stars.html'), html);
console.log(`dist/name-in-the-stars.html, ${Math.round(html.length / 1024)} KB`);
