/* verre-liquide.js : moteur « Liquid Glass » sans framework pour BioStudy (HTML / CSS / JS, aucune dépendance).
   Usage : VL.glass(el, {refract:true, kind:'surface'|'lens', press:true}) ; VL.press(el) ; VL.all(selecteur, options).
   Ce que fait le moteur :
   1. ressorts physiques (réponse / amortissement, comme SwiftUI) ;
   2. « cuisson » du verre à la taille exacte de l'élément : reflet du bord (filet lumineux éclairé en haut à gauche),
      carte de déplacement du biseau (réfraction), masque de forme ; mis en cache par taille ;
   3. réfraction du fond par un filtre SVG dans backdrop-filter (Chrome / Edge seulement ; ailleurs : flou + reflet) ;
   4. appui : l'élément grossit, s'étire vers le doigt (effet gelée), une lueur suit le point de contact,
      puis revient avec un léger rebond.
   Adapté de @zakisheriff/liquid-glass 4.0.3 (moteur de ressorts, profil de biseau, reflet du bord, appui) :

   MIT License — Copyright (c) 2026 Zaki Sheriff
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
   permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
   notice and this permission notice shall be included in all copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
   COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
(() => {
'use strict';
if (window.VL) return;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. ressorts ---------- */
const active = new Set(); let frame = 0, last = 0;
function step(s, dt) {
  const x = s.value - s.target, v = s.velocity, half = s.c / 2, disc = half * half - s.k;
  if (Math.abs(disc) < 1e-6) { const d = Math.exp(-half * dt), b = v + half * x; s.value = s.target + d * (x + b * dt); s.velocity = d * (v - half * b * dt); }
  else if (disc > 0) { const r = Math.sqrt(disc), r1 = -half + r, r2 = -half - r, a = (v - r2 * x) / (r1 - r2), b = x - a, e1 = Math.exp(r1 * dt), e2 = Math.exp(r2 * dt); s.value = s.target + a * e1 + b * e2; s.velocity = a * r1 * e1 + b * r2 * e2; }
  else { const w = Math.sqrt(-disc), d = Math.exp(-half * dt), c = Math.cos(w * dt), n = Math.sin(w * dt); s.value = s.target + d * (x * c + (v + half * x) / w * n); s.velocity = d * (v * c - (half * v + s.k * x) / w * n); }
}
function loop(t) {
  frame = 0; const dt = Math.min(.064, Math.max(0, (t - last) / 1e3)); last = t;
  for (const s of [...active]) {
    step(s, dt);
    if (Math.abs(s.value - s.target) < 1e-4 && Math.abs(s.velocity) < 1e-3) { s.value = s.target; s.velocity = 0; active.delete(s); }
    s.on(s.value);
  }
  if (active.size && !frame) frame = requestAnimationFrame(loop);
}
function wake() { if (frame) return; last = performance.now(); frame = requestAnimationFrame(loop); }
const feel = (response, damping) => { const w = 2 * Math.PI / response; return { k: w * w, c: 2 * damping * w }; };
const SPRING = { press: feel(.22, .86), release: feel(.42, .5), follow: feel(.2, .82) };
function spring(init, cfg, on) {
  const s = { value: init, target: init, velocity: 0, k: cfg.k, c: cfg.c, on };
  return {
    tune(c) { s.k = c.k; s.c = c.c; },
    set(t) {
      s.target = t;
      if (reduced() || document.hidden) { s.value = t; s.velocity = 0; active.delete(s); on(t); return; }
      active.add(s); wake();
    },
    stop() { active.delete(s); }
  };
}
const rubber = (o, dim, k = .55) => Math.sign(o) * (1 - 1 / (Math.abs(o) * k / dim + 1)) * dim;

/* ---------- 2. cuisson du verre (reflet, réfraction, masque) ---------- */
const NS = 'http://www.w3.org/2000/svg';
const canRefract = () => /Chrom(e|ium)\/|Edg\//.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
let defs = null, uid = 0; const cache = new Map();
function node(name, attrs) { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, String(attrs[k])); return n; }
function container() {
  if (defs && defs.isConnected) return defs;
  const svg = node('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  defs = node('defs', {}); svg.append(defs); document.body.append(svg); return defs;
}
/* profil d'un biseau arrondi : décalage du rayon réfracté (loi de Snell) selon la distance au bord */
function bevel(bez, thick, ior) {
  const N = 256, out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = Math.max(.002, i / (N - 1)), q = 1 - t, base = 1 - q ** 4, h = base ** .25;
    const inc = Math.atan(q ** 3 / Math.max(1e-4, base ** .75)), ref = Math.asin(Math.sin(inc) / ior);
    out[i] = Math.tan(inc - ref) * thick * (.35 + .65 * h);
  }
  return d => { if (d < 0 || d >= bez) return 0; const f = d / bez * (N - 1), i = Math.floor(f), a = out[i], b = out[Math.min(i + 1, N - 1)]; return a + (b - a) * (f - i); };
}
function bake(W, H, R, lens) {
  const short = Math.min(W, H);
  const bez = lens ? short * .32 : clamp(short * .2, 5, 16), thick = lens ? short * .55 : clamp(short * .32, 8, 26);
  const shift = bevel(bez, thick, 1.5), magnify = lens ? 1 - 1 / 1.16 : 0, dir = lens ? 1 : -1;
  let dens = Math.min(window.devicePixelRatio || 1, 2); while (W * H * dens * dens > 1e6 && dens > .35) dens *= .85;
  const cw = Math.max(1, Math.ceil(W * dens)), ch = Math.max(1, Math.ceil(H * dens)), n = cw * ch;
  const dx = new Float32Array(n), dy = new Float32Array(n), rim = new Float32Array(n), inside = new Float32Array(n), edge = new Int32Array(n);
  let E = 0, max = 1e-4; const hw = W / 2, hh = H / 2, px1 = 1 / dens, flat = lens ? Infinity : Math.max(bez * 1.7, 5);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const px = (x + .5) / dens - hw, py = (y + .5) / dens - hh;
    const qx = Math.abs(px) - (hw - R), qy = Math.abs(py) - (hh - R), ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
    const d = R - (len + Math.min(Math.max(qx, qy), 0)), i = y * cw + x;
    if (d > flat) { inside[i] = 1; continue; }
    edge[E++] = i;
    let nx, ny;
    if (len > 0) { nx = ox / len * Math.sign(px); ny = oy / len * Math.sign(py); } else if (qx > qy) { nx = Math.sign(px); ny = 0; } else { nx = 0; ny = Math.sign(py); }
    const s = shift(d) * dir; let vx = nx * s, vy = ny * s;
    if (magnify) { vx -= px * magnify; vy -= py * magnify; }
    dx[i] = vx; dy[i] = vy; max = Math.max(max, Math.abs(vx), Math.abs(vy));
    inside[i] = clamp(d / px1 + .5, 0, 1);
    if (d >= -px1) {
      const facing = -(nx + ny) * Math.SQRT1_2, light = .22 + .78 * Math.abs(facing) ** 2.2 * (facing > 0 ? 1 : .62);
      const hair = Math.max(.55, px1 * .75), line = Math.exp(-(((d - hair) / hair) ** 2)), inner = Math.exp(-((d / (bez * .55)) ** 2)) * .14;
      rim[i] = clamp((line * (lens ? .95 : .7) + inner) * light * clamp(d / px1 + 1, 0, 1), 0, 1);
    }
  }
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const paint = (r, g, b, a, fn) => {
    const im = ctx.createImageData(cw, ch), d = im.data;
    for (let o = 0; o < d.length; o += 4) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a; }
    for (let e = 0; e < E; e++) fn(d, edge[e], edge[e] * 4);
    ctx.putImageData(im, 0, 0); return cv.toDataURL('image/png');
  };
  const rimURL = paint(255, 255, 255, 0, (d, i, o) => { d[o + 3] = Math.round(rim[i] * 255); });
  const out = { rim: `url("${rimURL}")`, filter: '' };
  if (canRefract()) {
    const span = max;
    const map = paint(128, 128, 128, 255, (d, i, o) => { d[o] = Math.round(127.5 + dx[i] / span * 127.5); d[o + 1] = Math.round(127.5 + dy[i] / span * 127.5); });
    const mask = paint(255, 255, 255, 255, (d, i, o) => { d[o + 3] = Math.round(inside[i] * 255); });
    const id = 'vl-f' + (++uid), area = { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' };
    const f = node('filter', { id, x: -.25, y: -.25, width: 1.5, height: 1.5, 'color-interpolation-filters': 'sRGB' });
    f.append(node('feImage', { href: map, ...area, result: 'field' }),
      node('feDisplacementMap', { in: 'SourceGraphic', in2: 'field', scale: max * 2, xChannelSelector: 'R', yChannelSelector: 'G', result: 'bent' }),
      node('feImage', { href: mask, ...area, result: 'shape' }),
      node('feComposite', { in: 'bent', in2: 'shape', operator: 'in' }));
    container().append(f); out.filter = `url(#${id})`;
  }
  return out;
}
function glassFor(W, H, R, lens) {
  W = Math.round(W); H = Math.round(H); R = Math.min(W / 2, H / 2, Math.max(0, R));
  const key = [W, H, Math.round(R * 2) / 2, lens ? 1 : 0].join('|');
  if (!cache.has(key)) cache.set(key, bake(W, H, R, lens));
  return cache.get(key);
}
const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 200 }) : setTimeout(cb, 30));
function radiusOf(el, w, h) { const v = getComputedStyle(el).borderTopLeftRadius, n = parseFloat(v); return !isFinite(n) ? 0 : v.endsWith('%') ? Math.min(w, h) * n / 100 : n; }
function fit(el) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
  const o = el._vl, g = glassFor(w, h, radiusOf(el, w, h), o.kind === 'lens');
  el.style.setProperty('--vl-rim', g.rim);
  if (o.refract && g.filter) { el.style.setProperty('--vl-refr', g.filter); el.setAttribute('data-vl-refr', ''); }
}
const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => {
  const el = e.target; clearTimeout(el._vlT); el._vlT = setTimeout(() => idle(() => fit(el)), 120);
})) : null;

/* ---------- 3. appui : gonfle, s'étire vers le doigt, lueur au point de contact, rebond ---------- */
function press(el, opt = {}) {
  if (el._vlP) return; el._vlP = 1;
  const lean = opt.lean ?? 10, stretch = opt.stretch ?? .2;
  const v = { sx: 1, sy: 1, tx: 0, ty: 0 };
  const draw = () => { el.style.scale = `${v.sx} ${v.sy}`; el.style.translate = `${v.tx}px ${v.ty}px`; };
  const sp = ['sx', 'sy', 'tx', 'ty'].map(k => spring(k[0] === 's' ? 1 : 0, SPRING.release, x => { v[k] = x; draw(); }));
  const to = (t, f) => sp.forEach((s, i) => { s.tune(f); s.set(t[i]); });
  let P = null;
  const light = (e, b) => { el.style.setProperty('--vl-x', (e.clientX - b.left) / b.width * 100 + '%'); el.style.setProperty('--vl-y', (e.clientY - b.top) / b.height * 100 + '%'); };
  const move = e => {
    if (!P || e.pointerId !== P.id) return;
    light(e, P.box);
    const dx = e.clientX - P.x, dy = e.clientY - P.y, dist = Math.hypot(dx, dy);
    const cx = dist ? (dx / dist) ** 2 : 0, cy = dist ? (dy / dist) ** 2 : 0;
    const reach = rubber(dist, Math.min(P.w * cx + P.h * cy, 64) * stretch * 2), ex = reach * cx / P.w, ey = reach * cy / P.h;
    to([P.base * (1 + ex - ey * .35), P.base * (1 + ey - ex * .35),
      Math.sign(dx) * reach * cx * P.base / 2 + rubber(dx, lean * .6, .4), Math.sign(dy) * reach * cy * P.base / 2 + rubber(dy, lean * .6, .4)], SPRING.follow);
  };
  const up = e => {
    if (e && P && e.pointerId !== P.id) return;
    P = null; delete el.dataset.pressed;
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    to([1, 1, 0, 0], SPRING.release);
  };
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || P || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const box = el.getBoundingClientRect(), w = el.offsetWidth || 1, h = el.offsetHeight || 1;
    const grow = (opt.grow ?? Math.min(.22, Math.max(.07, 9 / Math.sqrt(w * h)))) * (e.pointerType === 'mouse' ? .75 : 1);
    P = { id: e.pointerId, x: e.clientX, y: e.clientY, box, w, h, base: 1 + grow };
    el.dataset.pressed = ''; light(e, box); to([P.base, P.base, 0, 0], SPRING.press);
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  el.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('blur', () => up());
}

/* ---------- 4. surfaces de verre ---------- */
function glass(el, opt = {}) {
  if (!el || el._vl) return el;
  el._vl = { refract: opt.refract !== false, kind: opt.kind || 'surface' };
  el.classList.add('vl'); if (opt.variant) el.classList.add('vl-' + opt.variant);
  if (opt.press) press(el, opt.press === true ? {} : opt.press);
  idle(() => fit(el)); if (ro) ro.observe(el);
  return el;
}
const all = (sel, opt) => document.querySelectorAll(sel).forEach(el => glass(el, opt));

/* ---------- 5. styles de base (jetons clair / sombre, verre, reflet, lueur) ---------- */
const css = `
:where(html){--vl-fill:rgb(255 255 255/.66);--vl-fill-p:rgb(255 255 255/.92);--vl-blur:6px;--vl-sat:1.9;--vl-bri:1.04;--vl-edge:rgb(0 0 0/.06);
 --vl-shadow:0 8px 28px rgb(0 0 0/.08),0 1px 3px rgb(0 0 0/.07);--vl-rim-o:1;--vl-glow:rgb(255 255 255/.55);--vl-accent:#007aff;
 --vl-nav:rgb(255 255 255/.48);--vl-tab-sel:rgb(0 0 0/.07);--vl-lens-edge:rgb(45 48 53/.28);--vl-lens-sh:0 10px 30px rgb(0 0 0/.14),0 2px 6px rgb(0 0 0/.08)}
:where(html[data-theme=dark]){--vl-fill:rgb(44 44 48/.5);--vl-fill-p:rgb(90 90 96/.55);--vl-blur:8px;--vl-sat:1.6;--vl-bri:.96;--vl-edge:rgb(255 255 255/.09);
 --vl-shadow:0 8px 28px rgb(0 0 0/.38),0 1px 3px rgb(0 0 0/.3);--vl-rim-o:.62;--vl-glow:rgb(255 255 255/.16);--vl-accent:#0a84ff;
 --vl-nav:rgb(44 44 48/.5);--vl-tab-sel:rgb(0 0 0/.36);--vl-lens-edge:rgb(255 255 255/.25);--vl-lens-sh:0 10px 30px rgb(0 0 0/.45),0 2px 6px rgb(0 0 0/.3)}
@media (prefers-color-scheme:dark){:where(html:not([data-theme])){--vl-fill:rgb(44 44 48/.5);--vl-fill-p:rgb(90 90 96/.55);--vl-blur:8px;--vl-sat:1.6;--vl-bri:.96;
 --vl-edge:rgb(255 255 255/.09);--vl-shadow:0 8px 28px rgb(0 0 0/.38),0 1px 3px rgb(0 0 0/.3);--vl-rim-o:.62;--vl-glow:rgb(255 255 255/.16);--vl-accent:#0a84ff;
 --vl-nav:rgb(44 44 48/.5);--vl-tab-sel:rgb(0 0 0/.36);--vl-lens-edge:rgb(255 255 255/.25);--vl-lens-sh:0 10px 30px rgb(0 0 0/.45),0 2px 6px rgb(0 0 0/.3)}}
.vl{position:relative;background-color:var(--vl-f,var(--vl-fill));
 -webkit-backdrop-filter:blur(var(--vl-b,var(--vl-blur))) saturate(var(--vl-sat));
 backdrop-filter:blur(var(--vl-b,var(--vl-blur))) saturate(var(--vl-sat)) brightness(var(--vl-bri));
 box-shadow:var(--vl-sh,var(--vl-shadow)),inset 0 0 0 .5px var(--vl-edge);transition:background-color .26s ease;-webkit-tap-highlight-color:transparent}
.vl[data-vl-refr]{backdrop-filter:var(--vl-refr) blur(var(--vl-b,var(--vl-blur))) saturate(var(--vl-sat)) brightness(var(--vl-bri))}
.vl::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--vl-rim,none) 0 0/100% 100% no-repeat;opacity:var(--vl-rim-o);pointer-events:none;z-index:0}
.vl::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;opacity:0;transition:opacity .36s ease;
 background:radial-gradient(ellipse 85% 85% at var(--vl-x,50%) var(--vl-y,50%),var(--vl-glow),transparent)}
.vl[data-pressed]::after{opacity:1;transition-duration:80ms}
.vl>*{position:relative;z-index:1}
.vl[data-pressed]{background-color:var(--vl-fill-p)}
.vl-filled{--vl-f:var(--vl-accent);--vl-glow:rgb(255 255 255/.24);color:#fff}
.vl-filled[data-pressed]{background-color:color-mix(in srgb,var(--vl-accent) 82%,#fff)}
.vl-filled:disabled{--vl-f:var(--vl-fill)}
.vl-nav{--vl-f:var(--vl-nav)}
@media (hover:hover) and (pointer:fine){.vl:not(.vl-filled):hover:not(:disabled){background-color:color-mix(in srgb,var(--vl-fill) 70%,var(--vl-fill-p))}
 .vl-filled:hover:not(:disabled){background-color:color-mix(in srgb,var(--vl-accent) 90%,#fff)}}
[data-vl-press],[data-vl-press] img{-webkit-user-drag:none}
@media (prefers-reduced-transparency:reduce){.vl{--vl-fill:color-mix(in srgb,Canvas 92%,transparent)}}
@media (prefers-reduced-motion:reduce){.vl,.vl::after{transition-duration:.01ms!important}}`;
const st = document.createElement('style'); st.id = 'vl-css'; st.textContent = css;
(document.head || document.documentElement).prepend(st);

window.VL = { glass, press, all, spring, feel, refracts: canRefract };
})();
