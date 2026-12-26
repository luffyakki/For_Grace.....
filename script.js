(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const mix = (a, b, t) => a + (b - a) * t;
const dpr = () => Math.min(devicePixelRatio || 1, 2);
function rng(seed) {
  return (a = 0, b = 1) => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a);
  };
}
function sprite(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; draw(c.getContext('2d')); return c;
}

/* ---------- petals: painted once, then reused ---------- */
const PETALS = [['#a82b5c', '#e8789d', '#ffd3df'], ['#b9426e', '#f2a0b9', '#fff0f3'], ['#8f1f4d', '#d8577f', '#f7b4c6']]
  .map(([deep, mid, pale], n) => sprite(128, 128, g => {
    const shape = () => {
      g.beginPath(); g.moveTo(64, 126);
      g.bezierCurveTo(40, 112, 3, 82, 7, 47);
      g.bezierCurveTo(10, 17, 36, 2, 56, 7);
      g.quadraticCurveTo(64, 13, 72, 7);
      g.bezierCurveTo(94, 1, 120, 19, 121, 49);
      g.bezierCurveTo(124, 84, 88, 112, 64, 126);
    };
    g.shadowColor = 'rgba(60,0,30,.35)'; g.shadowBlur = 6; shape(); g.fillStyle = mid; g.fill(); g.shadowBlur = 0;
    let f = g.createRadialGradient(64, 122, 4, 64, 80, 82);
    f.addColorStop(0, deep); f.addColorStop(.45, mid); f.addColorStop(1, pale);
    shape(); g.fillStyle = f; g.fill(); g.save(); g.clip();
    const r = rng(40 + n);
    g.lineWidth = .7; g.strokeStyle = deep;
    for (let i = -6; i <= 6; i++) {           // veins
      g.globalAlpha = r(.1, .26); g.beginPath(); g.moveTo(64, 124);
      g.quadraticCurveTo(64 + i * 6, 80, 64 + i * 9 + r(-4, 4), r(14, 42)); g.stroke();
    }
    g.globalAlpha = .5;                         // curl of light on one side, shade on the other
    f = g.createLinearGradient(0, 0, 128, 0);
    f.addColorStop(0, '#fff'); f.addColorStop(.35, 'rgba(255,255,255,0)'); f.addColorStop(.75, 'rgba(90,0,40,0)'); f.addColorStop(1, 'rgba(90,0,40,.55)');
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    g.restore(); g.globalAlpha = .55; shape(); g.strokeStyle = '#ffe9ee'; g.lineWidth = 1.2; g.stroke();
  }));

/* ---------- one blossom at "open" 0 (tight bud) to 1 (full bloom) ---------- */
function paintFlower(g, f, open) {
  const R = f.r;
  g.save(); g.rotate(f.face);
  const unfurl = clamp((open - .18) / .65);
  // sepals
  g.fillStyle = '#4a1f27';
  for (let i = 1; i < 4; i++) {
    g.save(); g.rotate(Math.PI + (i - 2) * mix(.55, 1.8, unfurl));
    g.beginPath(); g.ellipse(0, -R * .2, R * .09, R * .2, 0, 0, TAU); g.fill(); g.restore();
  }
  if (unfurl < .6) {                              // the bud
    g.globalAlpha = 1 - clamp((unfurl - .2) / .4);
    const b = R * mix(.18, .34, clamp(open / .3));
    const grad = g.createRadialGradient(-b * .35, -b * .9, b * .1, 0, -b * .5, b * 1.25);
    grad.addColorStop(0, '#eea2b8'); grad.addColorStop(.6, '#bc466f'); grad.addColorStop(1, '#6c1a3c');
    g.fillStyle = grad; g.beginPath(); g.arc(0, -b * .55, b, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,215,225,.35)'; g.lineWidth = Math.max(.6, R * .035);
    g.beginPath(); g.arc(b * .35, -b * .5, b * .7, 2.1, 4.3); g.stroke();
    g.globalAlpha = 1;
  }
  if (unfurl > 0) {
    g.scale(1, mix(1, f.tilt, unfurl));         // tilt the open face in 3D
    f.order.forEach(i => {
      const p = ease(clamp(unfurl * 1.35 - f.lag[i]));
      if (p <= 0) return;
      const from = (i - 2) * .22, to = (i * TAU / 5 + f.spin) % TAU;
      const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
      const len = R * mix(.45, 1.04, p) * f.size[i], wid = len * mix(.62, 1.03, p);
      g.save(); g.rotate(from + delta * p);
      g.globalAlpha = clamp(p * 3);
      g.drawImage(PETALS[f.tone], -wid / 2, -len, wid, len);
      g.restore();
    });
    const s = ease(clamp((open - .55) / .45));
    if (s > 0) {
      const heart = g.createRadialGradient(0, 0, 0, 0, 0, R * .34);
      heart.addColorStop(0, 'rgba(120,8,52,.95)'); heart.addColorStop(1, 'rgba(150,20,70,0)');
      g.fillStyle = heart; g.beginPath(); g.arc(0, 0, R * .34, 0, TAU); g.fill();
      g.lineCap = 'round'; g.lineWidth = Math.max(.5, R * .022);
      f.stamens.forEach(([a, l]) => {
        const x = Math.cos(a) * R * l * s, y = Math.sin(a) * R * l * s - R * .16 * s;
        g.strokeStyle = 'rgba(255,240,222,.85)';
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x * .35, y * .35 - R * .14 * s, x, y); g.stroke();
        g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, y, R * .045 * s + .3, 0, TAU); g.fill();
      });
      g.fillStyle = '#b7c56a'; g.beginPath(); g.arc(0, 0, R * .08 * s, 0, TAU); g.fill();
    }
  }
  g.restore();
}

/* ---------- branches grown from a seed ---------- */
// each root: [x, y (fraction of screen), heading in radians, length, thickness]
const PLANS = {
  gate:   { seed: 11, roots: [[-.02, .08, .14, .56, 1], [1.02, .91, 3.36, .58, .95]] },
  greet:  { seed: 27, roots: [[1.02, .05, 2.72, .56, 1.05], [-.02, .94, -.22, .50, .9]] },
  letter: { seed: 63, roots: [[-.03, .16, .1, .44, .8], [1.02, .86, 3.55, .52, .95]] },
  seal:   { seed: 85, roots: [[-.02, .06, .55, .62, .85], [1.02, .14, 2.45, .62, .85], [-.02, .96, -.55, .5, .7], [1.02, .97, 3.7, .5, .7]] }
};

function makeFlower(r, x, y, R, born, bud) {
  const size = [0, 1, 2, 3, 4].map(() => r(.86, 1.1));
  const spin = r(0, TAU);
  const order = [0, 1, 2, 3, 4].sort((a, b) => Math.cos(b * TAU / 5 + spin) - Math.cos(a * TAU / 5 + spin)).reverse(); // far petals first
  return {
    x, y, r: R * r(.72, 1.18), born, dur: r(1.8, 3.2), max: bud ? r(.08, .2) : 1,
    face: r(-.7, .7), tilt: r(.48, 1), spin, size, order, tone: Math.floor(r(0, 3)),
    lag: [0, 1, 2, 3, 4].map(() => r(0, .33)), phase: r(0, TAU), open: 0, cache: null,
    stamens: Array.from({ length: 17 }, (_, i) => [i / 17 * TAU + r(-.15, .15), r(.22, .56)])
  };
}

function makeLimb(r, x, y, heading, length, width, depth, born, R) {
  const steps = depth ? 7 : 11, pts = [[x, y]];
  let a = heading;
  for (let i = 1; i <= steps; i++) {       // plum wood grows in crooked, angular steps
    a += r(-.34, .34) + (heading - a) * .35 + (i % 3 === 0 ? r(-.28, .28) : 0);
    x += Math.cos(a) * length / steps; y += Math.sin(a) * length / steps;
    pts.push([x, y]);
  }
  const limb = { pts, width, born, dur: depth ? 1.3 : 2.4, depth, phase: r(0, TAU), kids: [], flowers: [] };
  if (depth < 2) {
    const n = depth ? 2 : 5;
    for (let k = 0; k < n; k++) {
      const at = depth ? 2 + k * 2 : 2 + Math.round(k * 1.9);
      const [px, py] = pts[at], side = (k % 2 ? 1 : -1) * r(.6, 1.15);
      const kid = makeLimb(r, px, py, heading + side, length * (depth ? r(.28, .42) : r(.26, .44)),
        width * (1 - at / steps * .75) * .62, depth + 1, born + limb.dur * at / steps, R);
      kid.at = at / steps; limb.kids.push(kid);
    }
  }
  for (let i = 2; i <= steps; i++) {
    if (r() > (depth ? .5 : .22)) continue;
    const [px, py] = pts[i];
    const count = r() > .72 ? 2 : 1;
    for (let c = 0; c < count; c++)
      limb.flowers.push(makeFlower(r, px + r(-.55, .55) * R, py + r(-.55, .55) * R, R, born + limb.dur * i / steps + r(.1, 1.1), r() < .14));
  }
  const [tx, ty] = pts[steps];
  limb.flowers.push(makeFlower(r, tx, ty, R * .8, born + limb.dur, true));
  return limb;
}

class Garden {
  constructor(scene) {
    this.scene = scene; this.name = scene.dataset.garden;
    this.cv = scene.querySelector('.garden'); this.g = this.cv.getContext('2d');
    this.t = 0; this.visible = false; this.full = this.name !== 'gate'; this.gust = 0;
  }
  build() {
    const w = this.scene.clientWidth, h = this.scene.clientHeight, k = dpr();
    this.w = w; this.h = h; this.cv.width = w * k; this.cv.height = h * k;
    const plan = PLANS[this.name], r = rng(plan.seed);
    const base = Math.min(Math.max(w, h) * .62, Math.min(w, h) * 1.05);
    const R = clamp(base * .037, 15, 40);
    const tall = h > w;                       // phones: hug the top and bottom edges
    this.limbs = plan.roots.map(([x, y, a, len, th], i) => {
      if (tall) { if (this.name === 'seal' && y < .5) len *= .72; y = y < .5 ? Math.min(y, .08) : Math.max(y, .93); a = Math.atan2(Math.sin(a) * .4, Math.cos(a)); }
      return makeLimb(r, x * w, y * h, a, len * base, th * clamp(base * .036, 12, 34), 0, i * .5, R);
    });
    this.all = [];
    const walk = l => { this.all.push(...l.flowers); l.kids.forEach(walk); };
    this.limbs.forEach(walk);
    // on the first page only a few open; the rest wait for the invitation tap
    if (this.name === 'gate') this.all.forEach((f, i) => { if (f.max === 1 && i % 4) { f.later = true; f.max = .14; } });
    if (this.name === 'gate' && this.full) this.open(this.bloomAt);
  }
  bloomAll() {
    if (this.full) return;
    this.full = true; this.bloomAt = this.t; this.open(this.bloomAt);
  }
  open(at) {
    this.all.forEach((f, i) => { if (f.later) { f.max = 1; f.later = false; f.born = at + (i % 29) * .09; f.dur = 2.6; f.from = .14; } });
  }
  restart() { this.t = 0; this.full = this.name !== 'gate'; this.build(); }

  drawWood(limb, time) {
    const g = this.g, grow = ease(clamp((this.t - limb.born) / limb.dur));
    if (grow <= 0) return;
    const [bx, by] = limb.pts[0];
    g.save(); this.sway(limb, time, bx, by);
    const n = limb.pts.length - 1, reach = grow * n, path = [];
    for (let i = 0; i <= Math.ceil(reach); i++) {
      const a = limb.pts[Math.max(0, i - 1)], b = limb.pts[i], t = i > reach ? reach - (i - 1) : 1;
      path.push(i ? [mix(a[0], b[0], t), mix(a[1], b[1], t)] : b);
    }
    const half = i => Math.max(.7, limb.width * (1 - i / n * .82) * mix(.45, 1, grow) / 2);
    const left = [], right = [];
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, s = half(i);
      left.push([p[0] + nx * s, p[1] + ny * s]); right.push([p[0] - nx * s, p[1] - ny * s]);
    });
    g.beginPath(); left.concat(right.reverse()).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
    g.fillStyle = '#2b1519'; g.strokeStyle = '#2b1519'; g.lineJoin = 'round'; g.lineWidth = 1.5; g.fill(); g.stroke();
    g.lineCap = 'round';                              // bark: lit edge and rough marks
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = left[i - 1], [x1, y1] = left[i], p = path[i], q = path[i - 1], s = half(i);
      g.strokeStyle = 'rgba(196,132,122,.55)'; g.lineWidth = Math.max(.6, s * .28);
      g.beginPath(); g.moveTo(mix(x0, q[0], .25), mix(y0, q[1], .25)); g.lineTo(mix(x1, p[0], .25), mix(y1, p[1], .25)); g.stroke();
      g.strokeStyle = 'rgba(10,3,5,.7)'; g.lineWidth = 1;
      for (let j = 1; j < 4; j++) {
        const x = mix(q[0], p[0], j / 4), y = mix(q[1], p[1], j / 4), o = ((i * 7 + j * 5) % 9 - 4) / 6 * s;
        g.beginPath(); g.moveTo(x + o, y - o); g.lineTo(x + o + s * .25, y - o + s * .4); g.stroke();
      }
      if (limb.depth < 2 && i % 3 === 0) { g.fillStyle = '#3c2024'; g.beginPath(); g.ellipse(p[0], p[1], s * 1.04, s * .72, Math.atan2(p[1] - q[1], p[0] - q[0]), 0, TAU); g.fill(); }
    }
    limb.kids.forEach(k => { if (grow >= k.at) this.drawWood(k, time); });
    g.restore();
  }
  sway(limb, time, x, y) {
    if (calm) return;
    const amp = [.006, .014, .024][limb.depth] * (1 + this.gust * 2.5);
    this.g.translate(x, y); this.g.rotate(Math.sin(time * .9 + limb.phase) * amp); this.g.translate(-x, -y);
  }
  drawBloom(limb, time, dt) {
    if (this.t < limb.born) return;
    const g = this.g, [bx, by] = limb.pts[0], k = dpr();
    g.save(); this.sway(limb, time, bx, by);
    for (const f of [...limb.flowers].sort((a, b) => a.max - b.max)) {   // buds sit behind open blooms
      const age = this.t - f.born;
      if (age <= 0) continue;
      const from = f.from || 0;
      const q = clamp(age / f.dur);
      f.open = from + (f.max - from) * q * q * (3 - 2 * q);
      g.save(); g.translate(f.x, f.y);
      if (!calm) g.rotate(Math.sin(time * 1.7 + f.phase) * .045 * (1 + this.gust * 3));
      const pop = from ? 1 : ease(clamp(age / .9));
      g.scale(pop, pop);
      if (f.open >= 1) {
        if (!f.cache) {                              // finished blooms are cached so animation stays smooth
          const s = Math.ceil(f.r * 2.8);
          f.cache = sprite(s * k, s * k, c => { c.scale(k, k); c.translate(s / 2, s / 2); paintFlower(c, f, 1); });
          f.cs = s;
        }
        g.drawImage(f.cache, -f.cs / 2, -f.cs / 2, f.cs, f.cs);
      } else paintFlower(g, f, f.open);
      g.restore();
    }
    limb.kids.forEach(c => this.drawBloom(c, time, dt));
    g.restore();
  }
  frame(time, dt) {
    this.t = calm ? 99 : this.t + dt; this.gust *= .965;
    const k = dpr();
    this.g.setTransform(k, 0, 0, k, 0, 0); this.g.clearRect(0, 0, this.w, this.h);
    this.limbs.forEach(l => this.drawWood(l, time));
    this.limbs.forEach(l => this.drawBloom(l, time, dt));
  }
}

/* ---------- falling petals ---------- */
const air = $('#petals'), ag = air.getContext('2d');
let W = 0, H = 0, drift = [];
const loose = (x, y, vx, vy, burst) => ({
  x, y, vx, vy, burst, size: 9 + Math.random() * 13, a: Math.random() * TAU, spin: (Math.random() - .5) * 2.2,
  flip: Math.random() * TAU, rate: 1.2 + Math.random() * 2.4, tone: Math.random() * 3 | 0, life: burst ? 4 : 1
});
function sizeAir() {
  const k = dpr(); W = innerWidth; H = innerHeight; air.width = W * k; air.height = H * k; ag.setTransform(k, 0, 0, k, 0, 0);
  drift = drift.filter(p => p.burst);
  if (!calm) for (let i = 0; i < clamp(W / 45, 12, 30); i++) drift.push(loose(Math.random() * W, Math.random() * H, 8 - Math.random() * 30, 24 + Math.random() * 34));
}
function shower(x, y, n) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 70 + Math.random() * 330;
    drift.push(loose(x, y, Math.cos(a) * v, Math.sin(a) * v - 120, true));
  }
}
function drawAir(time, dt) {
  ag.clearRect(0, 0, W, H);
  drift = drift.filter(p => !p.burst || (p.life > 0 && p.y < H + 30));
  for (const p of drift) {
    if (p.burst) { p.vx *= .975; p.vy = p.vy * .975 + 90 * dt; p.life -= dt; }
    p.x += (p.vx + Math.sin(time + p.flip) * 18) * dt; p.y += p.vy * dt; p.a += p.spin * dt; p.flip += p.rate * dt;
    if (!p.burst && (p.y > H + 20 || p.x < -30 || p.x > W + 30)) { p.x = Math.random() * W; p.y = -20; }
    ag.save(); ag.translate(p.x, p.y); ag.rotate(p.a); ag.scale(Math.cos(p.flip) * .8 + .2 || .2, 1);
    ag.globalAlpha = clamp(p.life) * .88;
    ag.drawImage(PETALS[p.tone], -p.size / 2, -p.size / 2, p.size, p.size);
    ag.restore();
  }
}

/* ---------- music: whatever is in the song folder ---------- */
const AUDIO = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i;
const player = new Audio();
let songs = (window.SONGS || []).filter(n => AUDIO.test(n)), track = 0, playing = false, box, boxTimer, failed = 0;
const soundBtn = $('#soundBtn');
const songUrl = n => 'song/' + encodeURIComponent(n);
// When the page is served by a web server that lists folders, read the folder directly.
if (location.protocol.startsWith('http')) {
  fetch('song/').then(r => r.ok ? r.text() : '').then(html => {
    const found = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a[href]')]
      .map(a => decodeURIComponent(a.getAttribute('href').split('?')[0].split('/').pop())).filter(n => AUDIO.test(n));
    if (found.length && !playing) songs = [...new Set(found)];
  }).catch(() => {});
}
function chime() {                                  // soft music box, used only if the folder has no song
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  box = box || new AC(); box.resume();
  const tune = [587, 740, 880, 1175, 1109, 880, 740, 988, 494, 740, 880, 988, 1319, 1175, 880, 740];
  let i = 0;
  clearInterval(boxTimer);
  boxTimer = setInterval(() => {
    const t = box.currentTime, o = box.createOscillator(), v = box.createGain();
    o.frequency.value = tune[i++ % tune.length];
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.07, t + .02); v.gain.exponentialRampToValueAtTime(.0001, t + 2);
    o.connect(v).connect(box.destination); o.start(t); o.stop(t + 2.1);
  }, 640);
}
function load() {
  if (!songs.length) return chime();
  player.src = songUrl(songs[track]); player.loop = songs.length === 1; player.volume = .85;
  player.play().catch(e => { if (e.name === 'NotAllowedError') setSound(false); });
}
function setSound(on) {
  playing = on; soundBtn.setAttribute('aria-pressed', on); soundBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  if (!on) { player.pause(); clearInterval(boxTimer); }
}
function startMusic() {
  if (playing) return;
  setSound(true);
  if (songs.length && player.src) player.play().catch(() => setSound(false)); else load();
}
player.addEventListener('playing', () => failed = 0);
player.addEventListener('ended', () => { track = (track + 1) % songs.length; load(); });
player.addEventListener('error', () => {            // unreadable file: skip it
  if (!playing) return;
  if (++failed >= songs.length) { songs = []; chime(); return; }
  track = (track + 1) % songs.length; load();
});
soundBtn.addEventListener('click', () => playing ? setSound(false) : startMusic());

/* ---------- pages ---------- */
const scroller = $('#scroller'), scenes = $$('.scene'), gardens = scenes.map(s => new Garden(s));
const nav = $('.pages');
let gliding = 0;
const stopGlide = () => { cancelAnimationFrame(gliding); scroller.style.scrollSnapType = ''; };
function go(i) {
  stopGlide();
  const from = scroller.scrollTop, dist = scenes[i].offsetTop - from;
  if (calm || !dist) { scroller.scrollTop = from + dist; return; }
  scroller.style.scrollSnapType = 'none';
  let start;
  gliding = requestAnimationFrame(function step(now) {
    start = start || now;
    const q = clamp((now - start) / 1300);
    scroller.scrollTop = from + dist * (q < .5 ? 4 * q * q * q : 1 - Math.pow(2 - 2 * q, 3) / 2);
    if (q < 1) gliding = requestAnimationFrame(step); else scroller.style.scrollSnapType = '';
  });
}
['wheel', 'touchstart'].forEach(n => scroller.addEventListener(n, stopGlide, { passive: true }));
scenes.forEach((s, i) => {
  const b = document.createElement('button'); b.type = 'button';
  b.setAttribute('aria-label', s.getAttribute('aria-label')); b.onclick = () => go(i); nav.append(b);
  const next = s.querySelector('.next'); if (next) next.onclick = () => go(i + 1);
});
const near = new IntersectionObserver(es => es.forEach(e => gardens[scenes.indexOf(e.target)].visible = e.isIntersecting), { root: scroller, threshold: .02 });
const shown = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('seen');
  [...nav.children].forEach((b, i) => b.classList.toggle('on', scenes[i] === e.target));
}), { root: scroller, threshold: .55 });
scenes.forEach(s => { near.observe(s); shown.observe(s); });

const full = () => document.fullscreenElement || document.webkitFullscreenElement;
function enterFull() {
  const el = document.documentElement, ask = el.requestFullscreen || el.webkitRequestFullscreen;
  if (ask && !full()) Promise.resolve(ask.call(el)).catch(() => {});
}
const fullBtn = $('#fullBtn');
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) fullBtn.hidden = true, fullBtn.style.display = 'none';
fullBtn.onclick = () => full() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : enterFull();

const beginBtn = $('#beginBtn');
beginBtn.onclick = () => {
  if (beginBtn.classList.contains('arrow')) return go(1);
  beginBtn.classList.add('arrow'); beginBtn.setAttribute('aria-label', 'Go to the next page');
  startMusic(); enterFull();   // music first: fullscreen can use up the tap
  const b = beginBtn.getBoundingClientRect();
  shower(b.left + b.width / 2, b.top + b.height / 2, 46);
  gardens[0].bloomAll(); gardens[0].gust = 1;
  document.body.classList.remove('locked');
};

const sealScene = $('.s-seal');
let lift;
$('#waxBtn').onclick = () => {
  if (sealScene.classList.contains('opened')) return;
  startMusic();
  sealScene.classList.add('opened'); gardens[3].gust = 1;
  lift = setTimeout(() => {
    sealScene.classList.add('lifted');
    shower(W / 2, H * .42, 90);
  }, calm ? 0 : 1800);
};
$('#againBtn').onclick = () => {
  clearTimeout(lift);
  go(0);
  setTimeout(() => {
    sealScene.classList.remove('opened', 'lifted');
    scenes.slice(1).forEach(s => s.classList.remove('seen'));
    gardens.forEach(g => g.restart());
    beginBtn.classList.remove('arrow'); beginBtn.setAttribute('aria-label', 'Open your invitation');
    document.body.classList.add('locked');
  }, calm ? 50 : 1400);
};

// tapping anywhere on the flowers shakes a few petals loose
scroller.addEventListener('pointerdown', e => {
  if (e.target.closest('button,.paper,.blessing')) return;
  shower(e.clientX, e.clientY, 8);
  gardens.forEach(g => { if (g.visible) g.gust = .8; });
});

let resizeWait;
addEventListener('resize', () => {
  clearTimeout(resizeWait);
  resizeWait = setTimeout(() => {
    sizeAir(); Scene3D.resize();
    gardens.forEach(g => {
      if (g.scene.clientWidth === g.w && Math.abs(g.scene.clientHeight - g.h) < 2) return;
      g.build();
    });
    const i = [...nav.children].findIndex(b => b.classList.contains('on'));
    if (i > 0) scroller.scrollTop = scenes[i].offsetTop;
  }, 150);
});

Scene3D.init($('.depth'), PETALS, calm);
sizeAir();
gardens.forEach(g => g.build());
let last = performance.now();
(function tick(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  gardens.forEach(g => { if (g.visible) g.frame(now / 1000, dt); });
  if (gardens[0].visible) Scene3D.frame(now / 1000, dt);
  drawAir(now / 1000, dt);
  requestAnimationFrame(tick);
})(last);
})();
