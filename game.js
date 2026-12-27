/* Name in the stars: catch 27 fallen stars and they put a name back in the sky. No libraries. */
(() => {
  'use strict';
  const { OCCASIONS, PLACES, CardLink } = window;
  const DEMO = { name: 'Asha', from: 'Ravi', occ: 'newyear', place: 'australia', wish: '', greet: '' };
  const CARD = { ...DEMO };
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement,
    body = document.body;
  const cv = $('#sky');
  const TAU = Math.PI * 2,
    rad = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

  /* ---------- The card in this link ---------- */
  const has = (list, key) => Object.prototype.hasOwnProperty.call(list, key);
  function setCard(card) {
    Object.assign(CARD, DEMO, card);
    if (!has(OCCASIONS, CARD.occ)) CARD.occ = 'hello';
    if (!has(PLACES, CARD.place)) CARD.place = 'australia';
  }
  function toast(text, stay) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.toggle('top', !!stay); // one that stays keeps clear of the buttons
    t.classList.add('on');
    clearTimeout(toast.t);
    if (!stay) toast.t = setTimeout(() => t.classList.remove('on'), 6000);
  }
  $('#toast').onclick = () => {
    if (String(getSelection())) return; // they are copying the link out of it
    $('#toast').classList.remove('on');
  };
  function fromLink() {
    const card = CardLink.unpack(location.hash);
    if (!card && location.hash.length > 1) toast("That link looks cut short, so here's a sample card. Ask for the whole link again.", true);
    return card;
  }
  function words() {
    const o = OCCASIONS[CARD.occ],
      from = CARD.from ? `From ${CARD.from}, for` : 'For',
      greet = CARD.greet || o.greet,
      wish = CARD.wish || o.wish,
      love = CARD.from ? `With love, ${CARD.from}` : '';
    $('.from').textContent = from;
    $('#hny').textContent = greet;
    $('#wish span').textContent = wish;
    $('#wish b').textContent = love;
    const [a, b, c] = $('.plain-l').children;
    a.textContent = from;
    b.textContent = CARD.name;
    c.textContent = `${greet}. ${wish}`;
  }
  function plain() {
    body.className = 'plain';
    const read = () => {
      setCard(fromLink());
      words();
    };
    read();
    addEventListener('hashchange', read);
  }

  /* ---------- WebGL ---------- */
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return plain();

  const VS_FULL = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS_SKY = `
precision highp float;
uniform vec2 uRes; uniform float uT,uP,uD,uDrift; uniform mat3 uM; uniform vec3 uC; uniform sampler2D uTex; uniform float uScale;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .5*ns(p)+.3*ns(p*2.1+7.)+.2*ns(p*4.3+3.);}
float stars(vec2 p,float g,float dens){vec2 q=p*g,i=floor(q),f=fract(q)-.5;float r=h1(i);if(r>dens)return 0.;vec2 o=vec2(h1(i+3.1),h1(i+7.7))-.5;float d=length(f-o*.7);float tw=.65+.35*sin(uT*(.6+r*9.)+r*80.);return smoothstep(.13,.0,d)*tw*(.35+.65*h1(i+9.));}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uScale;
  vec2 c=uC.xy;float R=uC.z;
  vec2 d=p-c;float r=length(d);
  float dawn=uD;
  vec2 sdir=normalize(vec2(.30,1.));
  float sr=R*mix(.90,1.055,dawn);
  vec2 sp=c+sdir*sr;
  float ds=length(p-sp);
  vec3 col=vec3(0.);
  vec3 warm=mix(vec3(1.,.30,.16),vec3(1.,.72,.40),dawn);
  if(r>=R){
    float h=(r-R)/R;
    vec2 q=p+vec2(uDrift*.05,0.);
    float up=clamp(p.y*.5+.5,0.,1.);
    col=mix(vec3(.030,.030,.085),vec3(.012,.012,.040),up);
    float band=exp(-pow((q.x*.75+q.y*.55-.18)*3.0,2.));
    float n=fb(q*3.2+4.);
    col+=band*pow(n,2.2)*vec3(.24,.17,.36)*1.1;
    col+=band*pow(fb(q*6.+1.),3.)*vec3(.35,.22,.20)*.6;
    float s=stars(q,26.,.30)+stars(q+5.,52.,.34)*.6+stars(q+9.,90.,.30*band+.1)*.4;
    col+=s*vec3(.9,.93,1.)*(1.-dawn*.55);
    float th=atan(d.x,d.y);
    float cur=ns(vec2(th*9.+uT*.05,uT*.03));
    float ray=ns(vec2(th*46.+cur*3.,uT*.12));
    float am=smoothstep(.15,.75,uP)*(1.-dawn*.85);
    float shape=exp(-h*mix(26.,9.,cur))*smoothstep(0.,.018,h);
    col+=am*shape*smoothstep(.36,.85,cur)*(.35+.9*ray)*mix(vec3(.10,.95,.62),vec3(.55,.25,.95),clamp(h*8.,0.,1.))*.75;
    col+=vec3(.16,.42,1.)*exp(-h*46.)*.95+vec3(.10,.25,.75)*exp(-h*13.)*.30;
    float g=exp(-ds*3.4)*.95+exp(-ds*1.3)*.30;
    col+=warm*g*smoothstep(.0,.30,dawn+uP*.18)*(.25+dawn*1.0)*exp(-h*mix(7.,1.6,dawn));
    float limb=exp(-h*60.)*exp(-pow(ds*2.1,2.));
    col+=vec3(1.,.55,.26)*limb*(uP*.8+dawn*1.4);
    float disc=smoothstep(.052,.040,ds)*smoothstep(.55,.8,dawn);
    col+=vec3(1.,.93,.80)*disc*1.5+vec3(1.,.80,.52)*exp(-ds*17.)*smoothstep(.4,.9,dawn)*1.1;
    vec2 f=p-sp;col+=vec3(1.,.70,.42)*exp(-abs(f.y)*120.)*exp(-abs(f.x)*3.6)*smoothstep(.5,.9,dawn)*.45;
  }else{
    vec2 k=d/R;float z=sqrt(max(0.,1.-dot(k,k)));
    vec3 n=vec3(k,z);vec3 w=uM*n;
    float lat=asin(clamp(w.y,-1.,1.))/.0174533,lon=atan(w.x,w.z)/.0174533;
    vec2 uv=vec2(lon/360.+.5,clamp(.25-lat/360.,.001,.499));
    vec2 t=vec2(texture2D(uTex,uv).g,texture2D(uTex,uv+vec2(0.,.5)).g); // city light, land
    vec3 sun3=normalize(vec3(sdir*1.,mix(-1.9,-.62,dawn)));
    float lit=smoothstep(-.02,.50,dot(n,sun3));
    vec3 night=vec3(.012,.022,.058)+t.g*vec3(.050,.085,.150);
    vec3 day=mix(vec3(.05,.17,.40),vec3(.42,.33,.24),smoothstep(.10,.55,t.g));
    col=mix(night,day*vec3(1.1,.80,.62),lit*.85);
    float tw=.80+.30*ns(vec2(lon,lat)*.9+uT*.6);
    float li=t.r*(1.-lit*.65);
    col+=li*vec3(1.,.60,.25)*1.9*tw+pow(li,3.)*vec3(1.,.88,.64)*1.6;
    float fr=pow(1.-z,3.2);
    col+=fr*vec3(.13,.38,.95)*.85;
    float rim=exp(-ds*2.6);
    col+=fr*warm*rim*(uP*.9+dawn*2.2);
    float spec=pow(max(0.,1.-length(p-(c+sdir*R*.93))*1.5),3.)*(1.-smoothstep(.05,.3,t.g));
    col+=spec*vec3(1.,.55,.28)*dawn*.55;
    col*=smoothstep(-.02,.30,z)*.35+.65;
  }
  col*=1.-.20*dot(p*vec2(1.,.45),p*vec2(1.,.45));
  col=col/(1.+max(max(col.r,col.g),col.b)*.28);
  col+=(h1(gl_FragCoord.xy+fract(uT))-.5)/200.;
  gl_FragColor=vec4(pow(max(col,0.),vec3(.88)),1.);
}`;
  const VS_PT = `attribute vec4 aP;attribute vec4 aC;uniform vec2 uV;uniform float uDpr;varying vec4 vC;varying float vK;
void main(){vC=aC;vK=aP.w;gl_Position=vec4(aP.x/uV.x*2.-1.,1.-aP.y/uV.y*2.,0.,1.);gl_PointSize=max(1.,aP.z*uDpr);}`;
  const FS_PT = `precision mediump float;varying vec4 vC;varying float vK;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);if(d>1.)discard;float a;
 if(vK<.5){a=exp(-d*d*5.)*(1.-d);}
 else if(vK<1.5){float core=exp(-d*d*60.)*1.4+exp(-d*d*9.)*.30;float rx=exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.6),ry=exp(-abs(q.x)*34.)*exp(-abs(q.y)*3.6);a=(core+(rx+ry)*.85)*(1.-d);}
 else{a=smoothstep(.10,.0,abs(d-.80))*(1.-d*.2);}
 gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}`;
  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    return p;
  }
  const pSky = prog(VS_FULL, FS_SKY),
    pPt = prog(VS_PT, FS_PT);
  const uS = {},
    uP = {};
  for (const n of ['uRes', 'uT', 'uP', 'uD', 'uDrift', 'uM', 'uC', 'uTex', 'uScale']) uS[n] = gl.getUniformLocation(pSky, n);
  for (const n of ['uV', 'uDpr']) uP[n] = gl.getUniformLocation(pPt, n);
  const aA = gl.getAttribLocation(pSky, 'a'),
    aP = gl.getAttribLocation(pPt, 'aP'),
    aC = gl.getAttribLocation(pPt, 'aC');
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const MAXP = 5200,
    buf = new Float32Array(MAXP * 8),
    vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 40, 0]));
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.REPEAT],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    root.classList.add('ready');
  };
  img.src = window.EARTH || 'earth.webp';
  /* The sky is drawn into a smaller buffer when a phone is slow, the stars always at full size. */
  const fbo = gl.createFramebuffer(),
    ftex = gl.createTexture();
  const pBlit = prog(VS_FULL, 'precision mediump float;uniform sampler2D t;uniform vec2 r;void main(){gl_FragColor=texture2D(t,gl_FragCoord.xy/r);}');
  const uBr = gl.getUniformLocation(pBlit, 'r');
  let W,
    H,
    dpr,
    skyQ = 1,
    bw,
    bh,
    scale;
  function size() {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    bw = Math.max(2, Math.round(cv.width * skyQ));
    bh = Math.max(2, Math.round(cv.height * skyQ));
    scale = Math.min(W, H * 0.62);
    gl.bindTexture(gl.TEXTURE_2D, ftex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ftex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---------- Earth ---------- */
  const vec = (lat, lon) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  let M = [];
  function aim(lat, lon) {
    // turn the globe so this place faces us
    const a = 40 * rad,
      n0 = [0, Math.sin(a), Math.cos(a)],
      t0 = [0, Math.cos(a), -Math.sin(a)];
    const T = vec(lat, lon),
      N = [-Math.sin(lat * rad) * Math.sin(lon * rad), Math.cos(lat * rad), -Math.sin(lat * rad) * Math.cos(lon * rad)],
      E = [Math.cos(lon * rad), 0, -Math.sin(lon * rad)];
    M = [];
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M.push(E[r] * (c === 0 ? 1 : 0) + N[r] * t0[c] + T[r] * n0[c]);
  }
  const globe = () => {
    const hy = H / 2 / scale;
    return [0, -hy - 0.3, 1.22];
  };
  function cityXY(lat, lon) {
    const w = vec(lat, lon),
      n = [0, 1, 2].map((c) => M[c * 3] * w[0] + M[c * 3 + 1] * w[1] + M[c * 3 + 2] * w[2]);
    const g = globe();
    return { x: W / 2 + (g[0] + n[0] * g[2]) * scale, y: H / 2 - (g[1] + n[1] * g[2]) * scale, z: n[2] };
  }
  const CITIES = [
    [-37.8, 145],
    [-33.9, 151.2],
    [-27.5, 153],
    [-34.9, 138.6],
    [-31.9, 115.9],
    [-12.4, 130.8],
    [-36.8, 174.8],
    [1.3, 103.8],
    [-6.2, 106.8],
    [14.6, 121],
    [13.8, 100.5],
    [17.4, 78.5],
    [19, 72.8],
    [28.6, 77.2],
    [22.6, 88.4],
    [13, 80.3],
    [24.9, 67],
    [23.8, 90.4],
    [6.9, 79.9],
    [31.2, 121.5],
    [39.9, 116.4],
    [22.3, 114.2],
    [35.7, 139.7],
    [37.6, 127],
    [25.2, 55.3],
    [41, 29],
    [30, 31.2],
    [51.5, -0.1],
    [48.9, 2.4],
    [52.5, 13.4],
    [40.4, -3.7],
    [41.9, 12.5],
    [55.8, 37.6],
    [6.5, 3.4],
    [-1.3, 36.8],
    [-26.2, 28],
    [-33.9, 18.4],
    [40.7, -74],
    [25.8, -80.2],
    [41.9, -87.6],
    [29.8, -95.4],
    [34, -118.2],
    [47.6, -122.3],
    [43.7, -79.4],
    [19.4, -99.1],
    [4.7, -74.1],
    [-23.5, -46.6],
    [-12, -77],
    [-34.6, -58.4],
    [21.3, -157.9],
  ];
  const inView = () => CITIES.map((c) => cityXY(c[0], c[1])).filter((q) => q.z > 0.02 && q.x > 0 && q.x < W && q.y < H * 1.1);
  /* The flight ends a little past the place, coming in from the west. */
  function route() {
    const [, la, lo] = PLACES[CARD.place],
      to = [la + (la < 0 ? 12 : -6), lo - 6];
    return [[clamp(la < 0 ? to[0] + 37 : to[0] - 22, -30, 40), to[1] - 58], to];
  }

  /* ---------- Sound (made on the phone, only after a tap) ---------- */
  let ac,
    master,
    wet,
    muted = false,
    pad;
  function audio() {
    if (ac) {
      ac.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.85;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ac.destination);
    const len = ac.sampleRate * 3.2,
      ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
    const cz = ac.createConvolver();
    cz.buffer = ir;
    wet = ac.createGain();
    wet.gain.value = 0.42;
    wet.connect(cz);
    cz.connect(master);
    pad = ac.createGain();
    pad.gain.value = 0;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    pad.lp = lp;
    [87.31, 130.81, 174.61, 220, 261.63].forEach((f, i) => {
      for (const dt of [-4, 5]) {
        const o = ac.createOscillator();
        o.type = i ? 'triangle' : 'sine';
        o.frequency.value = f;
        o.detune.value = dt;
        const g = ac.createGain();
        g.gain.value = i ? 0.1 : 0.22;
        o.connect(g);
        g.connect(lp);
        o.start();
      }
    });
    lp.connect(pad);
    pad.connect(master);
    pad.connect(wet);
    pad.gain.linearRampToValueAtTime(0.3, ac.currentTime + 4);
  }
  const midi = (s) => 349.23 * Math.pow(2, s / 12);
  let song; // the finale has its own volume, so Fly again can stop it
  function bell(semi, vol = 0.3, when = 0, long = 1, bus) {
    if (!ac) return;
    const t = ac.currentTime + when,
      f = midi(semi);
    for (const [m, v, d] of [
      [1, 1, 2.4],
      [2.001, 0.38, 1.5],
      [3.01, 0.16, 0.8],
      [5.4, 0.07, 0.35],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0004, t + d * long);
      o.connect(g);
      if (bus) g.connect(bus);
      else {
        g.connect(master);
        g.connect(wet);
      }
      o.start(t);
      o.stop(t + d * long + 0.05);
    }
  }
  let noise;
  function boom(vol = 0.25, when = 0, hz = 300) {
    if (!ac) return;
    const t = ac.currentTime + when;
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = ac.createBufferSource();
    n.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(hz * 4, t);
    f.frequency.exponentialRampToValueAtTime(70, t + 0.9);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 1);
    n.connect(f);
    f.connect(g);
    g.connect(master);
    g.connect(wet);
    n.start(t);
    n.stop(t + 1);
  }
  const BEAT = [1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 3, 1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 4];
  const CHORD = [
    [-12, -8, -5],
    [-17, -13, -10],
    [-12, -8, -5],
    [-7, -3, 0],
    [-12, -8, -5],
    [-17, -13, -10],
    [-14, -10, -7],
    [-12, -8, -5],
  ];
  function chorus(delay) {
    // the whole tune
    if (!ac) return;
    let t = delay;
    const b = 0.6;
    song = ac.createGain();
    song.connect(master);
    song.connect(wet);
    const S_ = song;
    occ().tune.forEach((n, i) => {
      bell(n, 0.24, t, 1.1, S_);
      bell(n + 12, 0.07, t, 0.8, S_);
      t += BEAT[i] * b;
    });
    for (let bar = 0; bar < 8; bar++)
      CHORD[bar].forEach((n, i) => {
        for (let k = 0; k < 2; k++) bell(n, 0.1, delay + b * (1 + bar * 4 + k * 2) + i * 0.09, 1, S_);
      });
  }

  /* ---------- Particles ---------- */
  const P = [];
  let pn = 0;
  function spawn(o) {
    if (P.length < MAXP - 400) P.push(o);
  }
  function put(x, y, s, k, r, g, b, a) {
    if (pn >= MAXP) return;
    const i = pn++ * 8;
    buf[i] = x;
    buf[i + 1] = y;
    buf[i + 2] = s;
    buf[i + 3] = k;
    buf[i + 4] = r;
    buf[i + 5] = g;
    buf[i + 6] = b;
    buf[i + 7] = a;
  }
  const GOLD = [1, 0.74, 0.36],
    ROSE = [1, 0.38, 0.42],
    ICE = [0.55, 0.8, 1],
    MINT = [0.36, 1, 0.72],
    LILAC = [0.74, 0.52, 1],
    PEARL = [1, 0.93, 0.84];
  const PAL = [
    [GOLD, PEARL],
    [ROSE, GOLD],
    [ICE, PEARL],
    [MINT, GOLD],
    [LILAC, ROSE],
    [GOLD, ROSE],
  ];
  function burst(x, y, kind, pal, s = 1) {
    const n = calm ? 46 : 100,
      sp = scale * 0.3 * s;
    for (let i = 0; i < n; i++) {
      let vx,
        vy,
        a = rnd(TAU);
      if (kind === 'heart') {
        const u = (i / n) * TAU;
        vx = (16 * Math.pow(Math.sin(u), 3)) / 17;
        vy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 17;
        const j = rnd(0.94, 1.04);
        vx *= j * sp * 1.05;
        vy *= j * sp * 1.05;
      } else if (kind === 'ring') {
        a = (i / n) * TAU;
        const tilt = 0.42;
        vx = Math.cos(a) * sp * 1.15;
        vy = Math.sin(a) * sp * tilt;
        if (i % 3 === 0) {
          const q = sp * 0.5 * Math.sqrt(Math.random());
          vx = Math.cos(a * 7) * q;
          vy = Math.sin(a * 7) * q;
        }
      } else {
        const q = sp * (kind === 'willow' ? rnd(0.4, 1.05) : Math.pow(Math.random(), 0.35));
        vx = Math.cos(a) * q;
        vy = Math.sin(a) * q;
      }
      const c = pal[Math.random() < 0.72 ? 0 : 1];
      spawn({
        x,
        y,
        vx,
        vy,
        l: 0,
        m: kind === 'willow' ? rnd(1.7, 2.7) : rnd(1.1, 1.9),
        s: rnd(7, 15),
        k: 0,
        c,
        g: kind === 'willow' ? 70 : 34,
        d: kind === 'heart' ? 1.9 : 1.7,
        tw: Math.random() < 0.3,
      });
    }
    spawn({ x, y, vx: 0, vy: 0, l: 0, m: 0.7, s: scale * 0.42 * s, k: 0, c: pal[0], g: 0, d: 0, soft: 0.5 });
  }
  const rockets = [];
  function rocket(x0, y0, x1, y1, kind, pal, s) {
    rockets.push({ x0, y0, x1, y1, t: 0, d: rnd(0.65, 0.95), kind, pal, s, bx: rnd(-26, 26) });
  }

  /* ---------- Occasions, from occasions.js ---------- */
  const occ = () => OCCASIONS[CARD.occ];
  const HUES = [
    [1, 0.36, 0.55],
    [0.3, 0.85, 1],
    [1, 0.82, 0.25],
    [0.45, 1, 0.55],
    [0.78, 0.5, 1],
  ];
  const hue = (i) => occ().star || HUES[i % 5];

  /* ---------- Any name, any script, as a constellation ----------
   Draw the name with a plain font, thin it to one-pixel strokes, drop stars along the strokes, join neighbours. */
  let SLOTS = [],
    LINE = [],
    ASPECT = 3,
    SPACE = 0.1,
    PIX = 0.01;
  function constellation() {
    const lines = [...$('#name').children].map((s) => s.textContent),
      z = 72,
      lh = Math.round(z * 1.22),
      c = document.createElement('canvas'),
      x = c.getContext('2d', { willReadFrequently: true }),
      font = `500 ${z}px "Hind",system-ui,sans-serif`;
    x.font = font;
    const w = Math.ceil(Math.max(...lines.map((l) => x.measureText(l).width))) + 12,
      h = lh * lines.length + 14;
    c.width = w;
    c.height = h;
    x.font = font;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff';
    lines.forEach((l, i) => x.fillText(l, w / 2, 7 + lh * i + z * 0.92));
    const d = x.getImageData(0, 0, w, h).data,
      on = new Uint8Array(w * h);
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    for (let i = 0; i < w; i++) on[i] = on[(h - 1) * w + i] = 0;
    for (let j = 0; j < h; j++) on[j * w] = on[j * w + w - 1] = 0;
    const N8 = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
    let px = [];
    for (let i = 0; i < on.length; i++) if (on[i]) px.push(i);
    for (let go_ = true, pass = 0; go_ && pass < 60; pass++) {
      go_ = false;
      for (let half = 0; half < 2; half++) {
        // Zhang and Suen thinning
        const cut = [];
        for (const i of px) {
          const n = N8.map((o) => on[i + o]);
          let sum = 0,
            turns = 0;
          for (let k = 0; k < 8; k++) {
            sum += n[k];
            if (!n[k] && n[(k + 1) % 8]) turns++;
          }
          if (sum < 2 || sum > 6 || turns !== 1) continue;
          if (half ? n[0] * n[2] * n[6] || n[0] * n[4] * n[6] : n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) continue;
          cut.push(i);
        }
        if (cut.length) {
          go_ = true;
          for (const i of cut) on[i] = 0;
          px = px.filter((i) => on[i]);
        }
      }
    }
    const XY = (i) => [i % w, (i / w) | 0],
      deg = (i) => N8.reduce((s, o) => s + on[i + o], 0),
      ends = px.filter((i) => deg(i) < 2);
    let gap = z * 0.19,
      pick = [];
    for (; gap > 2; gap *= 0.85) {
      pick = [];
      const near = new Float32Array(px.length).fill(1e9),
        add = (i) => {
          pick.push(i);
          const [a, b] = XY(i);
          for (let k = 0; k < px.length; k++) {
            const [p, q] = XY(px[k]),
              e = Math.hypot(p - a, q - b);
            if (e < near[k]) near[k] = e;
          }
        };
      for (const e of ends) {
        const [a, b] = XY(e);
        if (
          pick.every((i) => {
            const [p, q] = XY(i);
            return Math.hypot(p - a, q - b) > gap * 0.5;
          })
        )
          add(e);
      }
      for (;;) {
        let k = 0;
        for (let i = 1; i < near.length; i++) if (near[i] > near[k]) k = i;
        if (!px.length || near[k] < gap || pick.length > 170) break;
        add(px[k]);
      }
      if (pick.length >= 27) break;
    }
    const row = (i) => ((XY(i)[1] - 7) / lh) | 0;
    pick.sort((a, b) => row(a) - row(b) || XY(a)[0] - XY(b)[0]);
    const lab = new Int16Array(w * h).fill(-1),
      q = [];
    pick.forEach((i, k) => {
      lab[i] = k;
      q.push(i);
    }); // each stroke pixel lights with its nearest star
    for (let k = 0; k < q.length; k++)
      for (const o of N8) {
        const j = q[k] + o;
        if (on[j] && lab[j] < 0) {
          lab[j] = lab[q[k]];
          q.push(j);
        }
      }
    let x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0;
    for (const i of q) {
      const [a, b] = XY(i);
      x0 = Math.min(x0, a);
      x1 = Math.max(x1, a);
      y0 = Math.min(y0, b);
      y1 = Math.max(y1, b);
    }
    const sw = Math.max(1, x1 - x0),
      sh = Math.max(1, y1 - y0);
    ASPECT = sw / sh;
    SPACE = gap / sw;
    const at = (i) => {
      const [a, b] = XY(i);
      return [(a - x0) / sw, (b - y0) / sh, lab[i]];
    };
    SLOTS = pick.length ? pick.map(at) : Array.from({ length: 27 }, (_, i) => [i / 26, 0.5, i]); // no such letters on this phone
    const skip = Math.max(1, Math.ceil(q.length / 1500));
    LINE = q.filter((i) => XY(i)[0] % skip === 0 || skip === 1).map(at);
    PIX = 1 / sw;
    if (!pick.length) [ASPECT, SPACE] = [4, 1 / 26];
  }
  const boxW = (big) => mix(Math.min(W * 0.7, 420, H * 0.15 * ASPECT), Math.min(W * 0.88, 680, H * 0.3 * ASPECT), big);
  function slotXY(i, big = 0) {
    const w = boxW(big),
      top = mix(safeTop + 30, H * 0.16, big),
      s = typeof i === 'number' ? SLOTS[i] : i;
    return [W / 2 - w / 2 + s[0] * w, top + (s[1] * w) / ASPECT];
  }
  const litTo = (k) => Math.round((k * SLOTS.length) / 27);
  let safeTop = 0;

  /* ---------- Game state ---------- */
  let mode = 'intro',
    T = 0,
    last = 0,
    got = 0,
    prog_ = 0,
    dawn = 0,
    dawnTo = 0,
    spin = 0,
    bigYear = 0,
    yearA = 0,
    started = 0,
    best = 0,
    idle = 0,
    drift = 0,
    slot0 = 0;
  let lat = 16,
    lon = 80;
  const me = { x: 0, y: 0, tx: 0, ty: 0, on: false, a: 0, glow: 0 };
  let stars = [],
    flying = [],
    group = 0;
  const GROUPS = [5, 4, 5, 4, 5, 4];
  const PATHS = [
    (u) => [0.16 + 0.68 * u, 0.6 - 0.2 * Math.sin(u * Math.PI)],
    (u) => [0.5 + 0.3 * Math.sin(u * 5.0), 0.74 - 0.42 * u],
    (u) => [0.82 - 0.64 * u, 0.36 + 0.3 * u],
    (u) => [0.5 + 0.3 * Math.cos(u * 4.7 - 1.57), 0.54 + 0.17 * Math.sin(u * 4.7 - 1.57)],
    (u) => [0.18 + 0.64 * u, 0.52 + 0.16 * (Math.round(u * 4) % 2 ? 1 : -1)],
    (u) => [0.24 + 0.52 * u, 0.7 - 0.34 * u * u],
  ];
  function nextGroup() {
    const n = GROUPS[group],
      f = PATHS[group];
    group++;
    const pw = Math.min(W, H * 0.8),
      top = safeTop + 30 + boxW(0) / ASPECT + 48;
    for (let i = 0; i < n; i++) {
      const [x, y] = f(n > 1 ? i / (n - 1) : 0.5);
      stars.push({ x: W / 2 + (x - 0.5) * pw, y: Math.max(top, H * y), a: -0.12 * i, ph: rnd(TAU), age: 0 });
    }
  }
  function begin() {
    audio();
    if (song) {
      song.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4);
      song = null;
      pad.gain.linearRampToValueAtTime(0.3, ac.currentTime + 2);
      pad.lp.frequency.value = 420;
    }
    P.length = 0;
    stars = [];
    flying = [];
    group = 0;
    got = 0;
    dawnTo = 0;
    spin = 0;
    bigYear = 0;
    rockets.length = 0;
    letters.length = 0;
    mode = 'play';
    body.className = 'play';
    clearTimeout(nextUp);
    started = 0;
    idle = 0;
    best = 0;
    me.x = me.tx = W / 2;
    me.y = H + 60;
    me.ty = H * 0.78;
    me.a = 1;
    me.on = false;
    $('#tip').textContent = matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Move your mouse to fly' : 'Slide your thumb to fly';
    $('#tip').classList.add('on');
    nextGroup();
    say('Catch 27 stars');
  }
  const say = (t) => {
    $('#live').textContent = t;
  };
  let lastCatch = -9,
    nextUp = 0; // the wait before midnight, dropped if they leave this card
  function take(s) {
    if (!started) started = T;
    {
      const n = occ().tune[got];
      bell(n, 0.3);
      if (T - lastCatch < 0.55) bell(n + 12, 0.08, 0.02);
    }
    lastCatch = T;
    try {
      navigator.vibrate && navigator.vibrate(12);
    } catch (e) {}
    for (let i = 0; i < (calm ? 8 : 22); i++) {
      const a = rnd(TAU),
        q = rnd(30, 190);
      spawn({
        x: s.x,
        y: s.y,
        vx: Math.cos(a) * q,
        vy: Math.sin(a) * q,
        l: 0,
        m: rnd(0.4, 0.9),
        s: rnd(5, 11),
        k: 0,
        c: Math.random() < 0.6 ? GOLD : PEARL,
        g: 0,
        d: 3,
      });
    }
    spawn({ x: s.x, y: s.y, vx: 0, vy: 0, l: 0, m: 0.6, s: 40, k: 2, c: GOLD, g: 0, d: 0, grow: 90 });
    flying.push({ x: s.x, y: s.y, x0: s.x, y0: s.y, i: Math.min(SLOTS.length - 1, litTo(got)), t: 0 });
    got++;
    idle = 0;
    me.glow = 1;
    if (pad) pad.lp.frequency.linearRampToValueAtTime(420 + got * 55, ac.currentTime + 0.6);
    if (got === 2) $('#tip').classList.remove('on');
    if (got === 14) {
      $('#tip').textContent = 'Halfway there';
      $('#tip').classList.add('on');
      setTimeout(() => $('#tip').classList.remove('on'), 2200);
    }
    if (got % 9 === 0) say(got + ' of 27 stars');
    if (got === 27) {
      best = T - started;
      nextUp = setTimeout(occ().countdown ? countdown : midnight, occ().countdown ? 2300 : 3000);
      mode = 'hold';
    } else if (stars.length <= 1 && group < GROUPS.length) nextGroup();
  }
  function countdown() {
    body.className = 'count';
    const el = $('#num');
    let n = 5;
    say('Five seconds to midnight');
    const step = () => {
      if (n === 0) {
        el.textContent = '';
        midnight();
        return;
      }
      el.textContent = n;
      el.classList.remove('go');
      void el.offsetWidth;
      el.classList.add('go');
      boom(0.16, 0, 90);
      bell(n % 2 ? -12 : -17, 0.16);
      n--;
      nextUp = setTimeout(step, 950);
    };
    step();
  }
  const letters = [];
  function fitName() {
    const el = $('#name'),
      nm = CARD.name,
      wmax = Math.min(W * 0.88, 620),
      ctx = fitName.c || (fitName.c = document.createElement('canvas').getContext('2d'));
    const width = (s, z) => {
      ctx.font = `400 ${z}px "Rozha One",serif`;
      return ctx.measureText(s).width;
    };
    const w = nm.split(' '),
      opts = [[nm]];
    for (let i = 1; i < w.length; i++) opts.push([w.slice(0, i).join(' '), w.slice(i).join(' ')]);
    if (w.length > 2)
      for (let i = 1; i < w.length - 1; i++)
        for (let j = i + 1; j < w.length; j++) opts.push([w.slice(0, i).join(' '), w.slice(i, j).join(' '), w.slice(j).join(' ')]);
    let bestO = { o: [nm], z: 60, v: 0 };
    for (const o of opts) {
      if (o.some((l) => l === '&') || o.slice(0, -1).some((l) => /(^| )(&|and)$/.test(l))) continue;
      let z = 100;
      const m = Math.max(...o.map((l) => width(l, 100)));
      z = Math.min(Math.min(104, H * 0.15), (100 * wmax) / m);
      const cap = o.length === 1 ? 1 : o.length === 2 ? 0.97 : 0.8;
      z = Math.min(z, (H * 0.27) / o.length);
      if (z * cap > bestO.v) bestO = { o, z, v: z * cap };
    }
    el.style.fontSize = bestO.z + 'px';
    el.replaceChildren(
      ...bestO.o.map((l) => {
        const s = document.createElement('span');
        s.textContent = l;
        return s;
      }),
    );
  }
  function gather() {
    // sparks fly into the letters
    const els = [$('#hny'), ...$('#name').children],
      all = [];
    const c = document.createElement('canvas'),
      x = c.getContext('2d', { willReadFrequently: true });
    for (const el of els) {
      const b = el.getBoundingClientRect(),
        st = getComputedStyle(el);
      c.width = Math.ceil(b.width) + 8;
      c.height = Math.ceil(b.height) + 8;
      x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      if ('letterSpacing' in x) x.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
      x.textBaseline = 'middle';
      x.textAlign = 'left';
      x.fillStyle = '#fff';
      x.fillText(el.textContent, 4, c.height / 2 + parseFloat(st.fontSize) * 0.04);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      const step = el.id === 'hny' ? 3 : 4;
      for (let j = 0; j < c.height; j += step)
        for (let i = 0; i < c.width; i += step) if (d[(j * c.width + i) * 4 + 3] > 120) all.push([b.left - 4 + i, b.top - 4 + j, el.id === 'hny']);
    }
    const cap = calm ? 700 : 1900;
    while (all.length > cap) {
      all[(Math.random() * all.length) | 0] = all[all.length - 1];
      all.pop();
    }
    const cx = W / 2,
      cy = H * 0.36;
    for (const [tx, ty, h] of all) {
      const a = rnd(TAU),
        q = rnd(0.2, 1) * scale * 0.6;
      letters.push({
        x: cx + Math.cos(a) * q * 0.15,
        y: cy + Math.sin(a) * q * 0.15,
        vx: Math.cos(a) * q * 2,
        vy: Math.sin(a) * q * 2,
        tx,
        ty,
        l: 0,
        w: rnd(0.25, 0.8),
        c: h ? PEARL : Math.random() < 0.65 ? GOLD : Math.random() < 0.5 ? ROSE : PEARL,
        s: rnd(4, 8),
        ph: rnd(TAU),
      });
    }
  }
  let showAt = 0,
    fin = 0;
  function midnight() {
    mode = 'finale';
    dawnTo = 1;
    fin = T;
    showAt = T + 1.2;
    bell(occ().tune[27], 0.34, 0, 1.8);
    bell(-12, 0.22, 0, 1.6);
    boom(0.34, 0.02, 240);
    chorus(2.6);
    if (pad) pad.gain.linearRampToValueAtTime(0.16, ac.currentTime + 2);
    body.className = 'finale';
    fitName();
    burst(W / 2, H * 0.34, 'ball', PAL[0], 1.5);
    gather();
    say((CARD.greet || occ().greet) + ', ' + CARD.name);
    $('#time').textContent = `You found all 27 in ${Math.max(1, Math.round(best))} seconds.`;
    clearTimeout(midnight.a);
    midnight.a = setTimeout(() => body.classList.add('words'), 2600);
    clearTimeout(midnight.b);
    midnight.b = setTimeout(() => {
      if (mode === 'finale') {
        mode = 'play2';
        body.classList.add('free');
      }
    }, 6500);
  }
  function show() {
    // fireworks climb from the cities below
    const all = inView(),
      q = all[(Math.random() * all.length) | 0] || { x: rnd(W), y: H };
    const kinds = ['ball', 'willow', 'ring', 'ball', 'heart'];
    rocket(
      q.x,
      Math.min(q.y, H),
      clamp(q.x + rnd(-0.25, 0.25) * W, W * 0.1, W * 0.9),
      H * rnd(0.08, 0.52),
      kinds[(Math.random() * kinds.length) | 0],
      PAL[(Math.random() * PAL.length) | 0],
      rnd(0.6, 1),
    );
  }

  /* ---------- Touch ---------- */
  let down = false,
    tapN = 0;
  const lift = (e) => (e.pointerType === 'touch' ? 58 : 0);
  cv.addEventListener('pointerdown', (e) => {
    down = true;
    if (ac && ac.state !== 'running') ac.resume();
    if (mode === 'play') {
      me.on = true;
      me.tx = e.clientX;
      me.ty = e.clientY - lift(e);
    }
    if (mode === 'finale' || mode === 'play2') {
      const k = ['ball', 'heart', 'ring', 'willow'][tapN % 4],
        all = inView(),
        q = all[tapN % (all.length || 1)] || { x: e.clientX, y: H };
      rocket(clamp(q.x, 0, W), Math.min(H, Math.max(q.y, e.clientY + 60)), e.clientX, e.clientY, k, PAL[tapN % PAL.length], 1);
      bell([0, 4, 7, 9, 12, 9, 7, 4][tapN % 8], 0.16, 0.7);
      tapN++;
    }
  });
  addEventListener('pointermove', (e) => {
    if (mode === 'play' && (down || e.pointerType === 'mouse')) {
      me.on = true;
      me.tx = e.clientX;
      me.ty = e.clientY - lift(e);
    }
    if (mode === 'play2' && down && Math.random() < 0.5)
      spawn({
        x: e.clientX,
        y: e.clientY,
        vx: rnd(-20, 20),
        vy: rnd(-20, 20),
        l: 0,
        m: rnd(0.8, 1.8),
        s: rnd(8, 18),
        k: 1,
        c: PAL[tapN % PAL.length][0],
        g: 14,
        d: 1,
      });
  });
  for (const t of ['pointerup', 'pointercancel'])
    addEventListener(t, () => {
      down = false;
    });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.cancelable && !e.target.closest?.('#make')) e.preventDefault();
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    const s = 60,
      k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (k && mode === 'play' && !root.classList.contains('making')) {
      me.on = true;
      me.tx = clamp(me.tx + k[0], 0, W);
      me.ty = clamp(me.ty + k[1], 0, H);
      e.preventDefault();
    }
  });
  $('#start').addEventListener('click', begin);
  $('#again').addEventListener('click', () => {
    dawn = 0.0;
    begin();
  });
  $('#mute').addEventListener('click', () => {
    muted = !muted;
    $('#mute').setAttribute('aria-pressed', muted);
    $('#mute').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    if (master) master.gain.linearRampToValueAtTime(muted ? 0 : 0.85, ac.currentTime + 0.1);
  });
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    document.hidden ? ac.suspend() : ac.resume();
  });
  addEventListener('resize', () => {
    const ow = W,
      oh = H;
    size();
    measure();
    for (const s of stars) {
      s.x *= W / ow;
      s.y *= H / oh;
    }
    if (body.classList.contains('finale') || mode === 'intro') {
      letters.length = 0;
      fitIntro();
      if (mode !== 'intro') fitName();
    }
  });
  function measure() {
    safeTop = parseFloat(getComputedStyle(body).paddingTop) || 0;
  }

  /* ---------- Loop ---------- */
  let slow = 0,
    nextShow = 0,
    frames = 0,
    gone = false;
  function frame(ms) {
    if (gone) return;
    requestAnimationFrame(frame);
    const now = ms / 1000;
    let dt = now - last;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (dt <= 0) return;
    if (++frames > 40 && !window.HOLD) {
      slow = mix(slow, dt, 0.04);
      if (slow > 0.026 && skyQ > 0.36) {
        skyQ *= 0.8;
        slow = 0.016;
        frames = 0;
        size();
      }
    }
    step(dt);
    draw();
  }
  function step(dt) {
    T += dt;
    drift += dt * 0.06;
    prog_ += (got / 27 - prog_) * Math.min(1, dt * 1.6);
    dawn += (dawnTo - dawn) * (dawnTo ? Math.min(1, dt * 0.55) : Math.min(1, dt * 3));
    const p = mode === 'intro' ? 0 : ease(clamp(prog_));
    const [A0, A1] = path;
    aim(
      mix(A0[0], A1[0], p) + (mode === 'intro' ? 2 * Math.sin(T * 0.15) : 0),
      mix(A0[1], A1[1], p) + (mode === 'intro' ? 5 * Math.sin(T * 0.1) : Math.sin(T * 0.12)),
    );
    pn = 0;
    /* comet */
    if (mode === 'play' || mode === 'hold') {
      if (!me.on) {
        me.tx = W / 2 + Math.sin(T * 1.1) * W * 0.16;
        me.ty = H * 0.8 + Math.sin(T * 1.7) * 10;
      }
      if (mode === 'hold') {
        me.tx = W / 2;
        me.ty = -80;
      }
      const ox = me.x,
        oy = me.y,
        k = 1 - Math.exp(-dt * (mode === 'hold' ? 2.4 : 13));
      me.x += (me.tx - me.x) * k;
      me.y += (me.ty - me.y) * k;
      me.glow *= Math.exp(-dt * 2.5);
      const sp = Math.hypot(me.x - ox, me.y - oy),
        n = Math.min(12, 2 + ((sp / 5) | 0));
      for (let i = 0; i < n; i++) {
        const u = i / n;
        spawn({
          x: mix(ox, me.x, u) + rnd(-3, 3),
          y: mix(oy, me.y, u) + rnd(-3, 3),
          vx: rnd(-14, 14) - (me.x - ox) * 1.5,
          vy: rnd(-14, 14) - (me.y - oy) * 1.5 + 22,
          l: 0,
          m: rnd(0.35, 1.05),
          s: rnd(6, 16),
          k: 0,
          c: Math.random() < 0.5 ? ICE : Math.random() < 0.6 ? GOLD : ROSE,
          g: 0,
          d: 1.2,
          soft: 0.8,
        });
      }
      put(me.x, me.y, 120 + me.glow * 90, 0, 0.45, 0.62, 1, 0.55 + me.glow * 0.3);
      put(me.x, me.y, 74 + me.glow * 30, 1, 1, 0.95, 0.86, 1);
      put(me.x, me.y, 26, 0, 1, 1, 1, 1);
    }
    /* stars to catch */
    if (mode === 'play') {
      idle += dt;
      const help = idle > 9;
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.a = Math.min(1, s.a + dt * 2.2);
        if (s.a <= 0) continue;
        s.age += dt;
        const dx = me.x - s.x,
          dy = me.y - s.y,
          d = Math.hypot(dx, dy) || 1,
          reach = help ? 9999 : 96;
        if (d < reach && me.y < H) {
          const f = (help ? 46 : 360 * (1 - d / 96)) * dt;
          s.x += (dx / d) * f;
          s.y += (dy / d) * f;
        }
        const y = s.y + Math.sin(T * 1.6 + s.ph) * 3,
          pu = 0.5 + 0.5 * Math.sin(T * 3 + s.ph);
        const h = hue(i);
        put(s.x, y, (84 + pu * 16) * s.a, 1, h[0], h[1], h[2], s.a);
        put(s.x, y, 70 * s.a, 0, h[0], h[1] * 0.65, h[2] * 0.5, 0.5 * s.a);
        put(s.x, y, 30 + ((s.age * 0.55) % 1) * 44, 2, h[0], h[1], h[2], (1 - ((s.age * 0.55) % 1)) * 0.5 * s.a);
        if (d < 50) {
          stars.splice(i, 1);
          take({ x: s.x, y });
          if (mode !== 'play') break;
        }
      }
    }
    /* 2027 in the sky */
    const ya = mode === 'play' || mode === 'hold' ? 1 : 0;
    yearA += (ya - yearA) * Math.min(1, dt * 2.6);
    bigYear += ((mode === 'hold' ? 1 : 0) - bigYear) * Math.min(1, dt * 2.4);
    if (yearA > 0.01) {
      const lit = litTo(got - flying.length),
        sp = SPACE * boxW(bigYear),
        dot = clamp(sp * 1.9, 9, 26),
        thin = clamp(PIX * boxW(bigYear) * 3.6, 2.4, 9);
      for (const l of LINE) {
        const [x, y] = slotXY(l, bigYear),
          on = l[2] < lit,
          h = on ? hue(l[2]) : null;
        put(x, y, on ? thin : thin * 0.8, 0, on ? h[0] : 0.55, on ? h[1] * 0.9 : 0.66, on ? h[2] * 0.8 : 0.95, (on ? 0.55 : 0.2) * yearA);
      }
      for (let i = 0; i < SLOTS.length; i++) {
        const [x, y] = slotXY(i, bigYear);
        if (i < lit) {
          const h = hue(i);
          put(x, y, dot * (1 + 0.16 * Math.sin(T * 2 + i)), 1, h[0], mix(h[1], 1, 0.3), mix(h[2], 1, 0.3), yearA);
        } else put(x, y, dot * 0.5, 0, 0.66, 0.76, 1, 0.55 * yearA);
      }
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i];
      f.t += dt * 1.55;
      const u = ease(clamp(f.t)),
        [x, y] = slotXY(f.i, bigYear),
        mx = f.x0 + (x - f.x0) * 0.2 + (f.i % 2 ? 60 : -60),
        my = mix(f.y0, y, 0.55);
      const px = (1 - u) * (1 - u) * f.x0 + 2 * u * (1 - u) * mx + u * u * x,
        py = (1 - u) * (1 - u) * f.y0 + 2 * u * (1 - u) * my + u * u * y;
      put(px, py, 46, 1, 1, 0.86, 0.58, 1);
      if (!calm) spawn({ x: px, y: py, vx: rnd(-10, 10), vy: rnd(-4, 20), l: 0, m: 0.55, s: 7, k: 0, c: GOLD, g: 0, d: 0 });
      if (f.t >= 1) {
        flying.splice(i, 1);
        spawn({ x, y, vx: 0, vy: 0, l: 0, m: 0.5, s: 14, k: 2, c: PEARL, g: 0, d: 0, grow: 60 });
      }
    }
    /* finale */
    if (mode === 'finale' || mode === 'play2') {
      if (T > nextShow && T > showAt) {
        show();
        const t = T - fin;
        nextShow = T + (t < 16 ? rnd(0.28, 0.62) : t < 40 ? rnd(0.8, 1.7) : rnd(1.6, 3.4)) * (calm ? 2.2 : 1);
      }
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt / r.d;
      const u = clamp(r.t),
        e = 1 - Math.pow(1 - u, 2.1),
        x = mix(r.x0, r.x1, e) + Math.sin(e * Math.PI) * r.bx,
        y = mix(r.y0, r.y1, e);
      put(x, y, 20, 0, 1, 0.86, 0.6, 1);
      spawn({ x, y, vx: rnd(-6, 6), vy: rnd(0, 26), l: 0, m: rnd(0.3, 0.7), s: rnd(4, 8), k: 0, c: GOLD, g: 0, d: 0 });
      if (r.t >= 1) {
        rockets.splice(i, 1);
        burst(x, y, r.kind, r.pal, r.s);
        boom(0.1 * r.s, 0, 200);
      }
    }
    for (let i = letters.length - 1; i >= 0; i--) {
      const q = letters[i];
      q.l += dt;
      const pull = clamp((q.l - q.w) * 1.5);
      q.vx = q.vx * Math.exp(-dt * mix(2.2, 7, pull)) + (q.tx - q.x) * pull * dt * 46;
      q.vy = q.vy * Math.exp(-dt * mix(2.2, 7, pull)) + (q.ty - q.y) * pull * dt * 46;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const fade = q.l > 3.4 ? clamp(1 - (q.l - 3.4 - q.w) / 1.6) : 1;
      if (fade <= 0) {
        letters[i] = letters[letters.length - 1];
        letters.pop();
        continue;
      }
      put(q.x, q.y, q.s, 0, q.c[0], q.c[1], q.c[2], fade * (0.7 + 0.3 * Math.sin(T * 6 + q.ph)));
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      q.l += dt;
      if (q.l >= q.m) {
        P[i] = P[P.length - 1];
        P.pop();
        continue;
      }
      const k = Math.exp(-dt * q.d);
      q.vx *= k;
      q.vy = q.vy * k + q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const u = q.l / q.m;
      let a = (1 - u) * (1 - u * 0.3) * (q.soft || 1);
      if (q.tw && u > 0.4) a *= 0.55 + 0.45 * Math.sin(T * 14 + i);
      put(q.x, q.y, q.grow ? q.s + q.grow * u : q.s * (1 - u * 0.35), q.k, q.c[0], q.c[1], q.c[2], a);
    }
  }
  function draw() {
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(pSky);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(aA);
    gl.vertexAttribPointer(aA, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform2f(uS.uRes, bw, bh);
    gl.uniform1f(uS.uT, T % 600);
    gl.uniform1f(uS.uP, prog_);
    gl.uniform1f(uS.uD, dawn);
    gl.uniform1f(uS.uDrift, drift);
    gl.uniform1f(uS.uScale, (scale * bh) / H);
    gl.uniformMatrix3fv(uS.uM, false, M);
    gl.uniform3fv(uS.uC, globe());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(pBlit);
    gl.bindTexture(gl.TEXTURE_2D, ftex);
    gl.uniform2f(uBr, cv.width, cv.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (aA !== aP && aA !== aC) gl.disableVertexAttribArray(aA);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pPt);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, pn * 8));
    gl.enableVertexAttribArray(aP);
    gl.enableVertexAttribArray(aC);
    gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(aC, 4, gl.FLOAT, false, 32, 16);
    gl.uniform2f(uP.uV, W, H);
    gl.uniform1f(uP.uDpr, dpr);
    gl.drawArrays(gl.POINTS, 0, pn);
  }
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    let again = true; // start afresh once; if the graphics fail again straight away, show the plain card
    try {
      again = Date.now() - (sessionStorage.lost || 0) < 60000;
      sessionStorage.lost = Date.now();
    } catch {}
    if (!again) return location.reload();
    gone = true;
    closeForm();
    plain();
  });
  function fitGreeting() {
    const g = $('#hny');
    g.style.fontSize = '';
    const c = document.createElement('canvas').getContext('2d'),
      z = parseFloat(getComputedStyle(g).fontSize);
    c.font = `500 ${z}px "Hind",system-ui,sans-serif`;
    g.style.fontSize = Math.min(z, (z * W * 0.92) / c.measureText(g.textContent).width) + 'px';
  }
  function fitIntro() {
    words();
    fitGreeting();
    fitName();
    const n = $('#name'),
      i = $('#who');
    i.style.fontSize = Math.min(parseFloat(n.style.fontSize), H * 0.11) + 'px';
    i.replaceChildren(...[...n.children].map((s) => s.cloneNode(true)));
    constellation();
  }
  const fonts = () =>
    Promise.race([
      Promise.all([
        document.fonts.load('400 60px "Rozha One"', CARD.name + 'A'),
        document.fonts.load('500 60px "Hind"', CARD.name + 'A'),
        document.fonts.load('400 16px "Hind"'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {});

  /* ---------- Show a card ---------- */
  let path = [
      [16, 80],
      [-21, 138],
    ],
    owner = 'demo'; // owner: demo, me (I wrote it) or them (it came in a link)
  async function show_(card, who) {
    setCard(card);
    owner = who;
    clearTimeout(nextUp);
    path = route();
    await fonts();
    clearTimeout(midnight.a);
    clearTimeout(midnight.b);
    if (song) {
      song.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4);
      song = null;
    }
    P.length = rockets.length = letters.length = 0;
    stars = [];
    flying = [];
    got = 0;
    dawnTo = 0;
    bigYear = 0;
    mode = 'intro';
    body.className = 'intro';
    closeForm();
    fitIntro();
    $('#send').hidden = who !== 'me';
    $('#send').textContent = `Send it to ${CARD.name}`;
    $('#own').hidden = who === 'them';
    $('#own').textContent = who === 'me' ? 'Change it' : 'Write your own name';
  }

  /* ---------- Share: your phone opens its own share menu, and you press Send ---------- */
  const linkFor = (card) => location.href.split('#')[0] + '#' + CardLink.pack(card);
  async function share(card) {
    const url = linkFor(card),
      text = `${card.name}, 27 stars fell out of your name tonight.`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return true;
      } catch (e) {
        if (e.name === 'AbortError') return false;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast(`Copied. Paste it to ${card.name}.`);
      return true;
    } catch {
      toast(url, true);
      return false;
    }
  }

  /* ---------- Write a name ---------- */
  const nameIn = $('#f-name'),
    namesIn = $('#f-names'),
    fromIn = $('#f-from'),
    wishIn = $('#f-wish'),
    greetIn = $('#f-greet'),
    placeIn = $('#f-place'),
    rest = [...body.children].filter((e) => !['make', 'toast', 'live'].includes(e.id) && e.tagName !== 'SCRIPT');
  let several = false;
  for (const k in OCCASIONS) {
    const l = document.createElement('label'),
      i = document.createElement('input'),
      s = document.createElement('span');
    i.type = 'radio';
    i.name = 'occ';
    i.value = k;
    s.textContent = OCCASIONS[k].label;
    l.append(i, s);
    $('#occs').append(l);
    i.onchange = () => {
      wishIn.placeholder = OCCASIONS[k].wish;
      greetIn.placeholder = OCCASIONS[k].greet;
    };
  }
  for (const k in PLACES) placeIn.append(new Option(PLACES[k][0], k));
  for (const n of ['Asha', 'आशा', 'Noor & Sam', 'ఆశ']) {
    const t = document.createElement('button');
    t.type = 'button';
    t.textContent = n;
    t.onclick = () => {
      nameIn.value = n;
    };
    $('#tries').append(t);
  }
  let opener = null,
    pushed = false; // the phone's Back button closes the form first
  function openForm(e) {
    opener = e.currentTarget;
    try {
      history.pushState(history.state, '');
      pushed = true;
    } catch {}
    const mine = owner === 'me';
    if (!several) nameIn.value = mine ? CARD.name : '';
    if (mine || !fromIn.value) fromIn.value = mine ? CARD.from : '';
    const pick = [...document.querySelectorAll('#occs input')].find((i) => i.value === CARD.occ) || $('#occs input');
    pick.checked = true;
    pick.onchange();
    placeIn.value = CARD.place;
    if (mine) wishIn.value = CARD.wish;
    if (mine) greetIn.value = CARD.greet;
    root.classList.add('making');
    rest.forEach((e) => {
      e.inert = true;
    });
    (several ? namesIn : nameIn).focus();
  }
  function closeForm() {
    root.classList.remove('making');
    rest.forEach((e) => {
      e.inert = false;
    });
  }
  function leaveForm() {
    closeForm();
    opener?.focus();
    if (pushed) history.back();
    pushed = false;
  }
  // Their own card goes in the address bar, so a reload or a bookmark keeps it.
  function showMine(card) {
    try {
      history[pushed ? 'replaceState' : 'pushState']({ mine: true }, '', '#' + CardLink.pack(card));
    } catch {}
    pushed = false;
    $('#toast').classList.remove('on');
    show_(card, 'me');
  }
  function setSeveral(on) {
    several = on;
    document.querySelectorAll('.one').forEach((e) => {
      e.hidden = on;
    });
    document.querySelectorAll('.lots').forEach((e) => {
      e.hidden = !on;
    });
    $('#swap').textContent = on ? 'Write just one name' : 'Write several names at once';
    $('#put').textContent = on ? 'Make their cards' : 'Put it in the sky';
  }
  const read = (name) => ({
    name: CardLink.tidy(name, 28),
    from: CardLink.tidy(fromIn.value, 28),
    occ: $('#occs input:checked').value,
    place: placeIn.value,
    wish: CardLink.tidy(wishIn.value, 120),
    greet: CardLink.tidy(greetIn.value, 28),
  });
  function listCards() {
    const all = [
      ...new Set(
        namesIn.value
          .split('\n')
          .map((n) => CardLink.tidy(n, 28))
          .filter(CardLink.named),
      ),
    ];
    const names = all.slice(0, 60);
    $('#many-note').textContent = !names.length
      ? 'Write at least one name first.'
      : all.length > 60
        ? `Here are the first 60 of ${all.length}. Do the rest in a second go.`
        : 'Each person gets their own link. Send them one at a time.';
    $('#many').replaceChildren(
      ...names.map((n) => {
        const li = document.createElement('li'),
          b = document.createElement('b'),
          go = document.createElement('button'),
          see = document.createElement('button'),
          card = read(n);
        b.textContent = n;
        see.type = go.type = 'button';
        see.textContent = 'See';
        see.className = 'done';
        go.textContent = 'Send';
        go.setAttribute('aria-label', `Send to ${n}`);
        see.setAttribute('aria-label', `See the card for ${n}`);
        go.onclick = async () => {
          if (await share(card)) {
            go.textContent = 'Send again';
            go.className = 'done';
          }
        };
        see.onclick = () => showMine(card);
        li.append(b, see, go);
        return li;
      }),
    );
    $('#many-note').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }
  $('#own').onclick = $('#more').onclick = openForm;
  $('#back').onclick = leaveForm;
  $('#swap').onclick = () => setSeveral(!several);
  $('#send').onclick = () => share({ ...CARD });
  $('#make form').onsubmit = (e) => {
    e.preventDefault();
    if (several) return listCards();
    if (!CardLink.named(nameIn.value)) {
      nameIn.focus();
      return toast('Write their name first.');
    }
    showMine(read(nameIn.value));
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('making')) leaveForm();
  });
  const arrive = () => {
    const card = fromLink();
    return show_(card || {}, !card ? 'demo' : history.state?.mine ? 'me' : 'them');
  };
  addEventListener('hashchange', arrive);
  addEventListener('popstate', () => {
    pushed = false;
    if (root.classList.contains('making')) leaveForm();
  });

  size();
  measure();
  aim(...path[0]);
  arrive().then(() => {
    root.classList.add('fonts');
    if (!window.HOLD) requestAnimationFrame(frame);
  });
  window.__card = {
    get s() {
      return { mode, got, stars: stars.map((s) => [s.x, s.y, s.a]), slots: SLOTS.length, line: LINE.length, name: CARD.name };
    },
    step,
    draw,
    show: show_,
  }; // used by the test
})();
