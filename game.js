(() => {
const $ = s => document.querySelector(s);
const cv = $('#game'), ctx = cv.getContext('2d');
const W = 800, H = 360, GY = 300;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

const WEAPONS = {
  fist:   { n: 'Tinju',  base: 4, reach: 44,  sp: .8,  type: 'thrust', len: 0 },
  sword:  { n: 'Pedang', base: 6, reach: 72,  sp: 1,   type: 'swing',  len: 38 },
  spear:  { n: 'Tombak', base: 5, reach: 112, sp: 1.15, type: 'thrust', len: 72 },
  hammer: { n: 'Palu',   base: 9, reach: 66,  sp: 1.5, type: 'swing',  len: 36 }
};
const WK = Object.keys(WEAPONS);
const MOVES = {
  L1: { n: '', s: 4, a: 4, r: 9, d: 1, k: 3, st: 14 },
  L2: { n: '', s: 4, a: 4, r: 9, d: 1, k: 3, st: 14 },
  L3: { n: 'Finisher', s: 6, a: 4, r: 18, d: 1.7, k: 10, st: 24 },
  H:  { n: 'Kuat', s: 14, a: 5, r: 18, d: 2.3, k: 8, st: 22 },
  S:  { n: 'Smash!', s: 8, a: 5, r: 22, d: 2.9, k: 13, st: 30 },
  F:  { n: 'Follow-up', s: 3, a: 3, r: 10, d: 1.2, k: 4, st: 16 }
};
const NEXT = { L1: { L: 'L2', H: 'H' }, L2: { L: 'L3', H: 'S' }, H: { L: 'F' }, F: { L: 'L3', H: 'S' } };
const ACTS = { left: 'Kiri', right: 'Kanan', jump: 'Lompat', light: 'Serang', heavy: 'Serang kuat', block: 'Tahan', weapon: 'Ganti senjata' };
const DEF = { keys: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', light: 'KeyJ', heavy: 'KeyK', block: 'KeyL', weapon: 'KeyE' }, weapon: 'sword', diff: 1, swap: false, size: 1, vib: true };
const DIFF = [{ n: 'Mudah', blk: .2, agr: .03, rt: 28 }, { n: 'Normal', blk: .45, agr: .06, rt: 16 }, { n: 'Sulit', blk: .75, agr: .1, rt: 8 }];

let cfg = JSON.parse(JSON.stringify(DEF));
try { const s = JSON.parse(localStorage.getItem('stickman-fight') || '{}'); cfg = { ...cfg, ...s, keys: { ...cfg.keys, ...(s.keys || {}) } }; } catch (e) {}
const save = () => { try { localStorage.setItem('stickman-fight', JSON.stringify(cfg)); } catch (e) {} };

let C = {};
const refreshColors = () => { const s = getComputedStyle(document.documentElement); ['--ink', '--bg', '--muted', '--acc', '--hit'].forEach(k => C[k] = s.getPropertyValue(k).trim()); };
refreshColors();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', refreshColors);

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
let p, b, state = 'ready', koT = 0, hitstop = 0, shake = 0, paused = false, panelOpen = false;
let sparks = [], texts = [];
const mk = (x, face, wk, bot) => ({ x, y: GY, vy: 0, vx: 0, face, hp: 100, dhp: 100, wk, bot, st: 'idle', mv: null, t: 0, s: 0, a: 0, r: 0, hit: false, stun: 0, block: false, dir: 0, combo: 0, comboT: 0, flash: 0, buf: null, anim: 0, aid: 0, seen: 0, cd: 30, plan: null, pi: 0, aiBlock: 0 });
function startMatch() {
  p = mk(200, 1, cfg.weapon, false);
  b = mk(600, -1, WK[Math.floor(Math.random() * WK.length)], true);
  sparks = []; texts = []; state = 'play'; koT = 0; updateWbtn();
}
p = mk(200, 1, cfg.weapon, false); b = mk(600, -1, 'sword', true);

function startAtk(f, mv) {
  const w = WEAPONS[f.wk], M = MOVES[mv];
  f.mv = mv; f.t = 0; f.s = Math.ceil(M.s * w.sp); f.a = M.a; f.r = Math.ceil(M.r * w.sp);
  f.hit = false; f.st = 'atk'; f.buf = null; f.block = false; f.aid++;
}
function tryHit(f, o) {
  const w = WEAPONS[f.wk], M = MOVES[f.mv];
  const reach = w.reach * (f.mv === 'H' || f.mv === 'S' ? 1.1 : 1);
  const dx = (o.x - f.x) * f.face;
  if (dx < -10 || dx > reach + 12 || Math.abs(o.y - f.y) > 55) return;
  f.hit = true;
  const hx = f.x + f.face * Math.min(dx, reach), hy = o.y - 40;
  if (o.block && o.stun <= 0) {
    o.hp -= w.base * M.d * .1; o.vx = f.face * 4; addSparks(hx, hy, 4, C['--muted']); hitstop = 2; return;
  }
  const d = w.base * M.d * Math.max(.5, 1 - .06 * f.combo);
  o.hp = Math.max(0, o.hp - d); o.stun = M.st; o.st = 'stun'; o.mv = null; o.block = false; o.plan = null;
  o.vx = f.face * M.k; if (M.k >= 10) o.vy = -7;
  o.flash = 10; f.combo++; f.comboT = 70;
  hitstop = M.k > 8 ? 7 : 4; shake = M.k > 8 ? 8 : 3;
  addSparks(hx, hy, 8, C['--hit']);
  if (M.n && f.mv !== 'H') texts.push({ x: f.x, y: f.y - 90, t: 45, s: M.n });
  if (cfg.vib && !o.bot && navigator.vibrate) navigator.vibrate(M.k > 8 ? 40 : 18);
}
function addSparks(x, y, n, c) {
  for (let i = 0; i < n && sparks.length < 50; i++) sparks.push({ x, y, vx: (Math.random() - .5) * 9, vy: (Math.random() - .7) * 7, l: 16, c });
}

function stepF(f, o, i) {
  f.anim++; if (f.flash > 0) f.flash--;
  if (f.comboT > 0 && --f.comboT === 0) f.combo = 0;
  f.vy += .7; f.y += f.vy; if (f.y >= GY) { f.y = GY; f.vy = 0; }
  f.x = clamp(f.x + f.vx, 30, W - 30); f.vx *= .82; if (Math.abs(f.vx) < .1) f.vx = 0;
  if (f.stun > 0) { f.stun--; f.st = f.stun ? 'stun' : 'idle'; f.block = false; f.dir = 0; return; }
  if (f.st !== 'atk') f.face = o.x >= f.x ? 1 : -1;
  if (f.st === 'atk') {
    f.t++; f.dir = 0;
    if (i.light) f.buf = 'L'; if (i.heavy) f.buf = 'H';
    if (f.t > f.s && f.t <= f.s + f.a && !f.hit) tryHit(f, o);
    if (f.t > f.s + f.a && f.buf) {
      const nx = NEXT[f.mv] && NEXT[f.mv][f.buf];
      if (nx) { startAtk(f, nx); return; }
    }
    if (f.t >= f.s + f.a + f.r) { f.st = 'idle'; f.mv = null; }
    return;
  }
  if (i.weapon) { f.wk = WK[(WK.indexOf(f.wk) + 1) % WK.length]; if (!f.bot) { cfg.weapon = f.wk; save(); updateWbtn(); } }
  f.block = !!i.block && f.y >= GY;
  f.dir = 0;
  if (!f.block) { f.dir = (i.right ? 1 : 0) - (i.left ? 1 : 0); f.x = clamp(f.x + f.dir * 3.2, 30, W - 30); }
  if (i.jump && f.y >= GY) f.vy = -12.5;
  if (i.light) startAtk(f, 'L1'); else if (i.heavy) startAtk(f, 'H');
}

function ai(f, o) {
  const i = {}, D = DIFF[cfg.diff], w = WEAPONS[f.wk], dist = Math.abs(o.x - f.x), rng = w.reach * .85;
  f.cd--;
  if (f.st === 'atk') {
    if (f.plan && f.pi < f.plan.length && f.t > f.s + f.a && Math.random() < .5) { i[f.plan[f.pi++] === 'L' ? 'light' : 'heavy'] = 1; }
    return i;
  }
  f.plan = null;
  if (o.aid !== f.seen) { f.seen = o.aid; if (o.st === 'atk' && dist < WEAPONS[o.wk].reach + 30 && Math.random() < D.blk) f.aiBlock = 22; }
  if (f.aiBlock > 0) { f.aiBlock--; i.block = 1; return i; }
  if (dist > rng) { if (o.x > f.x) i.right = 1; else i.left = 1; }
  else if (dist < rng * .4 && Math.random() < .05) { if (o.x > f.x) i.left = 1; else i.right = 1; }
  if (dist <= rng + 6 && f.cd <= 0 && o.stun <= 0 || (o.stun > 4 && dist <= rng + 6)) {
    if (Math.random() < D.agr * 4) {
      const pl = [['L', 'L', 'L'], ['L', 'L', 'H'], ['H', 'L'], ['H'], ['L', 'H']][Math.floor(Math.random() * 5)];
      f.plan = pl; f.pi = 1; i[pl[0] === 'L' ? 'light' : 'heavy'] = 1; f.cd = D.rt + Math.random() * D.rt;
    }
  }
  if (Math.random() < .004) i.jump = 1;
  return i;
}

function update() {
  if (hitstop > 0) { hitstop--; return; }
  const P = { left: held.left, right: held.right, block: held.block, jump: pulse.jump, light: pulse.light, heavy: pulse.heavy, weapon: pulse.weapon };
  for (const k in pulse) delete pulse[k];
  if (state === 'ready' || state === 'ko') {
    if (state === 'ko') { koT++; stepF(p, b, {}); stepF(b, p, {}); }
    if ((P.light || P.heavy || P.jump) && (state === 'ready' || koT > 45)) startMatch();
  } else {
    stepF(p, b, P); stepF(b, p, ai(b, p));
    const gap = Math.abs(p.x - b.x);
    if (gap < 24 && p.y >= GY - 5 && b.y >= GY - 5) { const m = (24 - gap) / 2 + .1, s = p.x <= b.x ? 1 : -1; p.x = clamp(p.x - s * m, 30, W - 30); b.x = clamp(b.x + s * m, 30, W - 30); }
    if (p.hp <= 0 || b.hp <= 0) { state = 'ko'; koT = 0; (p.hp <= 0 ? p : b).stun = 9999; (p.hp <= 0 ? p : b).st = 'stun'; }
  }
  p.dhp += (p.hp - p.dhp) * .08; b.dhp += (b.hp - b.dhp) * .08;
  sparks.forEach(s => { s.x += s.vx; s.y += s.vy; s.vy += .4; s.l--; });
  sparks = sparks.filter(s => s.l > 0);
  texts.forEach(t => { t.y -= .6; t.t--; }); texts = texts.filter(t => t.t > 0);
  if (shake > 0) shake *= .8;
}

// ---------- draw ----------
function L(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function drawF(f, col) {
  const w = WEAPONS[f.wk];
  ctx.globalAlpha = .15; ctx.fillStyle = C['--ink']; ctx.beginPath(); ctx.ellipse(f.x, GY + 4, 18, 4, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.face, 1);
  ctx.rotate(f.st === 'stun' ? -.35 : f.st === 'atk' ? .12 : 0);
  ctx.strokeStyle = ctx.fillStyle = f.flash > 0 && f.flash % 4 < 2 ? C['--hit'] : col;
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  const air = f.y < GY - 1, wide = f.st === 'atk' || f.block;
  let l1, l2;
  if (air) { l1 = [10, -8]; l2 = [-8, -4]; } else if (wide) { l1 = [14, 0]; l2 = [-12, 0]; }
  else if (f.dir) { const s = Math.sin(f.anim * .35) * 13; l1 = [s, 0]; l2 = [-s, 0]; } else { l1 = [5, 0]; l2 = [-5, 0]; }
  L(0, -24, l1[0], l1[1]); L(0, -24, l2[0], l2[1]); L(0, -46, 0, -24);
  ctx.beginPath(); ctx.arc(0, -55, 8, 0, 7); ctx.stroke();
  if (f.block) L(0, -40, 14, -52); else L(0, -40, -9, -27);
  let ang = -.8, ox = 0, ext = 20;
  if (f.block) ang = -1.3;
  else if (f.st === 'atk') {
    const { s, a, r, t } = f, heavy = f.mv === 'H' || f.mv === 'S', wind = heavy ? -2.7 : -2.1;
    if (w.type === 'swing') {
      if (t <= s) ang = lerp(-.8, wind, t / s); else if (t <= s + a) ang = lerp(wind, .9, (t - s) / a); else ang = lerp(.9, -.8, Math.min(1, (t - s - a) / r));
    } else {
      if (t <= s) { ang = lerp(-.8, -.05, t / s); ox = lerp(0, -12, t / s); }
      else if (t <= s + a) { ang = -.05; ox = lerp(-12, 16, (t - s) / a); }
      else { const q = Math.min(1, (t - s - a) / r); ang = lerp(-.05, -.8, q); ox = lerp(16, 0, q); }
      if (!w.len && t > s && t <= s + a) ext = 28;
    }
  }
  const cs = Math.cos(ang), sn = Math.sin(ang), hx = cs * ext + ox, hy = -40 + sn * ext;
  L(0, -40, hx, hy);
  const ex = hx + cs * w.len, ey = hy + sn * w.len;
  if (!w.len) { ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, 7); ctx.fill(); }
  else if (f.wk === 'sword') { ctx.lineWidth = 3; L(hx, hy, ex, ey); L(hx + sn * 6, hy - cs * 6, hx - sn * 6, hy + cs * 6); }
  else if (f.wk === 'spear') {
    ctx.lineWidth = 3; L(hx - cs * 14, hy - sn * 14, ex, ey);
    ctx.beginPath(); ctx.moveTo(ex + cs * 11, ey + sn * 11); ctx.lineTo(ex - sn * 4, ey + cs * 4); ctx.lineTo(ex + sn * 4, ey - cs * 4); ctx.fill();
  } else { ctx.lineWidth = 3; L(hx, hy, ex, ey); ctx.lineWidth = 9; ctx.lineCap = 'butt'; L(ex + sn * 8, ey - cs * 8, ex - sn * 8, ey + cs * 8); }
  ctx.restore();
}
function bar(f, x, w, right) {
  ctx.fillStyle = C['--muted']; ctx.globalAlpha = .35; ctx.fillRect(x, 14, w, 14); ctx.globalAlpha = 1;
  const g = w * Math.max(0, f.dhp) / 100, h = w * Math.max(0, f.hp) / 100;
  ctx.fillStyle = C['--hit']; ctx.fillRect(right ? x + w - g : x, 14, g, 14);
  ctx.fillStyle = right ? C['--acc'] : C['--ink']; ctx.fillRect(right ? x + w - h : x, 14, h, 14);
  ctx.strokeStyle = C['--ink']; ctx.lineWidth = 2; ctx.strokeRect(x, 14, w, 14);
  ctx.fillStyle = C['--ink']; ctx.font = '600 13px system-ui,sans-serif'; ctx.textAlign = right ? 'right' : 'left';
  ctx.fillText((f.bot ? 'Bot · ' : 'Kamu · ') + WEAPONS[f.wk].n, right ? x + w : x, 44);
  if (f.combo >= 2) { ctx.font = '700 20px system-ui,sans-serif'; ctx.fillStyle = right ? C['--acc'] : C['--ink']; ctx.fillText(f.combo + ' HIT', right ? x + w : x, 70); }
}
function draw() {
  ctx.clearRect(0, 0, W, H); ctx.save();
  if (shake > .5) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  ctx.strokeStyle = C['--ink']; ctx.lineWidth = 3; L(0, GY + 3, W, GY + 3);
  ctx.strokeStyle = C['--muted']; ctx.lineWidth = 2; for (let x = 20; x < W; x += 70) L(x, GY + 16, x + 16, GY + 16);
  drawF(p, C['--ink']); drawF(b, C['--acc']);
  sparks.forEach(s => { ctx.strokeStyle = s.c; ctx.lineWidth = 2; L(s.x, s.y, s.x - s.vx, s.y - s.vy); });
  ctx.textAlign = 'center'; ctx.font = '700 16px system-ui,sans-serif'; ctx.fillStyle = C['--ink'];
  texts.forEach(t => { ctx.globalAlpha = Math.min(1, t.t / 20); ctx.fillText(t.s, t.x, t.y); }); ctx.globalAlpha = 1;
  ctx.restore();
  bar(p, 16, 330, false); bar(b, W - 346, 330, true);
  ctx.textAlign = 'center'; ctx.fillStyle = C['--ink'];
  if (state === 'ready') { ctx.font = '700 26px system-ui,sans-serif'; ctx.fillText('Stickman Fight', W / 2, 120); ctx.font = '500 16px system-ui,sans-serif'; ctx.fillText('Ketuk layar atau tombol Serang untuk mulai', W / 2, 150); }
  if (state === 'ko') { ctx.font = '700 38px system-ui,sans-serif'; ctx.fillText(b.hp <= 0 ? 'Kamu menang!' : 'Kamu kalah', W / 2, 120); if (koT > 45) { ctx.font = '500 16px system-ui,sans-serif'; ctx.fillText('Ketuk atau tekan Serang untuk main lagi', W / 2, 150); } }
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
  chips($('#wChips'), WK.map(k => WEAPONS[k].n), WK.indexOf(cfg.weapon), k => { cfg.weapon = WK[k]; p.wk = WK[k]; save(); updateWbtn(); });
  chips($('#dChips'), DIFF.map(d => d.n), cfg.diff, k => { cfg.diff = k; save(); });
  chips($('#sChips'), ['Kecil', 'Sedang', 'Besar'], cfg.size, k => { cfg.size = k; save(); applyPad(); });
  $('#swap').checked = cfg.swap; $('#vib').checked = cfg.vib;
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
applyPad(); updateWbtn();
})();
