// Makes a 13 second Christmas film for each person: a star crosses the sea, draws a tree of light, and their name appears.
//   npm install && node film.mjs people.sample.json          films go in out/
//   node film.mjs people.sample.json 1 --still               eight pictures of the first film, much faster
// Needs ffmpeg on your computer. Every picture and every note is made here in code.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const args = process.argv.slice(2),
  still = args.includes('--still'),
  [listFile, only] = args.filter((a) => a !== '--still');
if (!listFile) {
  console.error('Which list? Try: node film.mjs people.sample.json');
  process.exit(1);
}
if (!still && spawnSync('ffmpeg', ['-version']).error) {
  console.error('ffmpeg is missing. Get it from https://ffmpeg.org, or add --still for pictures only.');
  process.exit(1);
}
const OUT = path.resolve('out');
fs.mkdirSync(OUT, { recursive: true });
const FONTS = path.join(import.meta.dirname, '../fonts');
for (const [file, name] of [
  ['rozha-one-latin-400-normal', 'Rozha One'],
  ['rozha-one-devanagari-400-normal', 'Rozha Devanagari'],
  ['noto-serif-telugu-telugu-400-normal', 'Telugu'],
  ['hind-latin-500-normal', 'Hind'],
  ['hind-devanagari-500-normal', 'Hind Devanagari'],
]) {
  if (GlobalFonts.registerFromPath(path.join(FONTS, file + '.woff2'), name)) continue;
  console.error(`Could not load the font ${file}. Run npm install in this folder to get a newer @napi-rs/canvas.`);
  process.exit(1);
}
const BIG = '"Rozha One", "Rozha Devanagari", "Telugu"',
  SMALL = '"Hind", "Hind Devanagari", "Telugu"';
const people = JSON.parse(fs.readFileSync(listFile, 'utf8')).map((p, i) => ({
  greet: 'Merry Christmas',
  wish: ['Wishing you a Christmas full of light', 'and the people you love.'],
  from: '',
  ...p,
  slug:
    String(i + 1).padStart(2, '0') +
    '-' +
    (p.name || 'everyone')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, ''),
}));
const jobs = only ? [people[only - 1]].filter(Boolean) : people;
if (!jobs.length) {
  console.error('Nobody to make a film for.');
  process.exit(1);
}

const W = 720,
  H = 1280,
  FPS = 30,
  DUR = 13,
  TAU = Math.PI * 2,
  HZ = 905; // HZ is where the sea meets the sky
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => {
    const t = cl((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
let seed = 25122026;
const R = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  rnd = (a, b) => a + (b - a) * R();

/* Dusk sky, once */
const sky = createCanvas(W, H),
  sx = sky.getContext('2d');
{
  const g = sx.createLinearGradient(0, 0, 0, HZ);
  [
    [0, '#081233'],
    [0.34, '#152a5c'],
    [0.6, '#3d3a78'],
    [0.78, '#8d4a7c'],
    [0.91, '#d9745f'],
    [1, '#ffb36c'],
  ].forEach(([p, c]) => g.addColorStop(p, c));
  sx.fillStyle = g;
  sx.fillRect(0, 0, W, HZ + 2);
  const gl = sx.createRadialGradient(W / 2, HZ + 10, 10, W / 2, HZ + 10, 430);
  gl.addColorStop(0, 'rgba(255,226,160,.75)');
  gl.addColorStop(0.4, 'rgba(255,170,110,.28)');
  gl.addColorStop(1, 'rgba(255,150,110,0)');
  sx.fillStyle = gl;
  sx.fillRect(0, 300, W, HZ - 300);
  for (let i = 0; i < 26; i++) {
    const y = HZ - 24 - Math.pow(R(), 1.4) * 250,
      x = rnd(-80, W + 80),
      w = rnd(140, 460),
      h = rnd(3, 13);
    const c = sx.createRadialGradient(0, 0, 0, 0, 0, 1);
    c.addColorStop(0, `rgba(${i % 3 ? '255,172,132' : '92,58,120'},${rnd(0.1, 0.26)})`);
    c.addColorStop(1, 'rgba(255,170,130,0)');
    sx.save();
    sx.translate(x, y);
    sx.scale(w / 2, h);
    sx.fillStyle = c;
    sx.beginPath();
    sx.arc(0, 0, 1, 0, TAU);
    sx.fill();
    sx.restore();
  }
}
const starsBg = Array.from({ length: 210 }, () => ({ x: R() * W, y: Math.pow(R(), 1.5) * 620, s: rnd(0.5, 1.7), p: R() * TAU, b: rnd(0.25, 0.95) }));
[
  [566, 196, 2.6],
  [612, 262, 2.3],
  [560, 330, 2.7],
  [520, 258, 2.1],
  [588, 300, 1.4],
].forEach(([x, y, s]) => starsBg.push({ x, y, s, p: R() * TAU, b: 1, cross: 1 })); // Southern Cross
/* Glow sprites */
const spr = {};
const COL = {
  gold: [255, 196, 104],
  pearl: [255, 240, 214],
  red: [255, 92, 88],
  green: [98, 230, 150],
  blue: [122, 180, 255],
  rose: [255, 138, 150],
};
for (const k in COL) {
  const c = createCanvas(64, 64),
    x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32),
    s = COL[k].join(',');
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.12, `rgba(${s},.95)`);
  g.addColorStop(0.34, `rgba(${s},.26)`);
  g.addColorStop(1, `rgba(${s},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  spr[k] = c;
}

/* The tree: a garland of light winding down a cone, with baubles */
const TOP = 470,
  BASE = 838,
  CX = W / 2,
  RAD = 158,
  TURNS = 6.5,
  tree = [];
const spiral = (u) => {
  const r = RAD * Math.pow(u, 0.92) + 3,
    a = u * TURNS * TAU;
  return { x: CX + Math.cos(a) * r, y: mix(TOP + 14, BASE, u) + Math.sin(a) * r * 0.13, z: Math.sin(a) };
};
const T0 = 3.0,
  T1 = 6.4,
  when = (u) => mix(T0, T1, Math.pow(u, 0.74));
for (let i = 0; i < 430; i++) {
  const u = Math.pow(i / 430, 0.58),
    p = spiral(u);
  tree.push({
    x: p.x + rnd(-2, 2),
    y: p.y + rnd(-3, 3),
    z: p.z,
    t: when(u),
    s: rnd(5, 9.5),
    c: R() < 0.86 ? 'gold' : 'pearl',
    p: R() * TAU,
    b: p.z > 0 ? 0.85 : 0.26,
  });
}
for (let i = 0; i < 1500; i++) {
  const u = Math.sqrt(rnd(0.004, 1)),
    r = RAD * u * Math.sqrt(R()),
    a = R() * TAU;
  tree.push({
    x: CX + Math.cos(a) * r,
    y: mix(TOP + 14, BASE, u) + Math.sin(a) * r * 0.13 + rnd(-6, 6),
    t: when(u) + rnd(0.05, 0.7),
    s: rnd(3, 7),
    c: R() < 0.8 ? 'green' : 'gold',
    p: R() * TAU,
    b: rnd(0.25, 0.7),
  });
}
for (let i = 0; i < 34; i++) {
  const u = Math.sqrt((i + 0.9) / 34.5),
    p = spiral(cl(u + rnd(-0.01, 0.01)));
  if (p.z < -0.25) p.x = 2 * CX - p.x;
  tree.push({
    x: p.x * 0.94 + CX * 0.06,
    y: p.y + 7,
    t: when(u) + 0.25,
    s: rnd(25, 34),
    c: ['red', 'blue', 'gold', 'rose', 'red'][i % 5],
    p: R() * TAU,
    b: 1,
    ball: 1,
  });
}
for (let i = 0; i < 46; i++)
  tree.push({ x: CX + rnd(-8, 8), y: mix(BASE, HZ - 12, i / 46), t: T1 + rnd(0, 0.3), s: rnd(6, 11), c: 'gold', p: 0, b: 0.5 });

const TUNE = [
  [-5, 1],
  [0, 1],
  [0, 0.5],
  [2, 0.5],
  [0, 0.5],
  [-1, 0.5],
  [-3, 1],
  [-3, 1],
  [-3, 1],
  [2, 1],
  [2, 0.5],
  [4, 0.5],
  [2, 0.5],
  [0, 0.5],
  [-1, 1],
  [-5, 1],
  [-5, 1],
  [4, 1],
  [4, 0.5],
  [5, 0.5],
  [4, 0.5],
  [2, 0.5],
  [0, 1],
  [-3, 1],
  [-5, 0.5],
  [-5, 0.5],
  [-3, 1],
  [2, 1],
  [-1, 1],
  [0, 3],
]; // We Wish You a Merry Christmas, traditional
const CH = [
    [-12, -8, -5],
    [-15, -12, -7],
    [-10, -6, -3],
    [-17, -13, -10],
    [-8, -4, -1],
    [-15, -12, -8],
    [-10, -7, -3],
    [-12, -8, -5],
  ],
  BT = 0.385,
  START = 0.5;
function sound(file) {
  const SR = 44100,
    N = SR * DUR,
    L = new Float32Array(N),
    Rr = new Float32Array(N);
  const bell = (semi, t, v, long, pan) => {
    const f = 349.23 * 2 ** (semi / 12) * 2,
      n0 = (t * SR) | 0;
    for (const [m, a, d] of [
      [1, 1, 1.5],
      [2.756, 0.34, 0.55],
      [5.404, 0.14, 0.22],
      [0.5, 0.3, 1.8],
    ]) {
      const w = (TAU * f * m) / SR,
        dd = d * long * SR;
      for (let i = 0; i < dd * 4 && n0 + i < N; i++) {
        const s = Math.sin(w * i) * v * a * Math.exp(-i / dd) * Math.min(1, i / 60);
        L[n0 + i] += s * (1 - pan * 0.5);
        Rr[n0 + i] += s * (1 + pan * 0.5);
      }
    }
  };
  let b = 0;
  TUNE.forEach(([n, d], i) => {
    bell(n, START + b * BT, i > 28 ? 0.2 : 0.15, i > 28 ? 1.7 : 0.8, Math.sin(i * 1.7) * 0.5);
    if (i > 27) bell(n + 12, START + b * BT + 0.02, 0.05, 1, 0.4);
    b += d;
  });
  CH.forEach((c, k) => {
    const t = START + BT * (1 + k * 3);
    bell(c[0] - 12, t, 0.16, 1.2, 0);
    [1, 2].forEach((q) =>
      (k === 6 && q === 2 ? [-13, -10] : c.slice(1)).forEach((n, i) => bell(n - 12, t + q * BT + i * 0.012, 0.07, 0.7, i ? 0.5 : -0.5)),
    );
  });
  const e = START + BT * 25;
  [-12, -5, 0, 4, 7, 12].forEach((n, i) => bell(n, e + 0.1 * i, 0.07, 1.6, (i - 2.5) / 4));
  for (let q = 0; q < 24; q++) {
    const n0 = ((START + BT * (1 + q)) * SR) | 0;
    let y = 0;
    for (let i = 0; i < 3600; i++) {
      const w = R() * 2 - 1,
        hp = w - y;
      y = w;
      const s = hp * 0.01 * (q % 3 ? 0.6 : 1) * Math.exp(-i / 700);
      L[n0 + i] += s;
      Rr[n0 + i] += s * 0.8;
    }
  } // sleigh bells
  const d = [
    [1557, 0.5],
    [1617, 0.5],
    [1491, 0.48],
    [1422, 0.48],
    [2205, 0.42],
    [3307, 0.34],
  ];
  for (const ch of [L, Rr]) {
    const wet = new Float32Array(N);
    d.forEach(([k, g], j) => {
      const kk = (k + (ch === Rr ? 23 : 0)) * 2,
        bf = new Float32Array(N);
      let lp = 0;
      for (let i = 0; i < N; i++) {
        const p = i >= kk ? bf[i - kk] : 0;
        lp = lp * 0.35 + p * 0.65;
        bf[i] = ch[i] + lp * (g + 0.3);
        wet[i] += p * 0.16;
      }
    });
    for (let i = 0; i < N; i++) ch[i] += wet[i];
  }
  let pk = 0;
  for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i]));
  const o = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    o.writeInt16LE(((L[i] / pk) * 29000) | 0, i * 4);
    o.writeInt16LE(((Rr[i] / pk) * 29000) | 0, i * 4 + 2);
  }
  fs.writeFileSync(file, o);
}
const pcm = path.join(OUT, '.music.pcm');
if (!still) sound(pcm);

const lay = (x, name, zmax, wmax) => {
  const w = name.split(' '),
    o = [[name]];
  for (let i = 1; i < w.length; i++) o.push([w.slice(0, i).join(' '), w.slice(i).join(' ')]);
  let b;
  for (const l of o) {
    if (l.length > 1 && (/(&|and)$/.test(l[0]) || l.includes('&'))) continue;
    x.font = `100px ${BIG}`;
    const z = Math.min(zmax, (100 * wmax) / Math.max(...l.map((s) => x.measureText(s).width))),
      v = z * (l.length > 1 ? 0.8 : 1);
    if (!b || v > b.v) b = { l, z, v };
  }
  return b;
};
function words(j) {
  // painted once, faded in
  const mk = () => {
    const c = createCanvas(W, H),
      x = c.getContext('2d');
    x.textAlign = 'center';
    x.shadowColor = 'rgba(6,10,40,.75)';
    x.shadowBlur = 26;
    return [c, x];
  };
  const [a, x] = mk(),
    [b, y] = mk();
  let base = 168;
  x.fillStyle = '#ffe9c9';
  x.font = `500 41px ${SMALL}`;
  x.fillText(j.greet, W / 2, j.name ? 128 : 0);
  if (j.name) {
    const f = lay(x, j.name, 124, 630);
    x.font = `${f.z}px ${BIG}`;
    const g = x.createLinearGradient(80, 0, 640, 0);
    [
      [0, '#ffd79a'],
      [0.4, '#fff6e6'],
      [0.75, '#ffb29a'],
      [1, '#ffd08a'],
    ].forEach(([p, c]) => g.addColorStop(p, c));
    x.fillStyle = g;
    base = 128 + 26 + f.z * 0.82;
    f.l.forEach((s, i) => x.fillText(s, W / 2, base + i * f.z * 0.98));
    base += (f.l.length - 1) * f.z * 0.98;
  } else {
    x.clearRect(0, 0, W, H);
    const g = x.createLinearGradient(80, 0, 640, 0);
    [
      [0, '#ffd79a'],
      [0.4, '#fff6e6'],
      [0.75, '#ffb29a'],
      [1, '#ffd08a'],
    ].forEach(([p, c]) => g.addColorStop(p, c));
    x.fillStyle = g;
    x.font = `128px ${BIG}`;
    x.fillText('Merry', W / 2, 190);
    x.fillText('Christmas', W / 2, 312);
  }
  y.fillStyle = '#fff3e0';
  y.font = `500 35px ${SMALL}`;
  j.wish.forEach((s, i) => y.fillText(s, W / 2, 1046 + i * 50));
  y.fillStyle = '#ffd48c';
  y.fillText(j.from, W / 2, 1046 + j.wish.length * 50 + 22);
  const [o, z] = mk();
  z.fillStyle = '#c9d5ff';
  z.font = `500 34px ${SMALL}`;
  z.fillText(j.name ? 'A little light for' : 'A little light', W / 2, 372);
  z.fillStyle = '#fff1dc';
  const n = lay(z, j.name || 'for everyone', 88, 600);
  z.font = `${n.z}px ${BIG}`;
  n.l.forEach((s, i) => z.fillText(s, W / 2, 372 + 20 + n.z * (0.86 + i * 0.98)));
  return [a, b, o];
}
const up = createCanvas(W, H),
  u = up.getContext('2d'),
  cv = createCanvas(W, H),
  c = cv.getContext('2d');
for (const j of jobs) {
  seed = 7;
  const [w1, w2, w0] = words(j),
    P = [],
    flakes = Array.from({ length: 64 }, () => ({ x: R() * W, y: R() * HZ, s: rnd(4, 10), v: rnd(14, 34), p: R() * TAU }));
  const ff = still
    ? null
    : spawn(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'rawvideo',
          '-pix_fmt',
          'rgba',
          '-s',
          `${W}x${H}`,
          '-framerate',
          FPS,
          '-i',
          '-',
          '-f',
          's16le',
          '-ar',
          '44100',
          '-ac',
          '2',
          '-i',
          pcm,
          '-map',
          '0:v',
          '-map',
          '1:a',
          '-c:v',
          'libx264',
          '-profile:v',
          'high',
          '-preset',
          'medium',
          '-crf',
          '24',
          '-maxrate',
          '2600k',
          '-bufsize',
          '5200k',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-af',
          `loudnorm=I=-16:TP=-1.5,afade=t=out:st=${DUR - 1.3}:d=1.3`,
          '-ar',
          '44100',
          '-movflags',
          '+faststart',
          '-map_metadata',
          '-1',
          path.join(OUT, j.slug + '.mp4'),
        ],
        { stdio: ['pipe', 'inherit', 'inherit'] },
      );
  const dot = (x, y, s, k, a) => {
    if (a <= 0.01) return;
    u.globalAlpha = Math.min(1, a);
    u.drawImage(spr[k], x - s, y - s, s * 2, s * 2);
  };
  const flare = (x, y, s, a) => {
    dot(x, y, s * 1.5, 'gold', a * 0.75);
    dot(x, y, s * 0.62, 'pearl', a);
    u.globalAlpha = a * 0.85;
    for (const [w, h] of [
      [s * 2.5, s * 0.075],
      [s * 0.075, s * 2.5],
    ]) {
      const g = u.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,246,222,1)');
      g.addColorStop(1, 'rgba(255,214,140,0)');
      u.save();
      u.translate(x, y);
      u.scale(w, h);
      u.fillStyle = g;
      u.beginPath();
      u.arc(0, 0, 1, 0, TAU);
      u.fill();
      u.restore();
    }
  };
  for (let f = 0; f < FPS * DUR; f++) {
    const t = f / FPS,
      dt = 1 / FPS;
    u.globalAlpha = 1;
    u.globalCompositeOperation = 'source-over';
    u.drawImage(sky, 0, 0);
    u.globalCompositeOperation = 'lighter';
    const dim = 1 - 0.35 * ss(6, 8, t);
    for (const s of starsBg) {
      u.globalAlpha = s.b * (0.62 + 0.38 * Math.sin(t * 2.1 + s.p)) * dim * (1 - ss(480, 640, s.y));
      if (s.cross) {
        u.drawImage(spr.pearl, s.x - s.s * 5, s.y - s.s * 5, s.s * 10, s.s * 10);
      }
      u.fillStyle = '#fff';
      u.beginPath();
      u.arc(s.x, s.y, s.s, 0, TAU);
      u.fill();
    }
    /* the travelling star */
    let hx,
      hy,
      on = 1;
    if (t < T0) {
      const e = ss(0.35, T0, t);
      hx = mix(98, CX, e) + Math.sin(e * Math.PI) * 190;
      hy = mix(150, TOP, Math.pow(e, 1.5)) - Math.sin(e * Math.PI) * 40;
    } else {
      const q = Math.pow(cl((t - T0) / (T1 - T0)), 1 / 0.74);
      const p = spiral(q);
      hx = p.x;
      hy = p.y;
      on = 1 - ss(T1 - 0.15, T1 + 0.35, t);
    }
    if (t > 0.35 && on > 0.1)
      for (let i = 0; i < 7; i++)
        P.push({
          x: hx + rnd(-4, 4),
          y: hy + rnd(-4, 4),
          vx: rnd(-22, 22),
          vy: rnd(-12, 40),
          l: 0,
          m: rnd(0.5, 1.5),
          s: rnd(5, 13),
          k: R() < 0.6 ? 'gold' : R() < 0.5 ? 'pearl' : 'rose',
        });
    {
      const g = ss(T0, T1 + 0.2, t);
      if (g) {
        u.globalCompositeOperation = 'source-over';
        u.globalAlpha = 0.62 * g;
        const yb = mix(TOP + 14, BASE + 8, Math.pow(cl((t - T0) / (T1 - T0)), 1 / 0.74)),
          k = (yb - TOP) / (BASE + 8 - TOP),
          gr = u.createLinearGradient(0, TOP, 0, yb);
        gr.addColorStop(0, '#0b3a3a');
        gr.addColorStop(1, '#0a2b2c');
        u.fillStyle = gr;
        u.filter = 'blur(7px)';
        u.beginPath();
        u.moveTo(CX, TOP);
        u.lineTo(CX + RAD * k, yb);
        u.quadraticCurveTo(CX, yb + 34 * k, CX - RAD * k, yb);
        u.fill();
        u.filter = 'none';
        u.globalAlpha = 1;
        u.globalCompositeOperation = 'lighter';
      }
    }
    for (const q of tree) {
      const g = cl((t - q.t) / 0.35);
      if (!g) continue;
      const pop = 1 + 1.3 * Math.exp(-(t - q.t) * 5),
        tw = 0.74 + 0.26 * Math.sin(t * (q.ball ? 2.2 : 3.4) + q.p);
      dot(q.x, q.y, q.s * pop, q.c, g * q.b * tw * (q.ball ? 0.95 : 0.9));
    }
    if (t >= T0) {
      const g = ss(T0, T0 + 0.3, t),
        pul = 1 + 0.07 * Math.sin(t * 2.6) + 1.2 * Math.exp(-(t - T0) * 4) + 0.9 * Math.exp(-Math.abs(t - T1) * 5) * (t > T1 ? 1 : 0);
      flare(CX, TOP - 6, 48 * pul, g);
    }
    if (on > 0) flare(hx, hy, t < T0 ? 34 + 4 * Math.sin(t * 9) : 19, on * ss(0, 0.35, t + 0.3));
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      q.l += dt;
      if (q.l > q.m) {
        P.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      dot(q.x, q.y, q.s, q.k, (1 - q.l / q.m) * 0.9);
    }
    if (f === Math.round(T1 * FPS))
      for (let i = 0; i < 230; i++) {
        const a = R() * TAU,
          s = rnd(60, 330);
        P.push({
          x: CX,
          y: TOP,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s * 0.8,
          l: 0,
          m: rnd(0.8, 2),
          s: rnd(5, 13),
          k: ['gold', 'pearl', 'rose', 'gold'][i % 4],
        });
      }
    const fl = ss(5.6, 8, t);
    if (fl)
      for (const q of flakes) {
        q.y += q.v * dt;
        if (q.y > HZ) q.y = 0;
        dot(q.x + Math.sin(t * 0.8 + q.p) * 18, q.y, q.s, 'pearl', fl * (0.3 + 0.22 * Math.sin(t * 3 + q.p)) * (1 - ss(HZ - 90, HZ, q.y)));
      }
    /* sea: the sky and the tree, mirrored and broken up by ripples */
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.drawImage(up, 0, 0);
    for (let y = HZ; y < H; y += 3) {
      const d = (y - HZ) / (H - HZ),
        src = HZ - 2 - (y - HZ) * 1.02 - 5 * Math.sin(y * 0.33 + t * 2.4) * (0.3 + d),
        o = (Math.sin(y * 0.115 - t * 1.7) + 0.6 * Math.sin(y * 0.29 + t * 2.9)) * (1.5 + 13 * d);
      c.drawImage(up, 0, Math.max(0, src), W, 3, o - 14, y, W + 28, 3.4);
    }
    const sg = c.createLinearGradient(0, HZ, 0, H);
    sg.addColorStop(0, 'rgba(24,28,74,.10)');
    sg.addColorStop(0.35, 'rgba(14,20,62,.52)');
    sg.addColorStop(1, 'rgba(6,10,38,.90)');
    c.fillStyle = sg;
    c.fillRect(0, HZ, W, H - HZ);
    c.fillStyle = 'rgba(38,24,66,.9)';
    c.beginPath();
    c.moveTo(0, HZ + 2);
    for (let x = 0; x <= W; x += 8)
      c.lineTo(x, HZ - 5 - 11 * Math.max(0, Math.sin(x * 0.0071 + 2.2)) - 9 * Math.max(0, Math.sin(x * 0.013 + 0.4)) * (x < 250 || x > 500 ? 1 : 0));
    c.lineTo(W, HZ + 2);
    c.fill();
    c.globalAlpha = 1 - ss(1.9, 2.7, t);
    if (c.globalAlpha) c.drawImage(w0, 0, 0);
    c.globalAlpha = ss(6.5, 7.7, t);
    if (c.globalAlpha) {
      c.drawImage(w1, 0, 0);
    }
    c.globalAlpha = ss(7.7, 8.9, t);
    if (c.globalAlpha) c.drawImage(w2, 0, 0);
    if (still) {
      if ([0, 45, 88, 130, 175, 205, 250, 380].includes(f))
        fs.writeFileSync(`${OUT}/${j.slug}-${String(f).padStart(3, 0)}.jpg`, cv.toBuffer('image/jpeg', 90));
    } else if (!ff.stdin.write(Buffer.from(c.getImageData(0, 0, W, H).data.buffer))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (ff) {
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
  console.log('made', j.slug);
}
if (!still) fs.rmSync(pcm, { force: true });
