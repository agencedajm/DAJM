/* AXA, l'expérience RH. Motion design 2026 (reprise du film de 2015, même bande-son).
   Tout est piloté par une timeline GSAP en pause + des fonctions « ambiantes » f(t),
   ce qui rend chaque image déterministe (lecture navigateur et rendu image par image). */
(function () {
  'use strict';
  const W = 1920, H = 1080, DUR = 214.84;
  const IC = window.__ICONS, PP = window.__PORTRAITS;
  const stage = document.getElementById('stage');
  const tl = gsap.timeline({ paused: true });
  const amb = [];      // {t0, t1, f}
  const scenes = [];   // {el, t0, t1}
  const wipes = [];    // {t, dur, el, acc}
  const imgs = [];

  const A = { 1: '#9A7BFF', 2: '#2BD19A', 3: '#FF6FAE', 4: '#33CFFF', 5: '#FF4B3E', 6: '#FFB22E', 7: '#5B8CFF' };
  const RED = '#FF1721', NAVY = '#00008F';
  const SL = 53.56 * Math.PI / 180;                       // angle de la barre AXA
  const DIRV = { x: Math.cos(SL), y: -Math.sin(SL) };      // le long de la barre
  const NRM = { x: Math.sin(SL), y: Math.cos(SL) };        // normale (vers le bas-droite)

  // ---------- utilitaires ----------
  const $ = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const S = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
  const pos = (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const prog = (t, t0, d) => clamp((t - t0) / d, 0, 1);
  const eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const eexpo = p => p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
  const eexpoio = p => p === 0 ? 0 : p === 1 ? 1 : p < .5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2;
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ambient = (t0, t1, f) => amb.push({ t0, t1, f });

  function icon(name, px, swPx, extra) {
    const sw = (swPx * 24 / px).toFixed(3);
    return `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${IC[name]}</svg>`;
  }
  function prep(root) {
    const els = root.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse');
    els.forEach(p => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = '1'; });
    return els;
  }
  function drawIn(root, t, dur, stagger, ease) {
    const els = prep(root);
    tl.to(els, { strokeDashoffset: 0, duration: dur || 1.2, stagger: stagger == null ? .08 : stagger, ease: ease || 'power2.inOut' }, t);
    return els;
  }
  function img(src, cls, parent) { const i = $('img', cls, parent); i.src = src; i.decoding = 'sync'; imgs.push(i); return i; }

  // ---------- scènes et transitions ----------
  function scene(id, t0, t1, o) {
    o = o || {};
    const el = $('div', 'scene', document.getElementById('scenes')); el.id = id; el.style.display = 'none';
    const cam = $('div', 'cam', el);
    const links = S('svg', { width: W, height: H, class: 'links' }, cam);
    const sc = { el, cam, links, t0, t1 };
    scenes.push(sc);
    if (o.drift !== false) tl.fromTo(cam, { scale: 1 }, { scale: o.drift || 1.035, duration: t1 - t0, ease: 'none' }, t0);
    return sc;
  }
  function wipe(t, dur, sc, acc) { wipes.push({ t, dur, el: sc.el, acc }); }
  function xfade(a, b, t, d) {
    d = d || .8;
    gsap.set(b.el, { opacity: 0, scale: .94 });
    tl.to(a.el, { opacity: 0, scale: 1.1, duration: d, ease: 'power2.in' }, t);
    tl.to(b.el, { opacity: 1, scale: 1, duration: d * 1.25, ease: 'expo.out' }, t + d * .35);
  }
  function halfPlane(s) {
    const c = [[0, 0], [W, 0], [W, H], [0, H]], out = [];
    const f = p => p[0] * NRM.x + p[1] * NRM.y - s;
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4], fa = f(a), fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0) !== (fb < 0)) { const k = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return out.length ? 'polygon(' + out.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')' : 'polygon(0 0,0 0,0 0)';
  }

  // ---------- composants ----------
  function title(sc, o) {
    const top = o.top == null ? 610 : o.top, left = o.left == null ? 110 : o.left;
    const b = $('div', 'ctitle', sc.cam); b.style.top = top + 'px'; b.style.left = left + 'px';
    if (o.color) b.style.color = o.color;
    const n = $('div', 'num', b, `<b></b><span>${o.num}</span>`); n.style.color = o.acc;
    const tt = $('div', 't', b); tt.style.fontSize = o.size + 'px';
    o.lines.forEach(l => { const m = $('span', 'mask', tt); $('span', null, m, l); });
    const spans = b.querySelectorAll('.mask>span'), bar = n.querySelector('b'), lab = n.querySelector('span');
    const target = 54 / o.size;
    if (o.small) gsap.set(b, { scale: target, top: 70, left: 110 });
    gsap.set(spans, { yPercent: 115 }); gsap.set(bar, { scaleX: 0 }); gsap.set(lab, { opacity: 0, x: -20 });
    tl.to(bar, { scaleX: 1, duration: .55, ease: 'power3.out' }, o.t);
    tl.to(lab, { opacity: 1, x: 0, duration: .6, ease: 'power3.out' }, o.t + .1);
    tl.to(spans, { yPercent: 0, duration: 1, stagger: .12, ease: 'expo.out' }, o.t + .15);
    if (o.shrink != null) tl.to(b, { x: 110 - left, y: 70 - top, scale: target, duration: 1.1, ease: 'expo.inOut' }, o.shrink);
    return b;
  }

  function keywords(sc, list, acc, tOut) {
    list.forEach((k, i) => {
      const e = $('div', 'kw', sc.cam, k.w); pos(e, k.x, k.y); e.style.fontSize = (k.s || 34) + 'px';
      if (i % 2 === 1) e.style.color = acc;
      gsap.set(e, { xPercent: -50, yPercent: -50, opacity: 0, letterSpacing: '0.7em' });
      tl.to(e, { opacity: k.o || .92, letterSpacing: '0.2em', duration: 1.3, ease: 'expo.out' }, k.t);
      tl.to(e, { opacity: 0, duration: .5, ease: 'power2.in' }, tOut + i * .05);
      const dir = i % 2 ? 1 : -1;
      ambient(k.t, tOut + 1, t => { e.style.translate = `${dir * (t - k.t) * 7}px ${-(t - k.t) * 5}px`; });
    });
  }

  // héros : pictogramme dessiné au trait, halo, anneaux, ombre portée
  function hero(sc, o) {
    const acc = o.acc, sz = o.size || 300;
    const root = $('div', 'hero', sc.cam); pos(root, o.x, o.y);
    const wrap = $('div', null, root); wrap.style.position = 'absolute';
    const fl = $('div', null, wrap); fl.style.position = 'absolute';
    const glow = $('div', 'glow', fl);
    glow.style.background = `radial-gradient(circle, ${hexA(acc, .5)} 0%, ${hexA(acc, .16)} 38%, ${hexA(acc, 0)} 68%)`;
    let ringsG = null, comet = null;
    if (o.rings !== false) {
      const rs = S('svg', { width: 680, height: 680, class: 'rings' }, fl);
      ringsG = S('g', {}, rs);
      const r1 = S('circle', { cx: 340, cy: 340, r: 210, fill: 'none', stroke: 'rgba(255,255,255,.32)', 'stroke-width': 1.5 }, ringsG);
      const r2 = S('circle', { cx: 340, cy: 340, r: 236, fill: 'none', stroke: acc, 'stroke-width': 2.2, 'stroke-dasharray': '1.5 13', 'stroke-linecap': 'round', opacity: .9 }, ringsG);
      const r3 = S('circle', { cx: 340, cy: 340, r: o.orbitR || 300, fill: 'none', stroke: 'rgba(255,255,255,.13)', 'stroke-width': 1.2 }, ringsG);
      comet = S('circle', { cx: 340, cy: 340, r: 210, fill: 'none', stroke: acc, 'stroke-width': 4, 'stroke-linecap': 'round' }, rs);
      [r1, r3].forEach(r => { r.setAttribute('pathLength', 1); r.style.strokeDasharray = '1 1'; r.style.strokeDashoffset = 1; });
      comet.setAttribute('pathLength', 1); comet.style.strokeDasharray = '0 1';
      tl.to([r1, r3], { strokeDashoffset: 0, duration: 1.4, stagger: .15, ease: 'expo.inOut' }, o.t);
      gsap.set(r2, { opacity: 0 }); tl.to(r2, { opacity: .9, duration: 1, ease: 'power1.out' }, o.t + .4);
      tl.to(comet, { strokeDasharray: '.22 .78', duration: 1.2, ease: 'expo.out' }, o.t + .6);
      ambient(o.t, sc.t1, t => { ringsG.style.transform = `rotate(${(t - o.t) * 6}deg)`; ringsG.style.transformOrigin = '340px 340px'; comet.style.transform = `rotate(${(t - o.t) * 55 - 90}deg)`; comet.style.transformOrigin = '340px 340px'; });
    }
    const svgs = [];
    (o.icons || [{ n: o.icon }]).forEach(d => {
      const s = d.s || sz;
      const box = $('div', 'ic', fl, icon(d.n, s, d.sw || o.sw || 12));
      pos(box, -s / 2 + (d.dx || 0), -s / 2 + (d.dy || 0));
      if (d.color) box.style.color = d.color;
      svgs.push(box);
      drawIn(box, o.t + .3 + (d.delay || 0), o.drawDur || 1.6, .1);
    });
    let sh = null;
    if (o.shadow !== false) { sh = $('div', 'shadow', root); sh.style.top = (o.shadowY || sz * .72) + 'px'; gsap.set(sh, { opacity: 0 }); tl.to(sh, { opacity: 1, duration: 1 }, o.t + .5); }
    gsap.set(glow, { scale: .2, opacity: 0 });
    tl.to(glow, { scale: 1, opacity: 1, duration: 1.4, ease: 'expo.out' }, o.t);
    const fa = o.float == null ? 9 : o.float;
    ambient(o.t, sc.t1, t => { const y = Math.sin((t - o.t) * 1.25) * fa; fl.style.translate = `0 ${y}px`; if (sh) sh.style.scale = `${1 - y / 90} 1`; });
    return { root, wrap, fl, glow, svgs, x: o.x, y: o.y };
  }

  function layout(n, hub, o) {
    o = o || {};
    const res = [], cnt = { L: 0, R: 0 };
    for (let i = 0; i < n; i++) cnt[i % 2 ? 'R' : 'L']++;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 'R' : 'L', row = Math.floor(i / 2), k = cnt[side];
      const gap = k > 1 ? Math.min(o.gap || 210, (o.span || 560) / (k - 1)) : 0;
      const y = hub.y + (o.dy == null ? 20 : o.dy) + (row - (k - 1) / 2) * gap;
      const dx = (o.rx || 440) + (o.bulge == null ? 60 : o.bulge) * Math.pow((y - hub.y) / 300, 2);
      res.push({ side, x: hub.x + (side === 'L' ? -dx : dx), y });
    }
    return res;
  }

  function items(sc, hub, defs, acc, o) {
    o = o || {};
    const L = layout(defs.length, hub, o);
    return defs.map((d, i) => {
      const p = Object.assign({}, L[i], d.at || {});
      const g = $('div', 'item ' + p.side, sc.cam); pos(g, p.x, p.y);
      let chip;
      if (d.big != null) { chip = $('div', 'chip big' + (d.word ? ' word' : ''), g, d.word ? d.big : `<span class="cv">${d.big}</span>${d.sup ? '<sup>' + d.sup + '</sup>' : ''}`); }
      else chip = $('div', 'chip', g, icon(d.ic, 38, 2.2));
      chip.style.borderColor = hexA(acc, .65);
      const lab = $('div', 'lab', g, `<span class="in">${d.em ? '<em>' + d.em + '</em>' : ''}${d.label}</span>`);
      const inn = lab.firstChild;
      const cr = d.big != null ? 56 : 40;
      // lien courbe depuis le héros
      const vx = p.x - hub.x, vy = p.y - hub.y, len = Math.hypot(vx, vy), ux = vx / len, uy = vy / len;
      const sx = hub.x + ux * (hub.r || 215), sy = hub.y + uy * (hub.r || 215);
      const ex = p.x - ux * (cr + 10), ey = p.y - uy * (cr + 10);
      const mx = (sx + ex) / 2 - uy * 36 * (p.side === 'L' ? -1 : 1), my = (sy + ey) / 2 + ux * 36 * (p.side === 'L' ? -1 : 1);
      const path = S('path', { d: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`, fill: 'none', stroke: 'rgba(255,255,255,.42)', 'stroke-width': 1.6 }, sc.links);
      path.setAttribute('pathLength', 1); path.style.strokeDasharray = '1 1'; path.style.strokeDashoffset = 1;
      const dot = S('circle', { r: 4.5, fill: acc, opacity: 0 }, sc.links);
      const t = d.t;
      tl.to(path, { strokeDashoffset: 0, duration: .6, ease: 'power2.inOut' }, t);
      gsap.set(chip, { scale: 0 }); tl.to(chip, { scale: 1, duration: .75, ease: 'back.out(2.2)' }, t + .3);
      if (d.big == null) drawIn(chip, t + .4, .9, .06);
      gsap.set(inn, { opacity: 0, x: p.side === 'L' ? 34 : -34 });
      tl.to(inn, { opacity: 1, x: 0, duration: .8, ease: 'expo.out' }, t + .42);
      const tot = path.getTotalLength();
      const ph = rnd();
      ambient(t, sc.t1, tt => { const q = ((tt - t) * .32 + ph) % 1; const pt = path.getPointAtLength(q * tot); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.setAttribute('opacity', (Math.sin(q * Math.PI) * .95 * prog(tt, t + .6, .4)).toFixed(3)); });
      if (d.count != null) { const cv = chip.querySelector('.cv'); ambient(t, sc.t1, tt => { const q = eexpo(prog(tt, t + .3, 1.3)); cv.textContent = Math.round(lerp(d.count, +d.big, q)); }); }
      return { g, chip, path, x: p.x, y: p.y, side: p.side };
    });
  }

  function portrait(parent, name, size, acc) {
    const p = $('div', 'pp', parent);
    const inner = $('div', null, p); inner.style.position = 'absolute';
    const ring = $('div', 'ring', inner); const ph = $('div', 'ph', inner);
    [ring, ph].forEach(e => { e.style.width = e.style.height = size + 'px'; e.style.left = e.style.top = -size / 2 + 'px'; });
    ring.style.color = acc; ring.style.width = ring.style.height = (size + 12) + 'px'; ring.style.left = ring.style.top = -(size + 12) / 2 + 'px';
    img('assets/p/' + name, null, ph);
    return { p, inner, ring };
  }
  function orbit(sc, hub, names, o) {
    const n = names.length, r = o.r || 300, rx = o.rx || r, ry = o.ry || r;
    names.forEach((nm, i) => {
      const P = portrait(sc.cam, nm, o.size || 92, o.acc);
      const a0 = (o.start == null ? -100 : o.start) + i * (o.spread || 360 / n);
      const t = o.t + i * (o.stagger || .5);
      gsap.set(P.inner, { scale: 0 }); gsap.set(P.ring, { scale: 1.6, opacity: 0 });
      tl.to(P.inner, { scale: 1, duration: .8, ease: 'back.out(1.9)' }, t);
      tl.to(P.ring, { scale: 1, opacity: .95, duration: .9, ease: 'expo.out' }, t + .1);
      const sp = o.speed == null ? 3 : o.speed;
      ambient(Math.min(o.t, t) - .01, sc.t1, tt => { const a = (a0 + (tt - o.t) * sp) * Math.PI / 180; P.p.style.left = (hub.x + Math.cos(a) * rx) + 'px'; P.p.style.top = (hub.y + Math.sin(a) * ry) + 'px'; });
    });
  }
  function scatter(sc, list, o) {
    list.forEach((d, i) => {
      const P = portrait(sc.cam, d.n, d.size || 96, o.acc); pos(P.p, d.x, d.y);
      const t = o.t + i * (o.stagger || .5);
      gsap.set(P.inner, { scale: 0 }); gsap.set(P.ring, { scale: 1.6, opacity: 0 });
      tl.to(P.inner, { scale: 1, duration: .8, ease: 'back.out(1.9)' }, t);
      tl.to(P.ring, { scale: 1, opacity: .95, duration: .9, ease: 'expo.out' }, t + .1);
      if (o.to) {
        const l = S('line', { x1: d.x, y1: d.y, x2: o.to.x, y2: o.to.y, stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.4 }, sc.links);
        l.setAttribute('pathLength', 1); l.style.strokeDasharray = '1 1'; l.style.strokeDashoffset = 1;
        tl.to(l, { strokeDashoffset: 0, duration: .7, ease: 'power2.out' }, t);
      }
      const ph = rnd() * 6;
      ambient(t, sc.t1, tt => { P.p.style.translate = `0 ${Math.sin(tt * 1.1 + ph) * 6}px`; });
    });
  }
  function photo(sc, o) {
    const f = $('div', 'photo', sc.cam); pos(f, o.x - o.w / 2, o.y - o.h / 2); f.style.width = o.w + 'px'; f.style.height = o.h + 'px';
    img(o.src, null, f);
    gsap.set(f, { scale: 0, rotation: o.rot - 12 });
    tl.to(f, { scale: 1, rotation: o.rot, duration: .9, ease: 'back.out(1.6)' }, o.t);
  }
  function card(sc, o) {
    const c = $('div', 'card', sc.cam); pos(c, o.x, o.y - 62);
    const ci = $('div', 'ci', c, icon(o.ic, 34, 2.2)); ci.style.color = o.acc;
    const ct = $('div', 'ct', c, o.text);
    gsap.set(c, { opacity: 0, x: 120, rotationY: -25, transformPerspective: 1400 });
    tl.to(c, { opacity: 1, x: 0, rotationY: 0, duration: 1.1, ease: 'expo.out' }, o.t);
    drawIn(ci, o.t + .3, .9, .05);
    return c;
  }

  // boîte 3D (faces CSS)
  function box(parent, w, h, d, f) {
    f = f || {};
    const b = $('div', 'box', parent);
    const mk = (cls, ww, hh, tr) => { const e = $('div', cls || '', b); e.style.width = ww + 'px'; e.style.height = hh + 'px'; e.style.transform = `translate(-50%,-50%) ${tr}`; return e; };
    const o = { el: b };
    o.front = mk(f.front, w, h, `translateZ(${d / 2}px)`);
    o.back = mk(f.back || f.side, w, h, `rotateY(180deg) translateZ(${d / 2}px)`);
    o.right = mk(f.right || f.side, d, h, `rotateY(90deg) translateZ(${w / 2}px)`);
    o.left = mk(f.left || f.side, d, h, `rotateY(-90deg) translateZ(${w / 2}px)`);
    o.top = mk(f.top, w, d, `rotateX(90deg) translateZ(${h / 2}px)`);
    return o;
  }
  function counterText(el, t0, dur, a, b, fmt) { ambient(t0 - .01, t0 + dur + 200, t => { el.innerHTML = fmt(Math.round(lerp(a, b, eexpo(prog(t, t0, dur))))); }); }

  // ---------- couches globales ----------
  const bgL = document.getElementById('bg');
  const ambs = {};
  [['org', A[4]], ['blk', '#7E8CFF'], [1, A[1]], [2, A[2]], [3, A[3]], [4, A[4]], [5, A[5]], [6, A[6]], [7, A[7]], ['end', '#5B8CFF']].forEach(([k, c]) => {
    const d = $('div', 'amb', bgL);
    const a = $('i', null, d), b = $('i', null, d);
    a.style.background = `radial-gradient(closest-side, ${hexA(c, .34)}, ${hexA(c, 0)})`; pos(a, 1500, 250);
    b.style.background = `radial-gradient(closest-side, ${hexA(c, .22)}, ${hexA(c, 0)})`; pos(b, 300, 900);
    ambs[k] = d;
    ambient(0, DUR, t => { a.style.translate = `${Math.sin(t * .13) * 120}px ${Math.cos(t * .11) * 90}px`; b.style.translate = `${Math.cos(t * .09) * 140}px ${Math.sin(t * .12) * 80}px`; });
  });
  function ambTo(k, t, d) { Object.keys(ambs).forEach(o => tl.to(ambs[o], { opacity: o == k ? 1 : 0, duration: d || 1.2, ease: 'power1.inOut' }, t)); }

  const dotsL = document.getElementById('dots');
  for (let i = 0; i < 46; i++) {
    const d = $('div', 'dot', dotsL); const x0 = rnd() * W, y0 = rnd() * H, sp = 6 + rnd() * 16, s = .5 + rnd() * 1.2, op = .12 + rnd() * .4, ph = rnd() * 9;
    d.style.opacity = op; d.style.scale = s;
    ambient(0, DUR, t => { const y = ((y0 - t * sp) % H + H) % H; d.style.translate = `${x0 + Math.sin(t * .3 + ph) * 30}px ${y}px`; });
  }

  // =====================================================================
  // 0. INTRO (fond blanc, logo, flashback, AXA France, 4 équipes HRBP)
  // =====================================================================
  const intro = scene('intro', 0, 11.7, { drift: 1.02 });
  intro.el.style.background = 'radial-gradient(110% 100% at 50% 45%, #FFFFFF 40%, #E9ECF6 100%)';
  {
    const c = intro.cam;
    // grande barre rouge qui devient la barre du logo
    const slash = $('div', null, c); slash.style.cssText = `position:absolute;left:0;top:0;background:${RED};transform-origin:0 0`;
    const LG = 380, lx = 960 - LG / 2, ly = 540 - LG / 2;
    const logoBox = $('div', null, c); logoBox.style.cssText = `position:absolute;left:${lx}px;top:${ly}px;width:${LG}px;height:${LG}px`;
    img('assets/axa_logo.svg', null, logoBox).style.cssText = 'width:100%;height:100%;display:block';
    const tgt = { cx: lx + LG * .7645, cy: ly + LG * .277, L: LG * .6886, T: LG * .0451 };
    gsap.set(logoBox, { opacity: 0, scale: .9 });
    tl.to(logoBox, { opacity: 1, scale: 1, duration: .7, ease: 'expo.out' }, 1.45);
    ambient(0, 11.7, t => {
      const p1 = eexpo(prog(t, .15, .8)), p2 = eexpoio(prog(t, .9, .9));
      const cx = lerp(960, tgt.cx, p2), cy = lerp(540, tgt.cy, p2), L = lerp(2700 * p1, tgt.L, p2), T = lerp(26, tgt.T, p2);
      slash.style.width = L + 'px'; slash.style.height = T + 'px';
      slash.style.transform = `translate(${cx}px,${cy}px) rotate(${-53.56}deg) translate(${-L / 2}px,${-T / 2}px)`;
      slash.style.opacity = t > 2.1 ? 0 : 1;
    });
    // logo à gauche + titre
    tl.to(logoBox, { x: -560, scale: .62, duration: 1.2, ease: 'expo.inOut' }, 2.2);
    const tg = $('div', null, c); tg.style.cssText = 'position:absolute;left:700px;top:380px;color:#00008F';
    const t1 = $('div', 'serif', tg, '<span class="mask"><span>L’expérience RH</span></span>'); t1.style.cssText = 'font-weight:600;font-size:128px;line-height:1.05;letter-spacing:-.015em';
    const t2 = $('div', null, tg, 'Flashback'); t2.style.cssText = `font-weight:700;font-size:32px;letter-spacing:.5em;text-transform:uppercase;color:${RED};margin-top:18px`;
    const tline = $('div', null, tg); tline.style.cssText = 'display:flex;align-items:center;gap:26px;margin-top:34px;font-weight:600;font-size:40px;letter-spacing:.04em';
    tline.innerHTML = '<span>2012</span><i style="position:relative;display:block;width:520px;height:3px;background:rgba(0,0,143,.18)"><b style="position:absolute;left:0;top:0;height:3px;width:100%;background:#00008F;transform-origin:0 50%;transform:scaleX(0)"></b><u style="position:absolute;top:-9px;left:0;width:21px;height:21px;border-radius:50%;background:' + RED + ';margin-left:-10px"></u></i><span>2015</span>';
    gsap.set(t1.querySelector('.mask>span'), { yPercent: 110 }); gsap.set([t2, tline], { opacity: 0, y: 24 });
    tl.to(t1.querySelector('.mask>span'), { yPercent: 0, duration: 1.1, ease: 'expo.out' }, 2.6);
    tl.to(t2, { opacity: 1, y: 0, duration: .9, ease: 'expo.out' }, 2.9);
    tl.to(tline, { opacity: 1, y: 0, duration: .9, ease: 'expo.out' }, 3.05);
    const bar = tline.querySelector('b'), knob = tline.querySelector('u');
    ambient(3, 4.9, t => { const p = eio(prog(t, 3.2, 1.4)); bar.style.transform = `scaleX(${p})`; knob.style.left = (p * 520) + 'px'; });
    tl.to([tg, logoBox], { opacity: 0, y: -40, duration: .55, ease: 'power2.in', stagger: .05 }, 4.55);

    // cube AXA France
    const p3 = $('div', 'p3d', c); p3.style.cssText += ';left:0;top:0;width:1920px;height:1080px';
    const cw = $('div', 'g3d', p3); cw.style.cssText = 'position:absolute;left:960px;top:500px';
    const cube = box(cw, 230, 230, 230, { front: 'face-logo', side: 'face-logo', top: '' });
    cube.top.style.background = '#1B1BA8';
    gsap.set(cw, { scale: 0 });
    tl.to(cw, { scale: 1, duration: 1.1, ease: 'back.out(1.6)' }, 4.9);
    ambient(4.8, 8.8, t => { cube.el.style.transform = `rotateX(-20deg) rotateY(${-30 + (t - 4.8) * 38}deg)`; });
    const cap = $('div', null, c); cap.style.cssText = 'position:absolute;left:0;width:1920px;top:770px;text-align:center;color:#00008F';
    cap.innerHTML = '<div class="serif" style="font-weight:600;font-size:66px">AXA France</div><div style="font-size:28px;letter-spacing:.18em;text-transform:uppercase;margin-top:10px;opacity:.7">Au plus près des clients internes</div>';
    gsap.set(cap.children, { opacity: 0, y: 30 });
    tl.to(cap.children, { opacity: 1, y: 0, duration: 1, stagger: .15, ease: 'expo.out' }, 5.3);
    // collaborateurs qui gravitent
    const ppl = [];
    for (let i = 0; i < 26; i++) {
      const d = $('div', null, c, icon('user-round', 30, 2.4)); d.style.cssText = `position:absolute;left:0;top:0;color:${i % 5 === 0 ? RED : '#00008F'};opacity:0`;
      ppl.push({ d, a: rnd() * Math.PI * 2, r: 330 + rnd() * 200, s: .3 + rnd() * .4 });
    }
    ambient(5.4, 8.8, t => ppl.forEach((q, i) => {
      const p = prog(t, 5.4 + i * .03, 1), out = prog(t, 8.1, .5);
      const a = q.a + (t - 5.4) * q.s, r = q.r * (1 - .25 * eio(prog(t, 6, 2)));
      q.d.style.transform = `translate(${960 + Math.cos(a) * r * 1.35 - 15}px,${500 + Math.sin(a) * r * .62 - 15}px)`;
      q.d.style.opacity = (eexpo(p) * (1 - out) * .85).toFixed(3);
    }));
    tl.to(cap.children, { opacity: 0, y: -20, duration: .4, ease: 'power2.in' }, 8.0);
    tl.to(cw, { scale: 0, duration: .45, ease: 'back.in(1.6)' }, 8.15);
    // 4 équipes HRBP
    const xs = [-540, -180, 180, 540];
    xs.forEach((dx, i) => {
      const w = $('div', 'g3d', p3); w.style.cssText = `position:absolute;left:960px;top:470px`;
      const cb = box(w, 130, 130, 130, { front: 'face-logo', side: 'face-logo' }); cb.top.style.background = '#1B1BA8';
      gsap.set(w, { scale: 0 });
      tl.to(w, { scale: 1, x: dx, duration: 1.1, ease: 'expo.out' }, 8.45 + i * .08);
      ambient(8.4, 11.7, t => { cb.el.style.transform = `rotateX(-22deg) rotateY(${-35 + Math.sin(t * 1.4 + i) * 14}deg)`; w.style.translate = `0 ${Math.sin(t * 2 + i * 1.3) * 7}px`; });
      const u = $('div', null, c, icon('users', 52, 2.6)); u.style.cssText = `position:absolute;left:${960 + dx - 26}px;top:300px;color:#00008F`;
      drawIn(u, 9.0 + i * .1, .9, .05);
    });
    const hr = $('div', null, c); hr.style.cssText = 'position:absolute;left:0;width:1920px;top:640px;display:flex;justify-content:center;align-items:baseline;gap:30px;color:#00008F';
    hr.innerHTML = `<span class="serif hrn" style="font-weight:600;font-size:190px;line-height:1;color:${RED}">0</span><span class="serif" style="font-weight:600;font-size:84px">équipes HRBP</span>`;
    gsap.set(hr.children, { opacity: 0, y: 40 });
    tl.to(hr.children, { opacity: 1, y: 0, duration: 1, stagger: .12, ease: 'expo.out' }, 8.9);
    counterText(hr.querySelector('.hrn'), 9.0, .9, 0, 4, v => v);
  }

  // =====================================================================
  // 0b. ORGANISATION : direction Culture, Innovation & Formation
  // =====================================================================
  const org = scene('org', 10.9, 22.7);
  wipe(10.9, .8, org, A[4]);
  ambTo('org', 10.9);
  {
    title(org, { num: 'Une nouvelle direction', lines: ['Culture, Innovation', '& Formation'], size: 96, acc: A[4], t: 11.5, top: 360, left: 900, shrink: 14.3 });
    const H0 = hero(org, { x: 600, y: 580, icon: 'lighthouse', size: 330, acc: A[4], t: 11.8, sw: 11 });
    // faisceau
    const beam = $('div', null, H0.fl);
    beam.style.cssText = `position:absolute;left:0;top:-118px;width:1300px;height:420px;margin-top:-210px;transform-origin:0 50%;
      background:linear-gradient(90deg, rgba(255,255,255,.55), rgba(255,255,255,.12) 45%, rgba(255,255,255,0) 85%);clip-path:polygon(0 49%,100% 0,100% 100%,0 51%);mix-blend-mode:screen`;
    gsap.set(beam, { opacity: 0, rotation: -40 });
    tl.to(beam, { opacity: .9, rotation: -14, duration: 1.4, ease: 'expo.out' }, 12.6);
    tl.to(beam, { rotation: -12, duration: .9, ease: 'expo.inOut' }, 15.6);
    tl.to(beam, { rotation: 0, duration: .9, ease: 'expo.inOut' }, 17.0);
    tl.to(beam, { rotation: 12, duration: .9, ease: 'expo.inOut' }, 18.4);
    tl.to(beam, { rotation: -6, duration: 1.6, ease: 'sine.inOut' }, 20.0);
    ambient(12, 22.7, t => { beam.style.scale = `${1 + Math.sin(t * 7) * .01} 1`; });
    card(org, { x: 1160, y: 330, ic: 'users', text: 'Direction du développement social', acc: A[4], t: 15.75 });
    card(org, { x: 1160, y: 545, ic: 'coins', text: 'Finance et performance RH', acc: A[4], t: 17.15 });
    card(org, { x: 1160, y: 760, ic: 'folder-open', text: 'Administration du personnel', acc: A[4], t: 18.55 });
  }

  // =====================================================================
  // 0c. LES 7 AXES : tour de briques 3D
  // =====================================================================
  const blk = scene('blk', 21.9, 33.3, { drift: 1.02 });
  xfade(org, blk, 21.9, .8);
  ambTo('blk', 21.9);
  const AX = [
    [1, 'Développer l’orientation client'], [2, 'Anticiper les besoins en compétences et talents'], [3, 'Garantir la diversité et l’excellence des expertises'],
    [4, 'Impulser de nouveaux modes d’apprentissage'], [5, 'Développer le leadership'], [6, 'Favoriser de nouveaux modes de travail'], [7, 'Une DRH moderne, tournée vers le business']];
  {
    title(blk, { num: '7 axes, une ambition', lines: ['Des projets qui transforment', 'l’entreprise'], size: 96, acc: '#AEB8FF', t: 22.2, small: true });
    const p3 = $('div', 'p3d', blk.cam); p3.style.cssText += ';left:0;top:0;width:1920px;height:1080px';
    const push = $('div', null, p3); push.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px;transform-style:preserve-3d;transform-origin:1010px 330px';
    const g = $('div', 'g3d', push); g.style.cssText = 'position:absolute;left:1010px;top:800px';
    const times = [22.7, 23.75, 24.55, 25.45, 26.35, 27.45, 28.55];
    const hh = 66;
    AX.forEach(([n, lab], i) => {
      const w = 1060 - i * 62, d = 230 - i * 10;
      const s = box(g, w, hh, d, { front: 'fr', side: 'sd', top: 'tp', back: 'bk' });
      s.el.classList.add('slab');
      s.front.innerHTML = `<i style="background:${A[n]}"></i><span class="n">0${n}</span><span>${lab}</span>`;
      s.el.style.transform = `translateY(${-i * hh}px)`;
      const holder = $('div', null, g); holder.style.cssText = 'position:absolute;left:0;top:0;transform-style:preserve-3d'; holder.appendChild(s.el);
      gsap.set(holder, { y: -620, opacity: 0 });
      tl.to(holder, { y: 0, opacity: 1, duration: .85, ease: 'back.out(1.25)' }, times[i]);
    });
    const ch = $('div', null, g); ch.style.cssText = 'position:absolute;left:0;top:0;transform-style:preserve-3d';
    const cube = box(ch, 150, 150, 150, { front: 'face-logo', side: 'face-logo' }); cube.top.style.background = '#1B1BA8';
    cube.el.style.transform = `translateY(${-6 * hh - hh / 2 - 75}px)`;
    gsap.set(ch, { y: -700, opacity: 0 });
    tl.to(ch, { y: 0, opacity: 1, duration: .9, ease: 'bounce.out' }, 29.6);
    // onde d'impact
    const ring = $('div', null, blk.cam); ring.style.cssText = `position:absolute;left:1010px;top:300px;width:0;height:0`;
    const rr = $('div', null, ring); rr.style.cssText = `position:absolute;left:-200px;top:-60px;width:400px;height:120px;border-radius:50%;border:3px solid ${RED}`;
    gsap.set(rr, { scale: .2, opacity: 0 });
    tl.to(rr, { scale: 1.6, opacity: .9, duration: .25, ease: 'power2.out' }, 30.05);
    tl.to(rr, { scale: 2.6, opacity: 0, duration: .9, ease: 'power2.out' }, 30.3);
    ambient(21.9, 33.3, t => { g.style.transform = `rotateX(-19deg) rotateY(${-24 + Math.sin((t - 21.9) * .45) * 8}deg)`; });
    tl.to(push, { scale: 1.22, y: 120, duration: 2.2, ease: 'power2.in' }, 30.8);
  }

  // =====================================================================
  // CHAPITRES
  // =====================================================================
  function chapter(o) {
    const sc = scene(o.id, o.t0, o.t1);
    const acc = o.acc;
    if (o.wipe) wipe(o.t0, .8, sc, acc);
    if (o.amb != null) ambTo(o.amb, o.t0);
    const hub = { x: 960, y: 560, r: o.hubR || 215 };
    if (o.big) title(sc, { num: o.num, lines: o.title, size: o.size || 100, acc, t: o.tTitle, shrink: o.tShrink });
    else title(sc, { num: o.num, lines: o.title, size: 96, acc, t: o.tTitle, small: true });
    let H0 = null;
    if (o.hero) {
      H0 = hero(sc, Object.assign({ x: hub.x, y: hub.y, acc }, o.hero));
      if (o.big && o.heroPark !== false) {
        const pk = o.heroPark || { x: 0, y: -150, s: .72 };
        gsap.set(H0.wrap, { x: pk.x, y: pk.y, scale: pk.s });
        tl.to(H0.wrap, { x: 0, y: 0, scale: 1, duration: 1.2, ease: 'expo.inOut' }, o.tShrink);
      }
    }
    if (o.kw) keywords(sc, o.kw, acc, o.kwOut);
    if (o.items) items(sc, o.hubItems || hub, o.items, acc, o.layout);
    if (o.people) orbit(sc, hub, o.people.names, Object.assign({ acc, r: 300 }, o.people));
    if (o.after) o.after(sc, H0, hub);
    return sc;
  }
  const KW = (a) => a.map(([w, x, y, s, t]) => ({ w, x, y, s, t }));

  // ---- 01 Orientation client ----
  const c1 = chapter({
    id: 'c1', t0: 32.4, t1: 48.7, wipe: true, amb: 1, acc: A[1], num: '01', big: true,
    title: ['Développer', 'l’orientation client'], size: 104, tTitle: 33.1, tShrink: 37.0,
    kw: KW([['Avantage concurrentiel', 1380, 180, 38, 33.6], ['Service', 520, 230, 40, 34.2], ['Apprentissage', 1600, 390, 34, 34.8], ['Compétences relationnelles', 420, 410, 28, 35.4], ['Satisfaction', 1520, 590, 44, 36.0]]), kwOut: 37.0,
    hero: { t: 33.4, icons: [{ n: 'armchair', s: 300, dy: 40 }, { n: 'crown', s: 150, dy: -150, delay: .5 }] },
    items: [{ ic: 'gamepad-2', label: 'Esprit de service, le jeu', t: 37.9 }, { ic: 'concierge-bell', label: 'Esprit de service, l’école', t: 38.8 }, { ic: 'compass', label: 'Séminaires chaînes de la valeur', t: 42.6 }],
    people: { names: PP.orient, t: 40.8, stagger: .9, start: -150, spread: 52 },
    after(sc, H0) { const cr = H0.svgs[1]; ambient(33, 48.7, t => { cr.style.translate = `0 ${Math.sin(t * 2.1) * 6}px`; cr.style.rotate = `${Math.sin(t * 1.3) * 4}deg`; }); }
  });

  // ---- 02 Compétences et talents ----
  const c2 = chapter({
    id: 'c2', t0: 47.9, t1: 64.5, wipe: true, amb: 2, acc: A[2], num: '02', big: true,
    title: ['Anticiper les besoins', 'en compétences et talents'], size: 96, tTitle: 48.6, tShrink: 53.0,
    kw: KW([['Projection de carrière', 1380, 180, 36, 49.3], ['Anticipation', 540, 230, 42, 50.0], ['Transparence', 1600, 390, 34, 50.7], ['Besoins de l’entreprise', 400, 410, 30, 51.4], ['Adéquation compétences et métiers', 1400, 590, 26, 52.1]]), kwOut: 53.0,
    hero: { t: 48.9, icon: 'telescope', size: 320 },
    items: [{ ic: 'sprout', label: 'Plans de succession', t: 56.0 }, { ic: 'badge-check', label: 'Processus de nomination', t: 57.1 }, { ic: 'map-pin', label: 'Sites métiers', t: 59.6 }, { ic: 'rocket', label: 'Démarches compétences', t: 61.3 }],
    people: { names: PP.anticip, t: 57.6, stagger: 1.0, start: -60, spread: 70 },
    after(sc, H0) { const s = H0.svgs[0]; ambient(48, 64.5, t => { s.style.rotate = `${Math.sin(t * .8) * 5}deg`; }); }
  });

  // ---- 03 Diversité et expertises ----
  const c3 = chapter({
    id: 'c3', t0: 63.7, t1: 70.8, wipe: true, amb: 3, acc: A[3], num: '03', big: true,
    title: ['Garantir la diversité des ressources', 'et l’excellence des expertises'], size: 78, tTitle: 64.4, tShrink: 67.9,
    kw: KW([['Réseaux sociaux', 1400, 180, 36, 64.9], ['Inclusion', 520, 230, 44, 65.5], ['Accompagnement', 1600, 390, 32, 66.1], ['Intégration', 400, 410, 36, 66.7], ['Réactivité', 1500, 580, 30, 67.3]]), kwOut: 68.3,
    hero: { t: 64.6, icon: 'gem', size: 170, rings: false, sw: 9 },
    after(sc, H0) {
      const s = S('svg', { width: 700, height: 700, viewBox: '-350 -350 700 700' }, null);
      s.style.cssText = 'position:absolute;left:-350px;top:-350px;overflow:visible';
      H0.fl.insertBefore(s, H0.fl.children[1]);
      const pers = [];
      [0, 60, 120].forEach((rot, i) => {
        const g = S('g', { transform: `rotate(${rot})` }, s);
        const e = S('ellipse', { cx: 0, cy: 0, rx: 270, ry: 92, fill: 'none', stroke: 'rgba(255,255,255,.6)', 'stroke-width': 2.2 }, g);
        e.setAttribute('pathLength', 1); e.style.strokeDasharray = '1 1'; e.style.strokeDashoffset = 1;
        tl.to(e, { strokeDashoffset: 0, duration: 1.4, ease: 'expo.inOut' }, 64.8 + i * .15);
        const p = S('g', { opacity: 0 }, g);
        S('circle', { r: 17, fill: '#fff' }, p); S('circle', { r: 7, cy: -4, fill: A[3] }, p); S('path', { d: 'M-9 9 a9 7 0 0 1 18 0', fill: A[3] }, p);
        tl.to(p, { opacity: 1, duration: .6 }, 65.6 + i * .2);
        pers.push({ p, ph: i * 2.1 });
      });
      ambient(64.6, 70.8, t => pers.forEach(q => { const a = t * 1.1 + q.ph; q.p.setAttribute('transform', `translate(${Math.cos(a) * 270},${Math.sin(a) * 92}) rotate(${0})`); }));
    }
  });

  const c3a = chapter({
    id: 'c3a', t0: 70.0, t1: 78.6, acc: A[3], num: '03 · Marque employeur', title: ['Une marque employeur qui rayonne'], tTitle: 70.3,
    hero: { t: 70.3, icon: 'trophy', size: 290 },
    items: [
      { big: '12', sup: 'e', count: 48, label: 'au classement des meilleurs sites carrières', t: 71.0 },
      { big: 'Label', word: true, label: '“Happy Trainees” 2014 et 2015', t: 71.8 },
      { big: '6', sup: 'e', count: 36, label: 'au classement Potential Park', t: 72.6 },
      { big: '11', sup: 'e', count: 44, label: 'du palmarès de la féminisation du SBF 120', t: 73.4 },
      { big: 'Top Com', word: true, label: 'Trophée marque employeur, février 2015', t: 74.2 }],
    layout: { rx: 470, bulge: 30 },
    after(sc, H0) {
      const rays = $('div', null, H0.fl); rays.style.cssText = `position:absolute;left:-330px;top:-330px;width:660px;height:660px;border-radius:50%;
        background:repeating-conic-gradient(from 0deg, rgba(255,255,255,.13) 0 5deg, rgba(255,255,255,0) 5deg 15deg);-webkit-mask-image:radial-gradient(closest-side, #000 30%, transparent 100%);mask-image:radial-gradient(closest-side, #000 30%, transparent 100%)`;
      H0.fl.insertBefore(rays, H0.fl.children[1]);
      gsap.set(rays, { opacity: 0, scale: .5 }); tl.to(rays, { opacity: 1, scale: 1, duration: 1.4, ease: 'expo.out' }, 70.9);
      ambient(70, 78.6, t => { rays.style.rotate = `${t * 9}deg`; });
      photo(sc, { src: 'assets/p/photo_topcom.webp', x: 1540, y: 880, w: 300, h: 248, rot: -4, t: 75.0 });
    }
  });
  xfade(c3, c3a, 70.0);

  const c3b = chapter({
    id: 'c3b', t0: 77.8, t1: 90.6, acc: A[3], num: '03 · Inclusion', title: ['Une entreprise inclusive'], tTitle: 78.1,
    hero: { t: 78.2, icon: 'flower-2', size: 300 },
    items: [
      { ic: 'badge-check', label: 'Renouvellement du label Diversité', t: 79.6 }, { ic: 'rainbow', label: 'Charte Autre Cercle', t: 80.4 },
      { ic: 'users-round', label: 'Alliance pour la jeunesse, coaching RH', t: 81.2 }, { ic: 'ribbon', label: 'Collecte de dons Sidaction', t: 82.0 },
      { ic: 'equal', label: 'Fondation Égalité-Mixité', t: 82.8 }, { ic: 'repeat-2', label: 'Reverse mentoring', t: 83.6 }, { ic: 'mic', label: 'Forum Elle Active', t: 84.4 }],
    people: { names: PP.inclus, t: 82.2, stagger: .8, start: -90, spread: 72 },
    after(sc, H0) { const s = H0.svgs[0]; ambient(78, 90.6, t => { s.style.scale = 1 + Math.sin(t * 1.6) * .025; }); }
  });
  xfade(c3a, c3b, 77.8);

  const c3c = chapter({
    id: 'c3c', t0: 89.8, t1: 104.8, acc: A[3], num: '03 · Expertises', title: ['La diversité des expertises'], tTitle: 90.1,
    hero: { t: 90.2, icon: 'megaphone', size: 290 },
    items: [
      { ic: 'pen-tool', label: 'École des régleurs et souscripteurs', t: 91.4 }, { ic: 'graduation-cap', label: 'Campus management', t: 92.3 },
      { ic: 'messages-square', label: 'Valorisation des parcours syndicaux', t: 93.2 }, { big: '8', count: 0, label: 'recrutements externes de dirigeants', t: 94.1 },
      { ic: 'briefcase', label: 'Cursus AEP, A2P et AGA', t: 95.0 }, { ic: 'signpost', label: 'Villages métiers et forums mobilité groupe', t: 95.9 }],
    people: { names: PP.expert, t: 96.8, stagger: .5, size: 84 },
    after(sc, H0) {
      const s = S('svg', { width: 300, height: 300, viewBox: '-150 -150 300 300' }, H0.fl); s.style.cssText = 'position:absolute;left:30px;top:-200px;overflow:visible';
      const arcs = [0, 1, 2].map(i => S('path', { d: `M${40 + i * 34},-${50 + i * 26} A ${70 + i * 40} ${70 + i * 40} 0 0 1 ${40 + i * 34},${50 + i * 26}`, fill: 'none', stroke: i === 1 ? A[3] : '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0 }, s));
      ambient(91.2, 104.8, t => arcs.forEach((a, i) => { const q = ((t * 1.4) - i * .22) % 1; a.setAttribute('opacity', (Math.sin(clamp(q, 0, 1) * Math.PI) * .9 * prog(t, 91.2, .6)).toFixed(3)); }));
    }
  });
  xfade(c3b, c3c, 89.8);

  // ---- 04 Apprentissage ----
  const c4 = chapter({
    id: 'c4', t0: 104.0, t1: 118.4, wipe: true, amb: 4, acc: A[4], num: '04', big: true,
    title: ['Impulser de nouveaux', 'modes d’apprentissage'], size: 100, tTitle: 104.6, tShrink: 107.4,
    after(sc) {
      const y = $('div', 'serif', sc.cam, '2000'); y.style.cssText = `position:absolute;left:1240px;top:150px;font-weight:600;font-size:250px;line-height:1;color:transparent;-webkit-text-stroke:3px ${A[4]};letter-spacing:-.02em`;
      gsap.set(y, { opacity: 0, x: 60 }); tl.to(y, { opacity: 1, x: 0, duration: 1, ease: 'expo.out' }, 104.5);
      counterText(y, 104.6, 1.1, 2000, 2014, v => v);
      tl.to(y, { opacity: 0, y: -60, duration: .6, ease: 'power2.in' }, 107.1);
      // lockup Culture & Innovation Formation
      const lk = $('div', 'lockup', sc.cam); pos(lk, 960, 560);
      const mark = S('svg', { width: 150, height: 150, viewBox: '-75 -75 150 150' }, lk);
      ['#E8891B', '#D7263D', '#7B3FA0', '#21B5E8'].forEach((c, i) => {
        const a0 = -45 + i * 70, a1 = a0 + 62, r = 52, rr = a => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r];
        const [x0, y0] = rr(a0 + 45 + 20), [x1, y1] = rr(a1 + 45 + 20);
        const p = S('path', { d: `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`, fill: 'none', stroke: c, 'stroke-width': 26, 'stroke-linecap': 'butt' }, mark);
        p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = 1;
        tl.to(p, { strokeDashoffset: 0, duration: .7, ease: 'power3.out' }, 108.0 + i * .14);
      });
      $('div', 'tx', lk, '<span>Culture &amp;</span><span>Innovation</span><span class="f">FORMATION</span>');
      gsap.set(lk, { xPercent: -50, yPercent: -50, scale: .7, opacity: 0 });
      tl.to(lk, { scale: 1, opacity: 1, duration: 1.1, ease: 'expo.out' }, 107.7);
      ambient(107.7, 118.4, t => { lk.style.translate = `0 ${Math.sin(t * 1.2) * 6}px`; });
      keywords(sc, KW([['Innovation', 560, 280, 40, 108.4], ['Digital', 1420, 220, 44, 108.9], ['Proximité', 360, 820, 34, 109.4], ['Échanges', 1560, 830, 38, 109.9], ['Développement personnel', 960, 960, 30, 110.4]]), A[4], 111.0);
      // anneau de portraits
      const names = PP.cif, n = names.length;
      names.forEach((nm, i) => {
        const a = (-90 + i * 360 / n) * Math.PI / 180, x = 960 + Math.cos(a) * 700, yy = 590 + Math.sin(a) * 330;
        const P = portrait(sc.cam, nm, 104, A[4]); pos(P.p, x, yy);
        const l = S('line', { x1: 960 + Math.cos(a) * 420, y1: 560 + Math.sin(a) * 150 + 15, x2: x - Math.cos(a) * 60, y2: yy - Math.sin(a) * 60, stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.4 }, sc.links);
        l.setAttribute('pathLength', 1); l.style.strokeDasharray = '1 1'; l.style.strokeDashoffset = 1;
        const t = 111.2 + i * .36;
        tl.to(l, { strokeDashoffset: 0, duration: .6, ease: 'power2.out' }, t);
        gsap.set(P.inner, { scale: 0 }); gsap.set(P.ring, { scale: 1.6, opacity: 0 });
        tl.to(P.inner, { scale: 1, duration: .8, ease: 'back.out(1.9)' }, t + .2);
        tl.to(P.ring, { scale: 1, opacity: .95, duration: .9, ease: 'expo.out' }, t + .3);
        const ph = rnd() * 6; ambient(t, 118.4, tt => { P.p.style.translate = `0 ${Math.sin(tt * 1.1 + ph) * 6}px`; });
      });
    }
  });

  const c4b = chapter({
    id: 'c4b', t0: 117.6, t1: 134.7, acc: A[4], num: '04 · Formation', title: ['Des modes de formation innovants'], tTitle: 117.9,
    hero: { t: 118.0, icon: 'flask-conical', size: 290 },
    items: [
      { ic: 'message-circle-more', label: 'Forums économiques et sociaux', t: 119.2 }, { ic: 'route', label: 'Digital Tour', t: 120.0 },
      { ic: 'share-2', label: 'Conférences réseaux sociaux', t: 120.8 }, { ic: 'calendar', label: 'Digital Week', t: 121.6 },
      { ic: 'mouse-pointer-click', label: 'Enquête Digital Ready', t: 122.4 }, { ic: 'gamepad-2', label: 'Serious game “Do you speak digital”', t: 123.2 },
      { ic: 'coffee', label: 'Cafés digitaux', t: 124.0 }],
    people: { names: PP.tube, t: 124.8, start: 20 },
    after(sc, H0) {
      const s = S('svg', { width: 200, height: 420, viewBox: '-100 -380 200 420' }, H0.fl); s.style.cssText = 'position:absolute;left:-100px;top:-380px;overflow:visible';
      const bub = [];
      for (let i = 0; i < 14; i++) bub.push({ c: S('circle', { r: 4 + rnd() * 9, fill: i % 3 ? '#fff' : A[4], opacity: 0 }, s), x: (rnd() - .5) * 60, sp: .25 + rnd() * .35, ph: rnd() });
      ambient(118.8, 134.7, t => bub.forEach(b => { const q = ((t - 118.8) * b.sp + b.ph) % 1; b.c.setAttribute('cx', b.x + Math.sin(q * 12 + b.ph * 6) * 10); b.c.setAttribute('cy', 40 - q * 380); b.c.setAttribute('opacity', (Math.sin(q * Math.PI) * .9 * prog(t, 118.8, .8)).toFixed(3)); }));
      const tk = $('div', 'ticker', sc.cam, '<b>E-learning</b>·<b>Coaching</b>·<b>Formations classiques</b>·<b>Immersion</b>'); tk.style.top = '955px';
      gsap.set(tk.children, { opacity: 0, y: 20 });
      tl.to(tk.children, { opacity: 1, y: 0, duration: .8, stagger: .5, ease: 'expo.out' }, 125.2);
      tl.to(tk, { opacity: 0, duration: .5 }, 128.5);
      const q = $('div', 'quote', sc.cam, '“Chacun devient acteur du changement et de sa propre évolution.”'); q.style.top = '940px';
      gsap.set(q, { opacity: 0, y: 30 }); tl.to(q, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out' }, 129.1);
    }
  });
  xfade(c4, c4b, 117.6);

  // ---- 05 Leadership ----
  const peak = { x: 860, y: 520 };
  const c5 = chapter({
    id: 'c5', t0: 133.9, t1: 148.4, wipe: true, amb: 5, acc: A[5], num: '05', big: true,
    title: ['Développer', 'le leadership'], size: 112, tTitle: 134.5, tShrink: 138.4,
    kw: KW([['Inspiration', 1380, 170, 40, 135.0], ['Ouverture', 540, 220, 36, 135.7], ['Coopération', 1600, 380, 36, 136.4], ['Transversalité', 420, 400, 40, 137.1], ['Réactivité', 1520, 560, 32, 137.8]]), kwOut: 139.0,
    hero: { t: 134.7, icon: 'mountain-snow', size: 600, rings: false, sw: 14, float: 0, shadow: false, y: 745 },
    heroPark: { x: 330, y: 60, s: .72 },
    hubItems: { x: peak.x, y: peak.y - 70, r: 70 },
    layout: { rx: 470, gap: 230, dy: -10 },
    items: [{ ic: 'zap', label: 'Pilote “Digital Accelerator”', t: 142.0, at: { side: 'L', x: 560, y: 330 } }, { ic: 'message-square-reply', label: '“Why should anyone be led by me?”', t: 143.0, at: { side: 'R', x: 1330, y: 300 } }, { ic: 'chart-column', label: 'Crescendo', t: 144.0, at: { side: 'R', x: 1400, y: 540 } }],
    after(sc, H0) {
      H0.root.style.top = '745px';
      const fw = $('div', null, sc.cam); fw.style.cssText = `position:absolute;left:${peak.x - 35}px;top:${peak.y - 150}px;color:#fff`;
      const fl = $('div', null, fw, icon('flag', 160, 10)); fl.style.cssText = `position:absolute;left:0;top:0;transform-origin:27px 147px`;
      fl.querySelector('svg').style.color = A[5];
      gsap.set(fw, { opacity: 0 }); tl.to(fw, { opacity: 1, duration: .2 }, 141.0);
      drawIn(fl, 141.0, 1.0, .1);
      ambient(141, 148.4, t => { fl.style.transform = `skewY(${Math.sin(t * 3.2) * 3}deg)`; });
      scatter(sc, [{ n: PP.lead[0], x: 600, y: 600 }, { n: PP.lead[1], x: 1110, y: 200, size: 90 }, { n: PP.lead[2], x: 1420, y: 770 }], { acc: A[5], t: 143.6, stagger: .6 });
    }
  });

  const c5b = chapter({
    id: 'c5b', t0: 147.6, t1: 158.2, acc: A[5], num: '05 · Managers', title: ['Des managers ouverts et connectés'], tTitle: 148.0,
    hero: { t: 148.2, icon: 'chess-queen', size: 290 },
    items: [{ ic: 'crown', label: '“Expérience Manager”', t: 149.4 }, { ic: 'star', label: 'Young Talents “AXA#Y”', t: 150.3 }, { ic: 'calendar-check', label: 'Vendredis des managers', t: 151.2 }, { ic: 'messages-square', label: 'Ateliers feedback', t: 152.1 }],
    people: { names: PP.lead.slice(3), t: 152.9, stagger: .7, start: -120, spread: 80 },
    after(sc, H0) {
      const s = S('svg', { width: 260, height: 160, viewBox: '-130 -150 260 160' }, H0.fl); s.style.cssText = 'position:absolute;left:-130px;top:-330px;overflow:visible';
      const arcs = [0, 1, 2].map(i => S('path', { d: `M${-(34 + i * 30)},${-(i * 22)} A ${48 + i * 42} ${48 + i * 42} 0 0 1 ${34 + i * 30},${-(i * 22)}`, fill: 'none', stroke: i === 1 ? A[5] : '#fff', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0 }, s));
      ambient(149, 158.2, t => arcs.forEach((a, i) => { const q = ((t * 1.1) - i * .2) % 1; a.setAttribute('opacity', (Math.sin(clamp(q, 0, 1) * Math.PI) * .95 * prog(t, 149.4, .6)).toFixed(3)); }));
    }
  });
  xfade(c5, c5b, 147.6);

  // ---- 06 Modes de travail ----
  const c6 = chapter({
    id: 'c6', t0: 157.4, t1: 172.8, wipe: true, amb: 6, acc: A[6], num: '06', big: true,
    title: ['Favoriser de nouveaux modes', 'et environnements de travail'], size: 92, tTitle: 158.0, tShrink: 160.6,
    kw: KW([['Transformation de l’entreprise', 1380, 170, 28, 158.4], ['Équilibre', 540, 220, 42, 158.9], ['Acteur du changement', 1580, 380, 30, 159.4], ['Bien-être', 420, 400, 40, 159.9]]), kwOut: 160.6,
    items: [{ ic: 'users-round', label: 'Générations Y et Z', em: 'Évolution', t: 161.0 }, { ic: 'scale', label: 'Équilibre vie pro, vie perso', em: 'Attente', t: 162.4 }, { ic: 'smartphone', label: 'Nouveaux usages', em: 'Usages', t: 165.4 }, { ic: 'layers', label: 'Multiplication des projets', em: 'Organisation', t: 166.7 }],
    after(sc) {
      // horloge-engrenage dessinée
      const H0 = hero(sc, { x: 960, y: 560, acc: A[6], t: 158.3, icons: [], rings: true });
      gsap.set(H0.wrap, { x: 0, y: -150, scale: .72 }); tl.to(H0.wrap, { x: 0, y: 0, scale: 1, duration: 1.2, ease: 'expo.inOut' }, 160.6);
      const s = S('svg', { width: 400, height: 400, viewBox: '-200 -200 400 400' }, H0.fl); s.style.cssText = 'position:absolute;left:-200px;top:-200px;overflow:visible';
      const face = S('circle', { r: 128, fill: 'none', stroke: '#fff', 'stroke-width': 12 }, s);
      const ticks = S('g', {}, s);
      for (let i = 0; i < 40; i++) { const a = i * 9 * Math.PI / 180; S('line', { x1: Math.cos(a) * 150, y1: Math.sin(a) * 150, x2: Math.cos(a) * 176, y2: Math.sin(a) * 176, stroke: i % 5 ? 'rgba(255,255,255,.8)' : A[6], 'stroke-width': i % 5 ? 7 : 11, 'stroke-linecap': 'round' }, ticks); }
      const hm = S('line', { x1: 0, y1: 14, x2: 0, y2: -100, stroke: '#fff', 'stroke-width': 11, 'stroke-linecap': 'round' }, s);
      const hh = S('line', { x1: 0, y1: 10, x2: 0, y2: -62, stroke: A[6], 'stroke-width': 13, 'stroke-linecap': 'round' }, s);
      S('circle', { r: 13, fill: '#fff' }, s);
      drawIn(s, 158.5, 1.4, .02);
      ambient(158.3, 172.8, t => { const k = (t - 158.3); hm.setAttribute('transform', `rotate(${k * 160})`); hh.setAttribute('transform', `rotate(${k * 13 + 40})`); ticks.setAttribute('transform', `rotate(${-k * 6})`); });
    }
  });

  const c6b = chapter({
    id: 'c6b', t0: 172.0, t1: 187.4, acc: A[6], num: '06 · Qualité de vie', title: ['Le bien-être au travail'], tTitle: 172.3,
    hero: { t: 172.4, icon: 'heart-handshake', size: 300 },
    items: [{ ic: 'users', label: 'Charte pour mieux travailler ensemble', t: 173.5 }, { ic: 'leaf', label: 'Accords qualité de vie au travail et prévention du stress', t: 174.5 }, { ic: 'house-wifi', label: 'Accord sur le télétravail', t: 175.6 }, { ic: 'briefcase-business', label: 'Charte QVT pour le personnel commercial', t: 176.7 }],
    layout: { dy: -40 },
    people: { names: PP.bien, t: 177.4, stagger: .6, start: -135, spread: 90 },
    after(sc, H0) {
      const s = H0.svgs[0]; ambient(172.4, 187.4, t => { const b = Math.pow(Math.max(0, Math.sin(t * 5.2)), 12); s.style.scale = 1 + b * .06; });
      const st = $('div', 'stat', sc.cam); pos(st, 700, 930);
      const ds = S('svg', { width: 120, height: 120, viewBox: '0 0 120 120' }, st);
      S('circle', { cx: 60, cy: 60, r: 50, fill: 'none', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 14 }, ds);
      const arc = S('circle', { cx: 60, cy: 60, r: 50, fill: 'none', stroke: A[6], 'stroke-width': 14, 'stroke-linecap': 'round', transform: 'rotate(-90 60 60)', pathLength: 100 }, ds);
      arc.style.strokeDasharray = '0 100';
      const v = $('div', 'v', st, '0 %'); $('div', 'c', st, 'des collaborateurs de la DRH en télétravail');
      gsap.set(st, { opacity: 0, y: 30, yPercent: -50 }); tl.to(st, { opacity: 1, y: 0, duration: .9, ease: 'expo.out' }, 178.8);
      ambient(178.8, 187.4, t => { const p = eexpo(prog(t, 179.0, 1.6)); arc.style.strokeDasharray = `${(13 * p).toFixed(2)} 100`; v.innerHTML = Math.round(13 * p) + '&nbsp;%'; });
    }
  });
  xfade(c6, c6b, 172.0);

  // ---- 07 DRH moderne ----
  const c7 = chapter({
    id: 'c7', t0: 186.6, t1: 199.7, wipe: true, amb: 7, acc: A[7], num: '07', big: true,
    title: ['Une DRH moderne', 'et tournée vers le business'], size: 96, tTitle: 187.2, tShrink: 190.0,
    kw: KW([['Engagée', 1400, 170, 46, 187.7], ['En mouvement', 540, 220, 38, 188.3], ['Au service du business', 1450, 400, 32, 188.9]]), kwOut: 190.0,
    hero: { t: 187.5, icons: [{ n: 'fan', s: 300 }, { n: 'users-round', s: 96, color: A[7], sw: 7, delay: .6 }] },
    items: [
      { ic: 'file-check', label: 'Topas, simplification de la paie et recentrage des activités ADP', t: 190.6 }, { ic: 'shuffle', label: 'Missions transversales', t: 191.2 },
      { ic: 'users-round', label: 'Création des HRBP', t: 191.8 }, { ic: 'layout-grid', label: 'Portail RH et communautés One', t: 192.4 },
      { ic: 'map', label: 'Tour de France Reflex Shareplan', t: 193.0 }, { ic: 'moon-star', label: 'O’Connor', t: 193.6 },
      { ic: 'globe', label: 'Nouvel espace mobilité', t: 194.2 }, { ic: 'user-check', label: 'Pro DV', t: 194.8 }],
    layout: { gap: 190, span: 600, rx: 450, bulge: 40, dy: 30 },
    people: { names: PP.drh, t: 195.2, stagger: .24, size: 80, speed: 5 },
    after(sc, H0) { const f = H0.svgs[0]; ambient(187.5, 199.7, t => { f.style.rotate = `${(t - 187.5) * 70}deg`; }); }
  });

  const c7b = chapter({
    id: 'c7b', t0: 198.9, t1: 206.5, acc: A[7], num: '07 · Digital', title: ['Une DRH digitale et réactive'], tTitle: 199.2,
    hero: { t: 199.3, icon: 'alarm-clock', size: 290 },
    items: [
      { ic: 'presentation', label: 'Vendredis des formations', t: 199.9 }, { ic: 'bird', label: 'Live tweet recrutement', t: 200.45 },
      { ic: 'mail-open', label: 'Dématérialisation des courriers', t: 201.0 }, { ic: 'vote', label: 'Vote électronique', t: 201.55 },
      { ic: 'code-xml', label: 'HR Hackathon', t: 202.1 }, { ic: 'smartphone', label: 'Rem on line', t: 202.65 }],
    people: { names: PP.digit, t: 203.0, stagger: .32, size: 84 },
    after(sc, H0) { const s = H0.svgs[0]; ambient(199.3, 206.5, t => { const e = Math.max(0, Math.sin(t * 2.2)); s.style.rotate = `${Math.sin(t * 38) * 6 * e * e}deg`; }); }
  });
  xfade(c7, c7b, 198.9);

  // =====================================================================
  // OUTRO : mur de portraits + phrase de fin, puis logo
  // =====================================================================
  const out = scene('outro', 205.7, 212.5, { drift: 1.0 });
  wipe(205.7, .8, out, '#FFFFFF');
  ambTo('end', 205.7);
  {
    const all = [].concat(PP.wall, PP.drh, PP.cif, PP.expert, PP.orient, PP.inclus, PP.digit, PP.lead, PP.bien, PP.anticip);
    const p3 = $('div', 'p3d', out.cam); p3.style.cssText += ';left:0;top:0;width:1920px;height:1080px;perspective:1800px';
    const g = $('div', 'g3d', p3); g.style.cssText = 'position:absolute;left:960px;top:540px';
    const cols = 13, rows = 7, cell = 150, accs = [A[1], A[2], A[3], A[4], A[5], A[6], A[7]];
    let k = 0;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
      const nm = all[k % all.length]; k++;
      const x = (cI - (cols - 1) / 2) * cell, y = (r - (rows - 1) / 2) * cell;
      const P = portrait(g, nm, 118, accs[(r * 3 + cI) % 7]); pos(P.p, x, y);
      const d = Math.hypot(x / 1.6, y);
      cells.push({ P, d, z: (rnd() - .5) * 220 });
    }
    cells.sort((a, b) => a.d - b.d);
    cells.forEach((c, i) => {
      gsap.set(c.P.inner, { scale: 0 }); gsap.set(c.P.ring, { opacity: 0 });
      const t = 206.0 + i * .014;
      tl.to(c.P.inner, { scale: 1, duration: .7, ease: 'back.out(1.7)' }, t);
      tl.to(c.P.ring, { opacity: .8, duration: .6 }, t + .1);
      c.P.p.style.transform = `translateZ(${c.z}px)`;
    });
    ambient(205.7, 212.5, t => { const k2 = t - 205.7; g.style.transform = `translateZ(${-420 + k2 * 70}px) rotateX(${10 - k2 * 1.2}deg) rotateY(${-12 + k2 * 2.8}deg)`; });
    const veil = $('div', null, out.cam); veil.style.cssText = 'position:absolute;inset:0;background:radial-gradient(52% 30% at 50% 50%, rgba(0,0,90,.97) 0%, rgba(0,0,90,.9) 50%, rgba(0,0,90,0) 100%)';
    gsap.set(veil, { opacity: 0 }); tl.to(veil, { opacity: 1, duration: .9 }, 206.3);
    const tx = $('div', null, out.cam); tx.style.cssText = 'position:absolute;left:0;width:1920px;top:400px;text-align:center';
    tx.innerHTML = `<div class="serif mask" style="font-style:italic;font-weight:400;font-size:74px"><span>Ensemble,</span></div><div class="serif mask" style="font-weight:600;font-size:100px;line-height:1.1"><span>poursuivons l’expérience RH AXA</span></div>
      <div style="display:flex;justify-content:center;margin-top:30px"><i style="display:block;width:260px;height:12px;background:${RED};transform:skewX(-36deg);transform-origin:0 50%"></i></div>`;
    const sp = tx.querySelectorAll('.mask>span'), ul = tx.querySelector('i');
    gsap.set(sp, { yPercent: 115 }); gsap.set(ul, { scaleX: 0 });
    tl.to(sp, { yPercent: 0, duration: 1.1, stagger: .25, ease: 'expo.out' }, 206.5);
    tl.to(ul, { scaleX: 1, duration: .8, ease: 'expo.out' }, 207.6);
  }
  const end = scene('end', 211.6, DUR + 1, { drift: 1.02 });
  wipe(211.6, .8, end, A[7]);
  end.el.style.background = 'radial-gradient(110% 100% at 50% 45%, #FFFFFF 40%, #E9ECF6 100%)';
  {
    const LG = 300; const lb = $('div', null, end.cam); lb.style.cssText = `position:absolute;left:${960 - LG / 2}px;top:${470 - LG / 2}px;width:${LG}px;height:${LG}px`;
    img('assets/axa_logo.svg', null, lb).style.cssText = 'width:100%;height:100%;display:block';
    gsap.set(lb, { opacity: 0, scale: .85 }); tl.to(lb, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out' }, 212.0);
    const tt = $('div', 'serif', end.cam, 'L’expérience RH'); tt.style.cssText = 'position:absolute;left:0;width:1920px;text-align:center;top:690px;color:#00008F;font-weight:600;font-size:52px';
    gsap.set(tt, { opacity: 0, y: 20 }); tl.to(tt, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 212.6);
  }

  // =====================================================================
  // HUD (chapitre en cours)
  // =====================================================================
  const CH = [[1, 32.4, 47.9, 'Orientation client'], [2, 47.9, 63.7, 'Compétences et talents'], [3, 63.7, 104.0, 'Diversité et expertises'], [4, 104.0, 133.9, 'Apprentissage'], [5, 133.9, 157.4, 'Leadership'], [6, 157.4, 186.6, 'Modes de travail'], [7, 186.6, 205.7, 'DRH moderne']];
  const hud = document.getElementById('hud');
  const chap = $('div', 'chap', hud, '<div class="n"><span class="cur">01</span> <small>/ 07</small></div><div class="ticks"></div>');
  const ticks = chap.querySelector('.ticks'), cur = chap.querySelector('.cur');
  const tb = CH.map(c => { const i = $('i', null, ticks); const b = $('b', null, i); b.style.background = A[c[0]]; return b; });
  const brand = $('div', 'brand', hud); img('assets/axa_logo.svg', null, brand); $('span', null, brand, 'L’expérience RH');
  gsap.set(hud, { opacity: 0 });
  tl.to(hud, { opacity: 1, duration: .8 }, 33.2);
  tl.to(hud, { opacity: 0, duration: .5 }, 205.6);
  tl.to(brand, { opacity: 0, duration: .5 }, 124.6); tl.to(brand, { opacity: 1, duration: .6 }, 134.8);
  ambient(32, 206, t => {
    let ci = 0; CH.forEach((c, i) => { if (t >= c[1]) ci = i; });
    cur.textContent = '0' + CH[ci][0]; cur.style.color = A[CH[ci][0]];
    tb.forEach((b, i) => { const c = CH[i]; b.style.transform = `scaleX(${t >= c[2] ? 1 : t < c[1] ? 0 : (t - c[1]) / (c[2] - c[1])})`; });
  });

  // =====================================================================
  // barres de transition (signature AXA)
  // =====================================================================
  const vig = document.getElementById('vignette');
  gsap.set(vig, { opacity: 0 }); tl.to(vig, { opacity: 1, duration: .8 }, 10.9); tl.to(vig, { opacity: 0, duration: .8 }, 211.6);
  const wl = document.getElementById('wipes');
  const barR = $('div', 'wbar', wl), barA = $('div', 'wbar', wl);
  barR.style.background = RED; barR.style.height = '70px';
  barA.style.height = '16px';

  tl.to({}, { duration: DUR }, 0);

  // =====================================================================
  // rendu
  // =====================================================================
  function render(t) {
    t = clamp(t, 0, DUR);
    tl.seek(t, false);
    for (const s of scenes) s.el.style.display = (t >= s.t0 && t < s.t1) ? '' : 'none';
    let active = null;
    for (const w of wipes) {
      if (t >= w.t && t < w.t + w.dur) active = w;
      else w.el.style.clipPath = '';
    }
    if (active) {
      const p = eio(prog(t, active.t, active.dur)), s = -260 + p * (2186 + 520);
      active.el.style.clipPath = halfPlane(s);
      const place = (b, off, th) => { const c = s + off; b.style.display = ''; b.style.transform = `translate(${NRM.x * c}px,${NRM.y * c}px) rotate(-53.56deg) translate(-1700px,${-th / 2}px)`; };
      place(barR, 0, 70); place(barA, 58, 16); barA.style.background = active.acc;
    } else { barR.style.display = 'none'; barA.style.display = 'none'; }
    for (const a of amb) a.f(clamp(t, a.t0, a.t1));
  }

  window.__DUR = DUR;
  window.__render = render;
  window.__ready = Promise.all([document.fonts.ready].concat(imgs.map(i => i.decode().catch(() => { }))));
  render(0);
})();
