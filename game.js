(() => {
const $ = s => document.querySelector(s);
const cv = $('#game'), ctx = cv.getContext('2d');
ctx.setTransform(.5, 0, 0, .5, 0, 0);
const W = 800, H = 360, GY = 300;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const C = { '--ink': '#e9e4d4', '--bg': '#100c18', '--muted': '#6b6480', '--acc': '#d23a3a', '--hit': '#f2c230' };

const WEAPONS = {
  fist:   { n: 'Tinju', base: 4, reach: 44, sp: .8, ty: 't', kind: 'fist', len: 0, col: '#e9e4d4', fx: 'fist' },
  sword:  { n: 'Pedang', base: 6, reach: 72, sp: 1, kind: 'blade', len: 38, col: '#cfd8e0', fx: 'sword' },
  spear:  { n: 'Tombak', base: 5, reach: 112, sp: 1.15, ty: 't', kind: 'spear', len: 72, col: '#9fd6e8', fx: 'spear' },
  hammer: { n: 'Palu', base: 9, reach: 66, sp: 1.5, kind: 'head', len: 36, col: '#c98c4a', fx: 'hammer' },
  axe:    { n: 'Kapak', base: 8, reach: 64, sp: 1.25, kind: 'head', len: 34, col: '#d95a5a', fx: 'axe', hd: 7 },
  dagger: { n: 'Belati', base: 3.5, reach: 40, sp: .6, ty: 't', kind: 'blade', len: 16, col: '#7dff9a', fx: 'dagger' },
  whip:   { n: 'Cambuk', base: 4.5, reach: 120, sp: .95, kind: 'blade', len: 80, col: '#d77aff', fx: 'whip', lw: 2 },
  staff:  { n: 'Tongkat Petir', base: 7, reach: 92, sp: 1.1, kind: 'staff', len: 50, col: '#6fa8ff', fx: 'staff' },
  scythe: { n: 'Sabit', base: 9, reach: 86, sp: 1.35, kind: 'scythe', len: 50, col: '#b48cff', fx: 'scythe' },
  katana: { n: 'Katana', base: 7.5, reach: 84, sp: .85, kind: 'blade', len: 48, col: '#ffffff', fx: 'katana', lw: 2 },
  holy:   { n: 'Pedang Api', base: 11, reach: 92, sp: .95, kind: 'blade', len: 52, col: '#ff9a2a', fx: 'holy' }
};
const WK = Object.keys(WEAPONS);
const FX = {
  fist: { c: ['#fff', '#aaa'], n: 6 }, sword: { c: ['#ffe27a', '#fff'], n: 9 }, spear: { c: ['#7ae8ff', '#fff'], n: 8, sh: 'ln' },
  hammer: { c: ['#ff9a3c', '#ffd27a'], n: 12, ring: 1 }, axe: { c: ['#ff4d4d', '#a01010'], n: 10 }, dagger: { c: ['#7dff9a', '#fff'], n: 6, sh: 'ln' },
  whip: { c: ['#d77aff', '#fff'], n: 8, sh: 'ln' }, staff: { c: ['#6fa8ff', '#fff'], n: 8, sh: 'zig' }, scythe: { c: ['#9b59ff', '#4a2a88'], n: 10 },
  katana: { c: ['#fff', '#99eeff'], n: 5, sh: 'ln', slash: 1 }, holy: { c: ['#ff7a1a', '#ffd23a', '#ff3a1a'], n: 14, up: 1 },
  bug: { c: ['#8fd14f', '#d6ff7a'], n: 6 }, boss: { c: ['#ff3a3a', '#ffd23a'], n: 10 }, blk: { c: ['#8a8aa0'], n: 4 }
};
const MOVES = {
  L1: { n: '', s: 4, a: 4, r: 9, d: 1, k: 3, st: 14 }, L2: { n: '', s: 4, a: 4, r: 9, d: 1, k: 3, st: 14 },
  L3: { n: 'Finisher', s: 6, a: 4, r: 18, d: 1.7, k: 10, st: 24 }, H: { n: 'Kuat', s: 14, a: 5, r: 18, d: 2.3, k: 8, st: 22 },
  S: { n: 'Smash!', s: 8, a: 5, r: 22, d: 2.9, k: 13, st: 30 }, F: { n: 'Follow-up', s: 3, a: 3, r: 10, d: 1.2, k: 4, st: 16 }
};
const NEXT = { L1: { L: 'L2', H: 'H' }, L2: { L: 'L3', H: 'S' }, H: { L: 'F' }, F: { L: 'L3', H: 'S' } };
const ACTS = { left: 'Kiri', right: 'Kanan', jump: 'Lompat', light: 'Serang', heavy: 'Serang kuat', block: 'Tahan', weapon: 'Ganti senjata' };
const DEF = { keys: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', light: 'KeyJ', heavy: 'KeyK', block: 'KeyL', weapon: 'KeyE' }, weapon: 'fist', diff: 1, swap: false, size: 1, vib: true, snd: true, best: 0 };
const DIFF = [{ n: 'Mudah', hp: .75, dm: .7 }, { n: 'Normal', hp: 1, dm: 1 }, { n: 'Sulit', hp: 1.3, dm: 1.3 }];
const STAGES = [
  ['Hutan Gelap', '#0d1a14', '#1a2a1c', '#c9d6a0', 0, ['kumbang'], '#5a7a2a'],
  ['Gua Berlendir', '#0b0b16', '#1d1b2a', '#8a86b0', 1, ['kumbang', 'kelelawar'], '#6a5a9a'],
  ['Rawa Beracun', '#10190f', '#233319', '#d6e07a', 0, ['slime', 'tawon'], '#7ab040'],
  ['Pemakaman Tua', '#120d1a', '#251a2e', '#e6e6f0', 2, ['kelelawar', 'kumbang'], '#8a6ab0'],
  ['Kastil Drakula', '#1a0b14', '#2a1420', '#e04040', 3, ['kelelawar', 'tawon'], '#a03050'],
  ['Tebing Batu', '#14110d', '#2d2418', '#e0c090', 4, ['kumbang', 'slime'], '#a08050'],
  ['Lembah Lava', '#220a08', '#3a1410', '#ff7a30', 4, ['tawon', 'slime'], '#e0602a'],
  ['Kota Hancur', '#08121c', '#16202c', '#a0d0ff', 3, ['tawon', 'kumbang'], '#4a90b0'],
  ['Gerbang Maut', '#0c0c10', '#1c1c24', '#d0d0d0', 2, ['kelelawar', 'slime'], '#9090a8'],
  ['Neraka', '#2a0606', '#40100c', '#ff3030', 4, ['kelelawar', 'tawon', 'kumbang'], '#e03030']
].map(a => ({ n: a[0], sky: a[1], gr: a[2], mo: a[3], deco: a[4], mk: a[5], mc: a[6] }));
const BOSS = [
  { n: 'Goblin Raja', hp: 90, b: 3.5, rc: 52, sc: 1.3, spd: 2.2, col: '#4a9a3a', dk: '#2c5a24', eye: '#ffee00', f: 'ear crown fang', wp: 'club', blk: .25 },
  { n: 'Laba-laba Raksasa', hp: 115, b: 4, rc: 60, sc: 1.4, spd: 2.7, col: '#3a2a4a', dk: '#6a3a7a', eye: '#ff3333', f: 'spider', sh: [220, '#d8d8e8', 6, 5], blk: .2 },
  { n: 'Troll Rawa', hp: 170, b: 5, rc: 66, sc: 1.7, spd: 1.8, col: '#6a8a4a', dk: '#3e5a2a', eye: '#ffd23a', f: 'fang', wp: 'club', blk: .3 },
  { n: 'Kerangka Raja', hp: 150, b: 4.5, rc: 74, sc: 1.45, spd: 2.6, col: '#e6e0c8', dk: '#bdb69a', eye: '#ff3333', f: 'skull ribs crown', wp: 'blade', sh: [200, '#e6e0c8', 7, 6], blk: .4 },
  { n: 'Drakula', hp: 190, b: 5, rc: 58, sc: 1.4, spd: 3.3, col: '#d8c8d0', dk: '#701020', eye: '#ff2222', f: 'fang wing collar', blk: .5 },
  { n: 'Golem Batu', hp: 300, b: 6.5, rc: 68, sc: 1.9, spd: 1.5, col: '#7a7a80', dk: '#55555c', eye: '#ff8a00', f: 'stone', blk: .55 },
  { n: 'Naga Api', hp: 270, b: 6, rc: 82, sc: 1.9, spd: 2.3, col: '#c0392b', dk: '#7a1c14', eye: '#ffd23a', f: 'horn wing tail fang', sh: [160, '#ff7a1a', 10, 7], blk: .35 },
  { n: 'Kaiju Gojira', hp: 400, b: 7.5, rc: 92, sc: 2.4, spd: 1.9, col: '#3f6b5a', dk: '#264238', eye: '#ff4040', f: 'fin tail fang', sh: [170, '#7ae8ff', 12, 9], blk: .4 },
  { n: 'Malaikat Maut', hp: 330, b: 6.5, rc: 94, sc: 1.8, spd: 3.5, col: '#15101c', dk: '#2a1f3a', eye: '#ff3333', f: 'hood', wp: 'scythe', blk: .55 },
  { n: 'Iblis Satan', hp: 540, b: 8, rc: 96, sc: 2.1, spd: 2.8, col: '#b01818', dk: '#5a0a0a', eye: '#ffe000', f: 'horn wing tail fang flame', wp: 'trident', sh: [140, '#ff5a1a', 11, 8], blk: .55 }
];

let cfg = JSON.parse(JSON.stringify(DEF));
try { const s = JSON.parse(localStorage.getItem('stickman-adventure') || '{}'); cfg = { ...cfg, ...s, keys: { ...cfg.keys, ...(s.keys || {}) } }; } catch (e) {}
const save = () => { try { localStorage.setItem('stickman-adventure', JSON.stringify(cfg)); } catch (e) {} };
const UW = () => WK.slice(0, cfg.best + 1);
if (!UW().includes(cfg.weapon)) cfg.weapon = 'fist';

// ---------- input ----------
const held = { left: 0, right: 0, block: 0 }, pulse = {};
function press(a, down) {
  if (a in held) held[a] = down ? 1 : 0; else if (down) pulse[a] = 1;
}
const alias = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block' };
const keyAct = c => Object.keys(cfg.keys).find(a => cfg.keys[a] === c) || alias[c];
let rebinding = null;
addEventListener('keydown', e => {
  if (rebinding) {
    e.preventDefault();
    if (e.code !== 'Escape') {
      const old = Object.keys(cfg.keys).find(a => cfg.keys[a] === e.code);
      if (old) cfg.keys[old] = cfg.keys[rebinding];
      cfg.keys[rebinding] = e.code; save();
    }
    rebinding = null; renderPanel(); return;
  }
  if (e.code === 'Escape') { togglePanel(); return; }
  const a = keyAct(e.code);
  if (a) { e.preventDefault(); if (!e.repeat) press(a, true); }
});
addEventListener('keyup', e => { const a = keyAct(e.code); if (a) press(a, false); });
document.querySelectorAll('[data-act]').forEach(b => {
  const a = b.dataset.act;
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('on'); press(a, true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { b.classList.remove('on'); press(a, false); }));
});
addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', () => { if (state !== 'play') pulse.light = 1; });

// ---------- game state ----------
let p, enemies = [], boss = null, proj = [], items = [], sparks = [], texts = [], banner = null, stars = [];
let state = 'title', stage = 1, S = STAGES[0], phase = 'x', toSpawn = 0, spT = 0, maxA = 2, koT = 0, hitstop = 0, shake = 0, flash = 0, fr = 0, paused = false, panelOpen = false;
const mk = (x, face, wk, kind) => ({ x, y: GY, vy: 0, vx: 0, face, hp: 100, mhp: 100, dhp: 100, wk, kind, st: 'idle', mv: null, t: 0, s: 0, a: 0, r: 0, hl: [], stun: 0, inv: 0, block: false, dir: 0, combo: 0, comboT: 0, flash: 0, buf: null, anim: 0, aid: 0, seen: 0, cd: 30, plan: null, pi: 0, aiBlock: 0, spd: 3.2, dm: 1, sc: 1, fly: false, ph: Math.random() * 6 });
const wp = f => f.W || WEAPONS[f.wk];
p = mk(200, 1, cfg.weapon, 'p');

// ---------- audio (8-bit) ----------
let AC = null, step = 0;
function initAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); }
addEventListener('pointerdown', initAudio); addEventListener('keydown', initAudio);
function tone(f, d, ty, v, sl) {
  if (!AC || cfg.snd === false) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = ty; o.frequency.setValueAtTime(f, t); if (sl) o.frequency.exponentialRampToValueAtTime(Math.max(30, sl), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
}
const SFX = {
  hit: () => tone(180, .09, 'square', .1, 50), swing: () => tone(420, .06, 'triangle', .04, 200), boom: () => tone(90, .4, 'sawtooth', .12, 30),
  die: () => tone(320, .22, 'square', .09, 50), shot: () => tone(520, .2, 'sawtooth', .05, 110),
  pick: () => { tone(660, .08, 'square', .06); setTimeout(() => tone(880, .1, 'square', .06), 70); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .18, 'square', .07), i * 120))
};
const sfx = k => SFX[k] && SFX[k]();
const BASS = [55, 0, 55, 0, 65, 0, 55, 0, 49, 0, 49, 0, 58, 0, 52, 0], ARP = [220, 262, 247, 294, 220, 330, 247, 262];
setInterval(() => {
  if (!AC || cfg.snd === false || paused) return;
  step++; const i = step % 16, m = Math.pow(2, ((stage * 2) % 7) / 12), bs = phase === 'boss';
  if (BASS[i]) tone(BASS[i] * m * (bs ? 1.12 : 1), .14, 'triangle', .08);
  if (i % 2 === 0 || bs) tone(ARP[(i >> 1) % 8] * m * (bs ? 1.5 : 1), .08, 'square', .02);
  if (Math.random() < .05) tone(1100 + Math.random() * 500, .35, 'sine', .01, 800);
}, 150);

// ---------- combat ----------
function fx(x, y, k, dir) {
  const d = FX[k] || FX.fist;
  for (let i = 0; i < d.n && sparks.length < 90; i++) {
    const a = Math.cos((Math.random() - .5) * 2.2);
    sparks.push({ x, y, vx: dir * (1 + Math.random() * 5) * a + (Math.random() - .5) * 2, vy: d.up ? -2 - Math.random() * 4 : (Math.random() - .8) * 6, l: 14 + (Math.random() * 8 | 0), c: d.c[i % d.c.length], sh: d.sh || 'sq', g: d.up ? .05 : .35 });
  }
  if (d.ring) sparks.push({ x, y, vx: 0, vy: 0, l: 12, c: d.c[0], sh: 'ring', r: 4, g: 0 });
  if (d.slash) sparks.push({ x, y, vx: 0, vy: 0, l: 7, c: '#fff', sh: 'slash', g: 0, dir });
}
function startAtk(f, mv) {
  const w = wp(f), M = MOVES[mv];
  f.mv = mv; f.t = 0; f.s = Math.ceil(M.s * w.sp); f.a = M.a; f.r = Math.ceil(M.r * w.sp);
  f.hl = []; f.st = 'atk'; f.buf = null; f.block = false; f.aid++; if (f.kind === 'p') sfx('swing');
}
function tryHit(f, o) {
  if (f.hl.includes(o) || o.inv > 0) return;
  const w = wp(f), M = MOVES[f.mv], reach = w.reach * (f.mv === 'H' || f.mv === 'S' ? 1.1 : 1), dx = (o.x - f.x) * f.face;
  if (dx < -10 - o.sc * 8 || dx > reach + 12 + o.sc * 8 || Math.abs(o.y - f.y) > 60) return;
  f.hl.push(o);
  const hx = f.x + f.face * Math.min(dx, reach), hy = o.y - 40 * o.sc;
  if (o.block && o.stun <= 0 && o.face !== f.face) { o.hp -= w.base * M.d * .1 * f.dm; o.vx = f.face * 4; fx(hx, hy, 'blk', f.face); hitstop = 2; sfx('hit'); return; }
  o.hp = Math.max(0, o.hp - w.base * M.d * f.dm * Math.max(.5, 1 - .06 * f.combo));
  o.flash = 10; f.combo++; f.comboT = 70;
  const bs = o.kind === 'b';
  if (!(bs && o.st === 'atk' && Math.random() < .5)) {
    o.stun = Math.ceil(M.st * (bs ? .45 : 1)); o.st = 'stun'; o.mv = null; o.block = false; o.plan = null;
    o.vx = f.face * M.k * (bs ? .4 : 1); if (M.k >= 10 && !o.fly && !bs) o.vy = -7;
  }
  if (o.kind === 'p') { o.inv = M.st + 28; if (cfg.vib && navigator.vibrate) navigator.vibrate(M.k > 8 ? 40 : 18); }
  hitstop = M.k > 8 ? 7 : 4; shake = M.k > 8 ? 8 : 3;
  fx(hx, hy, w.fx, f.face); sfx('hit');
  if (M.n && f.mv !== 'H' && f.kind === 'p') texts.push({ x: f.x, y: f.y - 90, t: 45, s: M.n });
}
function stepF(f, o, i) {
  f.anim++; if (f.flash > 0) f.flash--; if (f.inv > 0) f.inv--;
  if (f.comboT > 0 && --f.comboT === 0) f.combo = 0;
  if (f.fly) { f.y = GY - 42 + Math.sin(f.anim * .08 + f.ph) * 10; f.vy = 0; } else { f.vy += .7; f.y += f.vy; if (f.y >= GY) { f.y = GY; f.vy = 0; } }
  f.x = clamp(f.x + f.vx, 30, W - 30); f.vx *= .82; if (Math.abs(f.vx) < .1) f.vx = 0;
  if (f.stun > 0) { f.stun--; f.st = f.stun ? 'stun' : 'idle'; f.block = false; f.dir = 0; return; }
  if (f.st !== 'atk') f.face = o.x >= f.x ? 1 : -1;
  if (f.st === 'atk') {
    f.t++; f.dir = 0;
    if (i.light) f.buf = 'L'; if (i.heavy) f.buf = 'H';
    if (f.t > f.s && f.t <= f.s + f.a) for (const t of f.kind === 'p' ? enemies : [p]) tryHit(f, t);
    if (f.t > f.s + f.a && f.buf) { const nx = NEXT[f.mv] && NEXT[f.mv][f.buf]; if (nx) { startAtk(f, nx); return; } }
    if (f.t >= f.s + f.a + f.r) { f.st = 'idle'; f.mv = null; }
    return;
  }
  if (i.weapon && f.kind === 'p') { const u = UW(); f.wk = u[(u.indexOf(f.wk) + 1) % u.length]; cfg.weapon = f.wk; save(); updateWbtn(); }
  f.block = !!i.block && f.y >= GY && !f.fly;
  f.dir = 0; if (!f.block) { f.dir = (i.right ? 1 : 0) - (i.left ? 1 : 0); f.x = clamp(f.x + f.dir * f.spd, 30, W - 30); }
  if (i.jump && f.y >= GY && !f.fly) f.vy = -12.5;
  if (i.light) startAtk(f, 'L1'); else if (i.heavy) startAtk(f, 'H');
}
const PL = [['L', 'L', 'L'], ['L', 'L', 'H'], ['H', 'L'], ['H'], ['L', 'H']];
function ai(f, o) {
  const i = {}, w = f.W, dist = Math.abs(o.x - f.x), rng = w.reach * .85, bs = f.kind === 'b';
  f.cd--;
  if (f.st === 'atk') { if (f.plan && f.pi < f.plan.length && f.t > f.s + f.a && Math.random() < .5) i[f.plan[f.pi++] === 'L' ? 'light' : 'heavy'] = 1; return i; }
  f.plan = null;
  if (o.aid !== f.seen) { f.seen = o.aid; if (o.st === 'atk' && dist < WEAPONS[o.wk].reach + 30 && Math.random() < (bs ? f.d.blk : .06)) f.aiBlock = 22; }
  if (f.aiBlock > 0) { f.aiBlock--; i.block = 1; return i; }
  if (dist > rng) i[o.x > f.x ? 'right' : 'left'] = 1; else if (dist < rng * .4 && Math.random() < .05) i[o.x > f.x ? 'left' : 'right'] = 1;
  if (dist <= rng + 6 && f.cd <= 0 && Math.random() < .12 + .012 * stage) {
    f.plan = bs ? (stage < 4 ? [['L'], ['L', 'L'], ['H']][Math.random() * 3 | 0] : PL[Math.random() * 5 | 0]) : ['L'];
    f.pi = 1; i[f.plan[0] === 'L' ? 'light' : 'heavy'] = 1;
    f.cd = (bs ? Math.max(14, 46 - 3 * stage) : Math.max(20, 60 - 3 * stage)) + Math.random() * 25;
  }
  return i;
}
function spawnMin() {
  const k = S.mk[Math.random() * S.mk.length | 0], dd = DIFF[cfg.diff], fly = k === 'tawon' || k === 'kelelawar';
  const e = mk(p.x < W / 2 ? W - 50 : 50, 1, 'fist', 'm');
  e.k = k; e.fly = fly; e.mhp = e.hp = e.dhp = (k === 'slime' ? 14 : 9) * (1 + .28 * stage) * dd.hp;
  e.spd = ((fly ? 1.9 : 1.3) + .08 * stage) * (k === 'slime' ? .6 : 1); e.dm = (1 + .18 * stage) * dd.dm;
  e.W = { base: 2.2, reach: 28, sp: 1.1, ty: 't', len: 0, fx: 'bug' }; enemies.push(e);
}
function spawnBoss() {
  const d = BOSS[stage - 1], dd = DIFF[cfg.diff], e = mk(p.x < W / 2 ? W - 90 : 90, -1, 'fist', 'b');
  e.d = d; e.mhp = e.hp = e.dhp = d.hp * dd.hp; e.spd = d.spd; e.dm = dd.dm; e.sc = d.sc; e.shT = 0;
  e.W = { base: d.b, reach: d.rc, sp: 1, ty: 's', len: 0, fx: 'boss' }; boss = e; enemies.push(e);
}
function die(e) {
  const bs = e.kind === 'b', c = bs ? e.d.col : S.mc;
  for (let i = 0; i < (bs ? 40 : 12); i++) sparks.push({ x: e.x + (Math.random() - .5) * 20 * e.sc, y: e.y - Math.random() * 50 * e.sc, vx: (Math.random() - .5) * 8, vy: -Math.random() * 7, l: 30, c: i % 3 ? c : '#fff', sh: 'sq', g: .3 });
  hitstop = bs ? 24 : 3; shake = bs ? 16 : 4; sfx('die');
  if (!bs && Math.random() < .3) items.push({ x: e.x, t: 600 });
}
function beginStage(n) {
  stage = n; S = STAGES[n - 1]; const first = n > cfg.best; cfg.best = Math.max(cfg.best, n);
  if (first) cfg.weapon = WK[n]; save();
  p = mk(200, 1, cfg.weapon, 'p'); enemies = []; proj = []; items = []; sparks = []; texts = []; boss = null;
  toSpawn = 3 + n; maxA = 2 + Math.floor(n / 3); spT = 60; phase = 'min'; state = 'play'; koT = 0;
  banner = { s: first ? 'Senjata baru: ' + WEAPONS[WK[n]].n : 'Stage ' + n, t: 150 };
  let sd = n * 9301 + 49297; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  stars = Array.from({ length: 40 }, () => [r() * W | 0, r() * 150 | 0, 2 + (r() * 2 | 0)]);
  updateWbtn();
}
function play(P) {
  const near = enemies.reduce((m, e) => !m || Math.abs(e.x - p.x) < Math.abs(m.x - p.x) ? e : m, null) || { x: p.x + p.face * 99 };
  stepF(p, near, P); enemies.forEach(e => stepF(e, p, ai(e, p)));
  if (phase === 'min') {
    if (toSpawn > 0 && enemies.length < maxA && --spT <= 0) { spawnMin(); toSpawn--; spT = Math.max(25, 80 - 4 * stage); }
    else if (toSpawn === 0 && !enemies.length) { phase = 'boss'; spawnBoss(); banner = { s: BOSS[stage - 1].n, t: 150, big: 1 }; shake = 12; sfx('boom'); }
  }
  if (boss && boss.hp > 0 && boss.d.sh && boss.st === 'idle' && boss.stun <= 0) {
    const [ev, c, s, sp] = boss.d.sh;
    if (++boss.shT >= ev && Math.abs(boss.x - p.x) > 140) { boss.shT = 0; proj.push({ x: boss.x + boss.face * 40 * boss.sc, y: GY - 30 - Math.random() * 20, vx: boss.face * sp, s, c, l: 150, d: boss.W.base * 1.6 * DIFF[cfg.diff].dm }); sfx('shot'); }
  }
  proj.forEach(q => {
    q.x += q.vx; q.l--;
    if (p.inv <= 0 && p.stun <= 0 && Math.abs(q.x - p.x) < 12 + q.s && Math.abs(q.y - (p.y - 34)) < 36) {
      q.l = 0; const dr = Math.sign(q.vx), bl = p.block && p.face === -dr;
      p.hp = Math.max(0, p.hp - q.d * (bl ? .12 : 1));
      if (!bl) { p.stun = 14; p.st = 'stun'; p.mv = null; p.inv = 42; p.vx = dr * 5; p.flash = 10; shake = 6; if (cfg.vib && navigator.vibrate) navigator.vibrate(30); }
      fx(p.x, p.y - 34, bl ? 'blk' : 'boss', dr); sfx('hit');
    }
  });
  proj = proj.filter(q => q.l > 0 && q.x > -20 && q.x < W + 20);
  items = items.filter(it => { it.t--; if (Math.abs(it.x - p.x) < 22 && p.y >= GY - 10) { p.hp = Math.min(p.mhp, p.hp + 14); sfx('pick'); return false; } return it.t > 0; });
  enemies = enemies.filter(e => { if (e.hp > 0) return true; die(e); return false; });
  for (const e of enemies) { const r = 14 + 12 * e.sc, g = Math.abs(p.x - e.x); if (!e.fly && g < r && p.y >= GY - 5) { const m = (r - g) / 2 + .1, s = p.x <= e.x ? 1 : -1; p.x = clamp(p.x - s * m, 30, W - 30); e.x = clamp(e.x + s * m, 30, W - 30); } }
  if (p.hp <= 0) { state = 'over'; koT = 0; p.stun = 9999; p.st = 'stun'; sfx('boom'); }
  else if (phase === 'boss' && !enemies.length) { state = stage >= 10 ? 'win' : 'clear'; koT = 0; sfx('win'); }
}
function update() {
  if (hitstop > 0) { hitstop--; return; }
  fr++;
  const P = { left: held.left, right: held.right, block: held.block, jump: pulse.jump, light: pulse.light, heavy: pulse.heavy, weapon: pulse.weapon };
  for (const k in pulse) delete pulse[k];
  const go = P.light || P.heavy || P.jump;
  if (banner && --banner.t <= 0) banner = null;
  if (state === 'title') { if (go) beginStage(Math.max(1, cfg.best)); }
  else if (state === 'play') play(P);
  else { koT++; stepF(p, { x: p.x + p.face * 99 }, {}); if (go && koT > 45) beginStage(state === 'clear' ? stage + 1 : state === 'over' ? stage : 1); }
  p.dhp += (p.hp - p.dhp) * .08; if (boss) boss.dhp += (boss.hp - boss.dhp) * .08;
  sparks.forEach(s => { s.x += s.vx; s.y += s.vy; s.vy += s.g; s.l--; if (s.r) s.r += 3; });
  sparks = sparks.filter(s => s.l > 0); if (sparks.length > 140) sparks.length = 140;
  texts.forEach(t => { t.y -= .6; t.t--; }); texts = texts.filter(t => t.t > 0);
  if (shake > 0) shake *= .8; if (flash > 0) flash--; else if (Math.random() < .0015 && state === 'play') flash = 12;
}

// ---------- draw ----------
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function L(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function T(s, x, y, sz, c) { ctx.font = '700 ' + sz + 'px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(s, x + 2, y + 2); ctx.fillStyle = c || C['--ink']; ctx.fillText(s, x, y); }
function pose(f, w) {
  let ang = -.8, ox = 0, ext = 20;
  if (f.block) ang = -1.3;
  else if (f.st === 'atk') {
    const { s, a, r, t } = f, hv = f.mv === 'H' || f.mv === 'S', wd = hv ? -2.7 : -2.1;
    if (w.ty !== 't') ang = t <= s ? lerp(-.8, wd, t / s) : t <= s + a ? lerp(wd, .9, (t - s) / a) : lerp(.9, -.8, Math.min(1, (t - s - a) / r));
    else {
      if (t <= s) { ang = lerp(-.8, -.05, t / s); ox = lerp(0, -12, t / s); } else if (t <= s + a) { ang = -.05; ox = lerp(-12, 16, (t - s) / a); }
      else { const q = Math.min(1, (t - s - a) / r); ang = lerp(-.05, -.8, q); ox = lerp(16, 0, q); }
      if (!w.len && t > s && t <= s + a) ext = 28;
    }
  }
  return { ang, ox, ext };
}
function drawP(f) {
  if (f.inv > 0 && f.anim % 4 < 2) return;
  const w = wp(f), fl = f.flash > 0 && f.flash % 4 < 2, col = fl ? C['--hit'] : C['--ink'];
  ctx.globalAlpha = .3; R(f.x - 18, GY + 2, 36, 5, '#000'); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.face, 1); ctx.rotate(f.st === 'stun' ? -.35 : f.st === 'atk' ? .12 : 0);
  ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const air = f.y < GY - 1, wide = f.st === 'atk' || f.block; let l1, l2;
  if (air) { l1 = [10, -8]; l2 = [-8, -4]; } else if (wide) { l1 = [14, 0]; l2 = [-12, 0]; } else if (f.dir) { const s = Math.sin(f.anim * .35) * 13; l1 = [s, 0]; l2 = [-s, 0]; } else { l1 = [5, 0]; l2 = [-5, 0]; }
  L(0, -24, l1[0], l1[1]); L(0, -24, l2[0], l2[1]); L(0, -46, 0, -24); ctx.beginPath(); ctx.arc(0, -55, 8, 0, 7); ctx.stroke();
  if (f.block) L(0, -40, 14, -52); else L(0, -40, -9, -27);
  const z = pose(f, w), cs = Math.cos(z.ang), sn = Math.sin(z.ang), hx = cs * z.ext + z.ox, hy = -40 + sn * z.ext;
  L(0, -40, hx, hy);
  const ex = hx + cs * w.len, ey = hy + sn * w.len, wc = fl ? col : w.col;
  ctx.strokeStyle = ctx.fillStyle = wc;
  switch (w.kind) {
    case 'fist': ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, 7); ctx.fill(); break;
    case 'spear': ctx.lineWidth = 3; L(hx - cs * 14, hy - sn * 14, ex, ey); ctx.beginPath(); ctx.moveTo(ex + cs * 11, ey + sn * 11); ctx.lineTo(ex - sn * 4, ey + cs * 4); ctx.lineTo(ex + sn * 4, ey - cs * 4); ctx.fill(); break;
    case 'head': ctx.lineWidth = 3; L(hx, hy, ex, ey); ctx.lineWidth = w.hd || 9; ctx.lineCap = 'butt'; L(ex + sn * 8, ey - cs * 8, ex - sn * 8, ey + cs * 8); break;
    case 'scythe': ctx.lineWidth = 3; L(hx, hy, ex, ey); ctx.lineWidth = 4; L(ex, ey, ex + Math.cos(z.ang + 1.9) * 22, ey + Math.sin(z.ang + 1.9) * 22); break;
    case 'staff': ctx.lineWidth = 3; L(hx, hy, ex, ey); R(ex - 5, ey - 5, 10, 10, Math.random() < .3 ? '#fff' : wc); break;
    default: ctx.lineWidth = w.lw || 3; L(hx, hy, ex, ey); if (w.len > 20) L(hx + sn * 6, hy - cs * 6, hx - sn * 6, hy + cs * 6);
      if (w.fx === 'holy') R(ex + Math.random() * 6 - 3, ey - 4 - Math.random() * 5, 3, 3, '#ffd23a');
  }
  ctx.restore();
}
function drawMin(f) {
  const fl = f.flash > 0 && f.flash % 4 < 2, c = fl ? C['--hit'] : S.mc, t = f.anim, k = f.k;
  if (f.st === 'atk' && f.t > f.s && f.t <= f.s + f.a) ctx.translate(10, 0);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  if (k === 'kumbang') { const m = Math.sin(t * .4) * 3; R(-11, -14, 22, 11, c); R(-11, -14, 22, 4, 'rgba(255,255,255,.25)'); R(9, -12, 7, 7, '#111'); R(13, -11, 2, 2, '#f33'); L(-8, -3, -10, m); L(0, -3, 0, -m); L(8, -3, 10, m); L(15, -12, 19, -18); }
  else if (k === 'tawon') { const w = Math.abs(Math.sin(t * .9)) * 8; R(-8, -8, 16, 9, fl ? c : '#e8c030'); R(-3, -8, 3, 9, '#111'); R(3, -8, 3, 9, '#111'); R(8, -8, 6, 7, '#222'); R(11, -7, 2, 2, '#f33'); R(-12, -5, 4, 2, '#111'); R(-6, -16 - w / 2, 8, 6 + w / 2, 'rgba(200,255,255,.6)'); }
  else if (k === 'slime') { const s = Math.sin(t * .15) * 2; R(-12, -12 - s, 24, 12 + s, c); R(-9, -16 - s, 18, 5, c); R(-5, -11 - s, 3, 3, '#fff'); R(3, -11 - s, 3, 3, '#fff'); R(-4, -10 - s, 1, 2, '#000'); R(4, -10 - s, 1, 2, '#000'); }
  else { const w = Math.sin(t * .7) * 10; R(-4, -8, 8, 8, fl ? c : '#2a2535'); R(-3, -11, 2, 3, '#2a2535'); R(1, -11, 2, 3, '#2a2535'); R(0, -6, 2, 2, '#f33'); ctx.fillStyle = fl ? c : '#3a3347'; ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-22, -8 - w); ctx.lineTo(-13, 0); ctx.lineTo(-3, -1); ctx.fill(); ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(18, -8 - w); ctx.lineTo(11, 0); ctx.lineTo(3, -1); ctx.fill(); }
}
function drawBoss(f) {
  const d = f.d, fl = f.flash > 0 && f.flash % 4 < 2, c = fl ? C['--hit'] : d.col, k = fl ? C['--hit'] : d.dk, e = d.eye, h = d.f, t = f.anim, lg = f.dir ? Math.sin(t * .25) * 5 : 0, z = pose(f, f.W), wg = Math.sin(t * .2) * 8;
  ctx.scale(f.sc, f.sc); ctx.lineCap = 'butt';
  if (h.includes('wing')) { ctx.fillStyle = k; ctx.beginPath(); ctx.moveTo(-10, -54); ctx.lineTo(-56, -104 + wg); ctx.lineTo(-42, -62); ctx.lineTo(-54, -30); ctx.lineTo(-10, -30); ctx.fill(); }
  if (h.includes('tail')) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-12, -44); ctx.lineTo(-62, -8 + lg); ctx.lineTo(-64, -14 + lg); ctx.lineTo(-12, -28); ctx.fill(); }
  if (h.includes('fin')) { ctx.fillStyle = e; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14, -58 + i * 9); ctx.lineTo(-27, -67 + i * 9); ctx.lineTo(-14, -49 + i * 9); ctx.fill(); } }
  if (h === 'spider') {
    R(-34, -36, 36, 28, c); R(-34, -36, 36, 5, k); R(4, -30, 16, 16, k); R(15, -27, 3, 3, e); R(15, -21, 3, 3, e);
    ctx.strokeStyle = k; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const x = -24 + i * 9, s = i % 2 ? lg : -lg; L(x, -14, x + 8, -40); L(x + 8, -40, x + 16 + s, 0); }
  } else if (h.includes('hood')) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-12, -84); ctx.lineTo(14, -84); ctx.lineTo(24, 0); ctx.fill(); R(4, -76, 12, 12, '#000'); R(9, -73, 4, 4, e);
  } else {
    R(-12 + lg, -22, 8, 22, k); R(4 - lg, -22, 8, 22, k); R(-14, -58, 28, 38, c); R(-8, -80, 22, 22, c);
    if (h.includes('stone')) { R(-18, -62, 36, 10, k); ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; L(-6, -50, 2, -34); L(6, -70, 10, -60); }
    if (h.includes('ribs')) for (let i = 0; i < 4; i++) R(-10, -52 + i * 8, 20, 2, '#111');
    if (h.includes('skull')) { R(2, -72, 5, 5, '#000'); R(10, -72, 5, 5, '#000'); R(2, -62, 14, 2, '#111'); } else R(8, -72, 6, 4, e);
    if (h.includes('ear')) { R(-16, -74, 9, 5, c); R(12, -74, 10, 5, c); }
    if (h.includes('crown')) { for (let i = 0; i < 4; i++) R(-8 + i * 6, -90, 4, 8, '#f2c230'); R(-8, -82, 22, 3, '#f2c230'); }
    if (h.includes('horn')) { R(-6, -94, 4, 14, '#e8e0c0'); R(8, -94, 4, 14, '#e8e0c0'); }
    if (h.includes('fang')) { R(8, -62, 2, 5, '#fff'); R(2, -62, 2, 5, '#fff'); }
    if (h.includes('collar')) R(-14, -60, 28, 6, k);
    if (h.includes('flame')) for (let i = 0; i < 4; i++) R(-6 + i * 5, -92 - ((Math.sin(t * .3 + i) * 4) | 0) - 4, 4, 8, i % 2 ? '#ff7a1a' : '#ffd23a');
  }
  const sx = h === 'spider' ? 14 : 6, sy = h === 'spider' ? -24 : -50, cs = Math.cos(z.ang), sn = Math.sin(z.ang), hx = sx + cs * z.ext * 1.3 + z.ox, hy = sy + sn * z.ext * 1.3;
  ctx.strokeStyle = k; ctx.lineWidth = 8; L(sx, sy, hx, hy); R(hx - 5, hy - 5, 10, 10, c);
  if (d.wp) {
    const wl = d.wp === 'club' ? 36 : 56, ex = hx + cs * wl, ey = hy + sn * wl; ctx.strokeStyle = '#9a7a4a'; ctx.lineWidth = 5; L(hx, hy, ex, ey);
    if (d.wp === 'club') { ctx.lineWidth = 14; L(ex - cs * 8, ey - sn * 8, ex, ey); }
    else if (d.wp === 'blade') { ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4; L(hx, hy, ex, ey); }
    else if (d.wp === 'scythe') { ctx.strokeStyle = '#cfd8e8'; ctx.lineWidth = 5; L(ex, ey, ex + Math.cos(z.ang + 1.9) * 26, ey + Math.sin(z.ang + 1.9) * 26); }
    else { ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 3; for (const o of [-6, 0, 6]) L(ex - sn * o, ey + cs * o, ex - sn * o + cs * 14, ey + cs * o + sn * 14); }
  }
}
function drawE(f) {
  ctx.globalAlpha = .3; R(f.x - 14 * f.sc, GY + 2, 28 * f.sc, 5, '#000'); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.face, 1); ctx.rotate(f.st === 'stun' ? -.25 : 0);
  if (f.kind === 'b') drawBoss(f); else drawMin(f);
  ctx.restore();
  if (f.kind === 'm' && f.hp < f.mhp) { const y = f.y - (f.fly ? 36 : 30); R(f.x - 12, y, 24, 3, '#400'); R(f.x - 12, y, 24 * f.hp / f.mhp, 3, '#e44'); }
}
function drawBG() {
  R(0, 0, W, H, S.sky); stars.forEach(s => R(s[0], s[1], s[2], s[2], 'rgba(255,255,255,.55)'));
  R(600, 40, 40, 40, S.mo); R(612, 52, 8, 8, 'rgba(0,0,0,.2)'); R(624, 62, 6, 6, 'rgba(0,0,0,.2)');
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  for (let i = 0; i < 10; i++) {
    const x = i * 88 + (i * 37) % 23, hh = 40 + (i * 53) % 50, t = S.deco; ctx.beginPath();
    if (t === 0) { ctx.moveTo(x, GY - hh); ctx.lineTo(x - hh * .3, GY); ctx.lineTo(x + hh * .3, GY); ctx.fill(); }
    else if (t === 1) { ctx.moveTo(x - 9, 0); ctx.lineTo(x + 9, 0); ctx.lineTo(x, hh); ctx.fill(); }
    else if (t === 2) { ctx.fillRect(x - 8, GY - hh * .5, 16, hh * .5); ctx.fillRect(x - 2, GY - hh * .5 - 10, 4, 10); }
    else if (t === 3) { ctx.fillRect(x - 18, GY - hh * 1.4, 36, hh * 1.4); for (let j = 0; j < 3; j++) R(x - 10 + j * 9, GY - hh * 1.4 + 8 + (i * j) % 3 * 12, 4, 5, (i + j) % 3 ? 'rgba(0,0,0,0)' : 'rgba(255,220,120,.5)'); ctx.fillStyle = 'rgba(0,0,0,.45)'; }
    else { ctx.moveTo(x, GY - hh * .8); ctx.lineTo(x - hh * .25, GY); ctx.lineTo(x + hh * .25, GY); ctx.fill(); }
  }
  R(0, GY + 3, W, H - GY - 3, S.gr); R(0, GY + 3, W, 3, 'rgba(255,255,255,.12)');
  const o1 = -(fr * .3) % W, o2 = -(fr * .17) % W;
  R(o1, 205, W, 36, 'rgba(180,200,220,.06)'); R(o1 + W, 205, W, 36, 'rgba(180,200,220,.06)'); R(o2, 250, W, 30, 'rgba(180,200,220,.07)'); R(o2 + W, 250, W, 30, 'rgba(180,200,220,.07)');
}
function bar(f, x, w, right, label) {
  const g = w * Math.max(0, f.dhp) / f.mhp, h = w * Math.max(0, f.hp) / f.mhp;
  R(x, 14, w, 14, 'rgba(107,100,128,.4)'); R(right ? x + w - g : x, 14, g, 14, C['--hit']); R(right ? x + w - h : x, 14, h, 14, right ? C['--acc'] : C['--ink']);
  ctx.strokeStyle = C['--ink']; ctx.lineWidth = 2; ctx.strokeRect(x, 14, w, 14);
  ctx.fillStyle = C['--ink']; ctx.font = '700 20px monospace'; ctx.textAlign = right ? 'right' : 'left'; ctx.fillText(label, right ? x + w : x, 50);
}
function draw() {
  ctx.clearRect(0, 0, W, H); ctx.save();
  if (shake > .5) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  drawBG();
  items.forEach(it => { R(it.x - 6, GY - 14 + Math.sin(fr * .1) * 2, 12, 10, '#ff4060'); R(it.x - 3, GY - 17 + Math.sin(fr * .1) * 2, 6, 4, '#ff4060'); });
  enemies.forEach(drawE); drawP(p);
  proj.forEach(q => { R(q.x - q.s, q.y - q.s, q.s * 2, q.s * 2, q.c); R(q.x - q.vx * 2 - q.s / 2, q.y - q.s / 2, q.s, q.s, 'rgba(255,255,255,.5)'); });
  sparks.forEach(s => {
    ctx.strokeStyle = ctx.fillStyle = s.c; ctx.lineWidth = 2;
    if (s.sh === 'ln') L(s.x, s.y, s.x - s.vx * 2, s.y - s.vy * 2);
    else if (s.sh === 'zig') { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 6, s.y - 5); ctx.lineTo(s.x + 2, s.y - 9); ctx.lineTo(s.x - 4, s.y - 14); ctx.stroke(); }
    else if (s.sh === 'ring') ctx.strokeRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    else if (s.sh === 'slash') { ctx.lineWidth = 3; L(s.x - 24 * s.dir, s.y + 16, s.x + 24 * s.dir, s.y - 16); }
    else ctx.fillRect(s.x, s.y, 4, 4);
  });
  texts.forEach(t => { ctx.globalAlpha = Math.min(1, t.t / 20); T(t.s, t.x, t.y, 20); }); ctx.globalAlpha = 1;
  ctx.restore();
  if (flash > 0) R(0, 0, W, H, 'rgba(255,255,255,' + flash / 40 + ')');
  R(0, 0, W, 24, 'rgba(0,0,0,.3)'); R(0, H - 16, W, 16, 'rgba(0,0,0,.3)'); R(0, 0, 36, H, 'rgba(0,0,0,.25)'); R(W - 36, 0, 36, H, 'rgba(0,0,0,.25)');
  if (state !== 'title') {
    bar(p, 16, 330, false, 'Kamu · ' + wp(p).n);
    if (boss && boss.hp > 0) bar(boss, W - 346, 330, true, boss.d.n); else if (phase === 'min') { ctx.textAlign = 'right'; ctx.fillStyle = C['--ink']; ctx.font = '700 20px monospace'; ctx.fillText('Musuh: ' + (toSpawn + enemies.length), W - 16, 28); }
    T('STAGE ' + stage + ' · ' + S.n, W / 2, 80, 20, C['--muted']);
    if (p.combo >= 2) T(p.combo + ' HIT', 90, 78, 24, C['--hit']);
  }
  if (banner) T(banner.s, W / 2, 150, banner.big ? 40 : 28, banner.big ? C['--acc'] : C['--hit']);
  if (state === 'title') { T('STICKMAN ADVENTURE', W / 2, 105, 40, C['--acc']); T('10 stage · 10 bos · 8-bit', W / 2, 140, 20, C['--muted']); T(cfg.best ? 'Ketuk / Serang: lanjut Stage ' + cfg.best : 'Ketuk / Serang untuk mulai', W / 2, 190, 22); }
  if (state === 'over') { T('KAMU GUGUR', W / 2, 115, 40, C['--acc']); if (koT > 45) T('Ketuk untuk ulangi Stage ' + stage, W / 2, 155, 22); }
  if (state === 'clear') { T('STAGE ' + stage + ' SELESAI!', W / 2, 115, 36, C['--hit']); if (koT > 45) T('Ketuk lanjut · senjata baru: ' + WEAPONS[WK[stage + 1]].n, W / 2, 155, 20); }
  if (state === 'win') { T('IBLIS TUMBANG! TAMAT', W / 2, 115, 36, C['--hit']); if (koT > 45) T('Ketuk untuk main lagi dari Stage 1', W / 2, 155, 20); }
}

// ---------- loop ----------
let last = 0, acc = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (!last) last = ts; acc += Math.min(100, ts - last); last = ts;
  while (acc >= 16.667) { acc -= 16.667; if (!paused) update(); }
  draw();
}
requestAnimationFrame(loop);

// ---------- layout & panel ----------
function resize() {
  const st = $('#stage'), s = Math.min(st.clientWidth / W, st.clientHeight / H);
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
function applyPad() {
  $('#pad').classList.toggle('swap', cfg.swap);
  $('#pad').style.setProperty('--b', [54, 66, 80][cfg.size] + 'px'); resize();
}
const updateWbtn = () => { $('#wbtn').textContent = WEAPONS[p.wk].n; };
const keyName = c => ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Spasi' }[c] || c.replace('Key', '').replace('Digit', ''));
function chips(el, items, cur, fn) {
  el.innerHTML = '';
  items.forEach((t, k) => { const c = document.createElement('button'); c.className = 'chip' + (k === cur ? ' on' : ''); c.textContent = t; c.onclick = () => { fn(k); renderPanel(); }; el.appendChild(c); });
}
function renderPanel() {
  chips($('#wChips'), UW().map(k => WEAPONS[k].n), UW().indexOf(cfg.weapon), k => { cfg.weapon = UW()[k]; p.wk = cfg.weapon; save(); updateWbtn(); });
  chips($('#dChips'), DIFF.map(d => d.n), cfg.diff, k => { cfg.diff = k; save(); });
  chips($('#sChips'), ['Kecil', 'Sedang', 'Besar'], cfg.size, k => { cfg.size = k; save(); applyPad(); });
  $('#swap').checked = cfg.swap; $('#snd').checked = cfg.snd !== false; $('#vib').checked = cfg.vib;
  const kb = $('#keys'); kb.innerHTML = '';
  Object.keys(ACTS).forEach(a => {
    const r = document.createElement('div'); r.className = 'krow'; r.innerHTML = '<span>' + ACTS[a] + '</span>';
    const c = document.createElement('button'); c.className = 'chip' + (rebinding === a ? ' on' : '');
    c.textContent = rebinding === a ? 'Tekan tombol…' : keyName(cfg.keys[a]); c.onclick = () => { rebinding = a; renderPanel(); };
    r.appendChild(c); kb.appendChild(r);
  });
}
function togglePanel(force) {
  panelOpen = force === undefined ? !panelOpen : force; rebinding = null;
  $('#panel').hidden = !panelOpen; paused = panelOpen || document.hidden;
  held.left = held.right = held.block = 0; if (panelOpen) renderPanel();
}
$('#gear').onclick = () => togglePanel(true);
$('#close').onclick = () => togglePanel(false);
$('#reset').onclick = () => { cfg.keys = { ...DEF.keys }; save(); renderPanel(); };
$('#swap').onchange = e => { cfg.swap = e.target.checked; save(); applyPad(); };
$('#vib').onchange = e => { cfg.vib = e.target.checked; save(); };
document.addEventListener('visibilitychange', () => { paused = panelOpen || document.hidden; last = 0; });
$('#gear').addEventListener('pointerdown', e => e.stopPropagation());
$('#snd').onchange = e => { cfg.snd = e.target.checked; save(); };
$('#newgame').onclick = () => { cfg.best = 0; cfg.weapon = 'fist'; save(); state = 'title'; p = mk(200, 1, 'fist', 'p'); enemies = []; boss = null; phase = 'x'; togglePanel(false); updateWbtn(); };
applyPad(); updateWbtn();
})();
