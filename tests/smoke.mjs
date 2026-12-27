// Plays whole cards in a real browser. Needs Playwright: npx playwright install chromium, then npm test
// CHROMIUM=/path/to/chrome uses a browser you already have. SHOTS=folder saves pictures.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import '../link.js';

const root = path.resolve(import.meta.dirname, '..');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
};
const server = http.createServer((req, res) => {
  const file = path.join(root, new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' }).end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}/`;

// A link gives back exactly the card that went in, and bad links give nothing.
const { pack, unpack } = globalThis.CardLink;
for (const card of [
  { name: 'Asha', from: 'Ravi', occ: 'newyear', place: 'australia', wish: '' },
  { name: 'आशा', from: 'रवि', occ: 'diwali', place: 'india', wish: 'दिवाली की शुभकामनाएँ' },
  { name: 'Zoë & Noor 🎆', from: '', occ: 'hello', place: 'uk', wish: '<b>"hi"</b>' },
  { name: 'Mei', from: 'Tom', occ: 'hello', place: 'china', wish: '', greet: 'Happy Lunar New Year' },
])
  assert.deepEqual(unpack('#' + pack(card)), { greet: '', ...card });
for (const bad of [
  '',
  '#',
  '#nope',
  '#e30',
  '#WzJd',
  '#%%%',
  '#' + btoa('[1,""]'),
  '#' + btoa('[1,"  "]'),
  '#' + btoa('[1,"&"]'),
  pack({ name: '\u200b\u3164\u2800' }),
])
  assert.equal(unpack(bad), null);
assert.equal(unpack(pack({ name: 'x'.repeat(500) })).name.length, 28);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function open(hash = '', width = 360, height = 740) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  page.on('request', (r) => !r.url().startsWith(site) && !/^(data|blob):/.test(r.url()) && page.problems.push('asked for ' + r.url()));
  await page.addInitScript(() => {
    window.HOLD = 1;
  }); // the test moves time itself
  await page.goto(site + hash);
  await page.waitForFunction(() => document.documentElement.classList.contains('fonts') && document.documentElement.classList.contains('ready'));
  return page;
}
const run = (page, seconds) =>
  page.evaluate((n) => {
    for (let i = 0; i < n * 30; i++) window.__card.step(1 / 30);
  }, seconds);
const shot = async (page, name) => {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__card.step(0.001);
    window.__card.draw();
  });
  await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') });
};
const play = (page, until) =>
  page.evaluate((n) => {
    for (let i = 0; i < 4000 && window.__card.s.got < n; i++) {
      const star = window.__card.s.stars.find((s) => s[2] > 0.3);
      if (star) dispatchEvent(new PointerEvent('pointermove', { clientX: star[0], clientY: star[1], pointerType: 'mouse' }));
      window.__card.step(0.025);
    }
    return window.__card.s.got;
  }, until);

async function whole(tag, card, width = 360, height = 740) {
  const page = await open('#' + pack(card), width, height);
  assert.equal((await page.textContent('#who')).replace(/\s/g, ''), card.name.replace(/\s/g, ''));
  assert.equal(await page.isVisible('#own'), false, 'someone who receives a card just sees their card');
  await run(page, 2);
  await shot(page, tag + '-1');
  await page.click('#start');
  assert.equal(await play(page, 14), 14);
  await run(page, 1.2);
  await shot(page, tag + '-2');
  assert.equal(await play(page, 27), 27);
  await run(page, 2);
  await shot(page, tag + '-3');
  await page.waitForFunction(() => ['finale', 'play2'].includes(window.__card.s.mode), null, { timeout: 20000 });
  await run(page, 4);
  await page.waitForSelector('.free #more', { timeout: 12000 });
  await run(page, 2);
  if (card.wish) assert.equal(await page.textContent('#wish span'), card.wish);
  await shot(page, tag + '-4');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  assert.deepEqual(page.problems, []);
  await page.close();
  console.log('ok   plays through:', tag);
}

async function writing() {
  const page = await open();
  await page.evaluate(() => {
    navigator.share = async (d) => {
      (window.shared ||= []).push(d);
    };
  });
  await page.click('#own');
  await shot(page, 'form');
  await page.click('#put');
  assert.match(await page.textContent('#toast'), /name first/);
  await page.fill('#f-name', '<img src=x onerror=alert(1)>');
  await page.fill('#f-from', 'Mei');
  await page.click('label:has(input[value=holi])');
  await page.selectOption('#f-place', 'uk');
  await page.click('#put');
  await page.click('#send');
  const [one] = await page.evaluate(() => window.shared);
  assert.deepEqual(unpack(new URL(one.url).hash), {
    name: '<img src=x onerror=alert(1)>',
    from: 'Mei',
    occ: 'holi',
    place: 'uk',
    wish: '',
    greet: '',
  });
  assert.equal(await page.locator('#who img').count(), 0, 'names are only ever text');
  await page.click('#own');
  await page.click('#swap');
  await page.fill('#f-names', 'Asha\n\nNoor & Sam\n  Asha \nతార');
  await page.click('#put');
  assert.deepEqual(await page.locator('#many b').allTextContents(), ['Asha', 'Noor & Sam', 'తార']);
  await page.locator('#many button:has-text("Send")').nth(1).click();
  assert.equal(unpack(new URL((await page.evaluate(() => window.shared))[1].url).hash).name, 'Noor & Sam');
  await shot(page, 'many');
  assert.deepEqual(page.problems, []);
  await page.close();
  console.log('ok   writes and shares cards');
}

// Links that were cut short or tampered with, the Back button, a phone on its side, and no WebGL.
async function awkward() {
  const raw = (list) => '#' + Buffer.from(JSON.stringify(list)).toString('base64url');
  for (const [occ, place] of [
    ['constructor', '__proto__'],
    ['toString', 'atlantis'],
  ]) {
    const page = await open(raw([1, 'Anand Kumar', 'Lena', occ, place]));
    assert.equal(await page.locator('#who span').count(), 2, 'a two word name gets two lines');
    await page.click('#start');
    assert.equal(await play(page, 27), 27);
    assert.deepEqual(page.problems, []);
    await page.close();
  }
  const page = await open('#cut');
  assert.match(await page.textContent('#toast'), /cut short/);
  await page.click('#own');
  await page.goBack();
  assert.equal(await page.isVisible('#make'), false, 'Back closes the form');
  await page.click('#own');
  await page.fill('#f-name', 'Tom');
  await page.fill('#f-greet', 'Happy Lunar New Year');
  await page.click('#put');
  await page.reload();
  await page.waitForFunction(() => window.__card?.s.name === 'Tom');
  assert.equal(await page.isVisible('#send'), true, 'after a reload it is still their own card');
  assert.equal(await page.textContent('#hny'), 'Happy Lunar New Year');
  await page.goBack();
  await page.waitForFunction(() => window.__card.s.name === 'Asha');
  assert.deepEqual(page.problems, []);
  await page.close();

  const side = await open(
    '#' + pack({ name: 'Venkata Lakshmi', from: 'Noor', occ: 'diwali', place: 'india', wish: 'w'.repeat(40) + ' ' + 'warm words '.repeat(7) }),
    640,
    360,
  );
  await side.click('#start');
  await play(side, 27);
  await side.waitForSelector('.free #more', { timeout: 15000 });
  await run(side, 3);
  await shot(side, 'side');
  const box = await side.locator('#more').boundingBox();
  assert.ok(box.y + box.height <= 360, `the last button fits on a phone on its side, ends at ${box.y + box.height}`);
  assert.deepEqual(side.problems, []);
  await side.close();

  const old = await browser.newPage();
  await old.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await old.goto(site + '#' + pack({ name: 'Tom', from: 'Lena', occ: 'eid', place: 'uk' }));
  assert.match(await old.innerText('.plain-l'), /From Lena, for\s+Tom\s+Eid Mubarak/);
  await old.close();
  console.log('ok   awkward links, Back, sideways and no WebGL');
}

const only = process.argv[2];
const jobs = {
  english: () => whole('english', { name: 'Asha', from: 'Ravi', occ: 'newyear', place: 'australia', wish: '' }),
  hindi: () => whole('hindi', { name: 'आशा', from: 'रवि', occ: 'diwali', place: 'india', wish: 'दीपावली की शुभकामनाएँ' }),
  long: () => whole('long', { name: 'Venkata Lakshmi & Sam', from: '', occ: 'birthday', place: 'uscentral', wish: '' }, 360, 640),
  desktop: () => whole('desktop', { name: 'తార', from: 'Noor', occ: 'eid', place: 'uk', wish: '' }, 1200, 760),
  writing,
  awkward,
};
try {
  for (const name in jobs) if (!only || only === name) await jobs[name]();
  console.log('ok   links');
} finally {
  await browser.close();
  server.close();
}
