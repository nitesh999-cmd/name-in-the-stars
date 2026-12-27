#!/usr/bin/env node
// Turns a list of people into links, one card each. Nothing leaves your computer.
//   node links.mjs people.json            prints a block to copy for each person
//   node links.mjs people.json --json     prints JSON
//   node links.mjs --list                 shows every occasion and place
import fs from 'node:fs';

const SITE = 'https://nitesh999-cmd.github.io/name-in-the-stars/';
const OCCASIONS = ['newyear', 'birthday', 'diwali', 'holi', 'eid', 'christmas', 'thanks', 'hello'];
const PLACES = {
  australia: 'Australia',
  newzealand: 'New Zealand',
  india: 'India',
  srilanka: 'Sri Lanka',
  pakistan: 'Pakistan',
  bangladesh: 'Bangladesh',
  nepal: 'Nepal',
  singapore: 'Singapore and Malaysia',
  indonesia: 'Indonesia',
  philippines: 'Philippines',
  china: 'China',
  japan: 'Japan',
  korea: 'Korea',
  gulf: 'The Gulf',
  turkey: 'Türkiye',
  europe: 'Europe',
  uk: 'UK and Ireland',
  nigeria: 'West Africa',
  kenya: 'East Africa',
  southafrica: 'South Africa',
  useast: 'US, east',
  uscentral: 'US, central',
  uswest: 'US, west',
  canada: 'Canada',
  mexico: 'Mexico',
  brazil: 'Brazil',
  argentina: 'Argentina',
};

const stop = (message) => { console.error(message); process.exit(1); };
const args = process.argv.slice(2);
if (args.includes('--list')) { console.log(`Occasions: ${OCCASIONS.join(', ')}\nPlaces, use the nearest:\n${Object.entries(PLACES).map(([id, label]) => `  ${id} (${label})`).join('\n')}`); process.exit(0); }
const at = args.indexOf('--site');
const site = at < 0 ? SITE : args.splice(at, 2)[1];
if (!site || !/^https?:\/\//.test(site)) stop('--site needs a web address, like https://example.com/stars/');
const file = args.find((a) => !a.startsWith('--'));
if (!file) stop('Which list? Try: node links.mjs people.json');

let list;
try { list = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { stop(`Could not read ${file}: ${e.message}`); }
if (!Array.isArray(list?.people) || !list.people.length) stop('The file needs a "people" list with at least one name.');

const HIDDEN = /[\u00ad\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/g;
const tidy = (s) => String(s ?? '').replace(HIDDEN, '').replace(/\s+/g, ' ').trim();
const problems = [];
const cards = list.people.map((entry, i) => {
  const p = typeof entry === 'string' ? { name: entry } : (entry ?? {});
  const card = { name: tidy(p.name), from: tidy(p.from ?? list.from), occasion: p.occasion ?? list.occasion ?? 'hello', place: p.place ?? list.place ?? 'australia', wish: tidy(p.wish ?? list.wish), greeting: tidy(p.greeting ?? list.greeting) };
  const who = card.name || `person ${i + 1}`;
  if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(card.name)) problems.push(`${who} needs a name with at least one letter.`);
  for (const [key, max] of [['name', 28], ['from', 28], ['wish', 120], ['greeting', 28]]) if ([...card[key]].length > max) problems.push(`${who}: "${key}" is ${[...card[key]].length} characters, the most is ${max}.`);
  if (!OCCASIONS.includes(card.occasion)) problems.push(`${who}: "${card.occasion}" is not an occasion. Use one of: ${OCCASIONS.join(', ')}.`);
  if (!Object.hasOwn(PLACES, card.place)) problems.push(`${who}: "${card.place}" is not on the list of places. Run with --list and use the nearest.`);
  const packed = [1, card.name, card.from, card.occasion, card.place, card.wish, card.greeting];
  while (!packed.at(-1)) packed.pop();
  return { ...card, link: `${site}#${Buffer.from(JSON.stringify(packed)).toString('base64url')}` };
});
const seen = new Map();
for (const { name, wish } of cards) { if (wish && !list.wish && seen.has(wish)) problems.push(`${name} and ${seen.get(wish)} have the same line.`); seen.set(wish, name); }
if (problems.length) stop(problems.join('\n'));

if (args.includes('--json')) console.log(JSON.stringify(cards, null, 2));
else for (const c of cards) console.log(`${c.name}\n${c.name}, 27 stars fell out of your name tonight. ${c.link}\n`);
