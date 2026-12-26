import { site, groups, services, steps, stats, zones, locations } from '../shared/data.js';
import { NetSim } from './net-sim.js';
import { SafetyDemo } from './safety-net.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const PAL = { ink: '#12171E', bone: '#EEEAE3', lift: '#6B7886', signal: '#F2521B', signalLight: '#FFB08F', steel: '#C9D1D9', cord: 'rgba(238,234,227,0.82)', knot: '#EEEAE3', weight: '#3C4753', weightHi: '#8E9BA8' };
const $ = (s, r = document) => r.querySelector(s);
const byId = (id) => document.getElementById(id);
const svc = (slug) => services.find((s) => s.slug === slug);
const svcUrl = (slug) => `${site.url}/services/${slug}/`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- content ---------- */
function renderContent() {
  const verbs = ['Measure', 'Material', 'Mount', 'Maintain'];
  const photos = ['36', '30', '7', '48'];
  const specs = [
    [['Visit', 'Free, in every service area'], ['Measured', 'Every opening'], ['Recorded', 'Photographs of the problem'], ['Quote', 'Written, the same day']],
    [['Mesh', '25, 50 or 75 mm HDPE, UV-stabilised'], ['Or', 'Transparent nylon monofilament'], ['Fixings', 'Stainless hooks, tensioned border rope'], ['Spelled out', 'Mesh, material, anchoring, warranty']],
    [['Cut', 'To size in our workshop'], ['Visit', 'One; two to three hours for a balcony'], ['Anchors', 'Concrete beams or columns, never plaster or glass'], ['Holes', '6 mm, sealed; no part rusts']],
    [['Photos', 'Every anchor'], ['Warranty', 'Card for material and workmanship'], ['Reminder', 'Annual inspection date'], ['Life', 'Five to seven years for HDPE; a damaged panel is replaced, not the net']],
  ];
  byId('rail').innerHTML = steps.map((s, i) => `
    <li class="sheet">
      <div class="sheet__n"><b>${s.n}</b><span>${esc(s.name)}</span></div>
      <h3 class="sheet__verb">${esc(verbs[i])}</h3>
      <div class="sheet__plate"><img class="sheet__photo" src="../shared/img/work/${photos[i]}.webp" alt="" loading="lazy" decoding="async" width="1080" height="1350"></div>
      <p class="sheet__text">${esc(s.text)}</p>
      <dl class="spec">${specs[i].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    </li>`).join('');

  const problems = [
    ['Pigeons on the balcony', 'bird-netting'], ['Sparrows in the duct', 'duct-area-netting'], ['Mosquitoes at night', 'mosquito-netting'],
    ['Children or pets on a high floor', 'balcony-safety-nets', 'invisible-grill'], ['Cockroaches in the kitchen', 'cockroach-control'], ['Termites', 'termite-treatment'],
  ];
  const opts = byId('finder-options'), panel = byId('finder-panel');
  opts.innerHTML = problems.map((p, i) => `<button type="button" role="tab" id="tab-${i}" aria-selected="${i === 0}" aria-controls="finder-panel">${esc(p[0])}</button>`).join('');
  const show = (i) => {
    const [, slug, also] = problems[i]; const s = svc(slug);
    opts.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    panel.setAttribute('aria-labelledby', `tab-${i}`);
    panel.innerHTML = `
      <div>
        <h3>${esc(s.name)}</h3>
        <p class="short">${esc(s.short)}</p>
        <p class="intro">${esc(s.intro)}</p>
        <p class="more"><a href="${svcUrl(slug)}">Read about ${esc(s.name.toLowerCase())}</a>${also ? ` or <a href="${svcUrl(also)}">${esc(svc(also).name.toLowerCase())}</a>` : ''}</p>
      </div>
      <dl class="spec">${s.features.slice(0, 5).map((f, k) => `<div><dt>${k === 0 ? 'Includes' : ''}</dt><dd>${esc(f)}</dd></div>`).join('')}</dl>`;
  };
  opts.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show([...opts.children].indexOf(b)); });
  opts.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const bs = [...opts.children]; const i = bs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
    const n = (i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length; show(n); bs[n].focus(); e.preventDefault();
  });
  show(0);

  byId('catalogue').innerHTML = groups.map((g) => {
    const list = services.filter((s) => s.group === g.slug);
    return `<div class="catalogue__group"><h3>${esc(g.name)}<small>${esc(g.blurb)}</small></h3>
      <ul class="catalogue__list">${list.map((s) => `<li class="${s.featured ? 'lead' : ''}"><a href="${svcUrl(s.slug)}">${esc(s.name)}</a></li>`).join('')}</ul></div>`;
  }).join('');

  byId('zones-grid').innerHTML = zones.map((z) => `<div class="zone"><h3>${esc(z.name)}</h3><p>${esc(z.text)}</p></div>`).join('');
  byId('zones-list').innerHTML = zones.map((z) => `<b>${esc(z.name)}</b> ${locations.filter((l) => l.zone === z.slug).map((l) => esc(l.name)).join(', ')}.`).join(' ');

  byId('foot-contact').innerHTML = `
    <dt>Call</dt><dd>${site.phones.map((p, i) => `<a href="tel:${site.phoneLinks[i]}">${p}</a>`).join('<br>')}</dd>
    <dt>WhatsApp</dt><dd><a class="wa" href="https://wa.me/${site.whatsapp}" rel="noopener">Message us on WhatsApp</a></dd>
    <dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd>
    <dt>Office</dt><dd>${esc(site.headOffice.name)}<br>${site.headOffice.lines.map(esc).join('<br>')}</dd>
    <dt>Hours</dt><dd>${esc(site.hours)}</dd>`;
  byId('foot-stats').innerHTML = stats.map((s) => `<div><dt>${s.value}${s.suffix}</dt><dd>${esc(s.label)}</dd></div>`).join('');
  byId('licence').textContent = site.licence;
}

/* ---------- hero net ---------- */
const MESH = {
  25: { px: 1.1, text: '25 mm mesh is for sparrows and mynas, and for the duct shafts where small birds nest.' },
  50: { px: 1.35, text: '50 mm is the pigeon net. In black or transparent nylon it disappears against the sky from a normal viewing distance.' },
  75: { px: 1.6, text: '75 mm is the open mesh for crows and kites over terraces and sheds.' },
};

async function initHero() {
  const hero = $('.hero'), canvas = $('.hero__net'), staticSvg = $('.hero__static'), caption = $('.hero__caption');
  let view = null; let sim = null; let unit = 1; let mesh = 50; let visible = true; let w = 0, h = 0;
  const wantGL = !params.has('nowebgl') && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  try {
    if (wantGL) { const { NetGL } = await import('./net-webgl.js'); view = new NetGL(canvas, PAL); }
    else { const { NetCanvas } = await import('./net-canvas.js'); view = new NetCanvas(canvas, PAL); }
  } catch (err) {
    try { const { NetCanvas } = await import('./net-canvas.js'); view = new NetCanvas(canvas, PAL); } catch { view = null; }
  }
  if (!view) { canvas.hidden = true; staticSvg.hidden = false; caption.textContent = MESH[50].text; return; }
  hero.dataset.renderer = view.constructor.name;

  const isCanvas = view.constructor.name === 'NetCanvas'; let skipFrame = false;
  const rebuild = () => {
    const vs = view.viewSize(w, h);
    const metres = Math.min(2.2, Math.max(1.1, w / 720)); // the viewport spans about this many real metres
    unit = vs.w / metres;
    const cheaper = isCanvas ? 2.2 : 1; // Canvas 2D has no GPU: coarser grid, half rate
    sim = new NetSim({ width: vs.w * 0.94, height: vs.h * 0.9, spacing: (mesh / 1000) * unit * cheaper, hookSpacing: 0.22 * unit, pretension: 1, borderPretension: 0.992 });
    sim.hookLen = 0.028 * unit; sim.hookDot = 0.0025 * unit;
    view.setSim(sim, MESH[mesh].px);
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect(); const nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw === w && nh === h) return; w = nw; h = nh; view.resize(w, h); rebuild();
  };
  resize(); addEventListener('resize', resize);

  // mesh picker
  $('.meshpick').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mesh]'); if (!b) return;
    mesh = +b.dataset.mesh; $('.meshpick').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    caption.textContent = MESH[mesh].text; rebuild();
  });
  caption.textContent = MESH[mesh].text;

  // pointer: hover pulls softly, drag grabs; touch-action pan-y keeps vertical scrolling native
  const plane = (e) => { const r = canvas.getBoundingClientRect(); return view.toPlane(e.clientX - r.left, e.clientY - r.top); };
  let grabbing = false;
  canvas.addEventListener('pointerdown', (e) => {
    const p = plane(e); if (sim.startGrab(p.x, p.y, 0.26 * unit, 0.36 * unit)) { grabbing = true; canvas.classList.add('is-grabbing'); try { canvas.setPointerCapture(e.pointerId); } catch {} }
    sim.hover = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = plane(e);
    if (grabbing) sim.moveGrab(p.x, p.y);
    else if (!reduced && e.pointerType === 'mouse') sim.hover = { x: p.x, y: p.y, r: 0.18 * unit, depth: 0.11 * unit };
  });
  const release = () => { grabbing = false; sim.endGrab(); sim.hover = null; canvas.classList.remove('is-grabbing'); };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.addEventListener('pointerleave', () => { if (!grabbing) sim.hover = null; });

  // pigeon
  const pigeon = $('.pigeon'); let pigeonTimer = 0; let flying = false;
  const flyPigeon = () => {
    if (reduced || !window.gsap || !visible || document.hidden || grabbing || flying) { schedulePigeon(); return; }
    flying = true; pigeon.hidden = false;
    const cx = w * (0.38 + Math.random() * 0.32), cy = h * (0.2 + Math.random() * 0.3);
    const o = { x: w + 90, y: cy + (Math.random() - 0.5) * h * 0.25, sx: 1, rot: 0 };
    const draw = () => { pigeon.style.transform = `translate(${o.x - 29}px, ${o.y - 20}px) rotate(${o.rot}deg) scale(${o.sx}, 1)`; };
    const tl = gsap.timeline({ onUpdate: draw, onComplete: () => { pigeon.hidden = true; flying = false; schedulePigeon(); } });
    tl.to(o, { x: cx, duration: 1.9, ease: 'power1.in' }, 0)
      .to(o, { y: cy, duration: 1.9, ease: 'sine.inOut' }, 0)
      .to(o, { rot: 6, duration: 1.9, ease: 'sine.inOut' }, 0)
      .add(() => { const p = view.toPlane(cx, cy); sim.impulse(p.x, p.y, 0.28 * unit, 3.4 * unit); }, 1.9)
      .to(o, { x: cx + 26, y: cy + 10, rot: 24, duration: 0.18, ease: 'power2.out' }, 1.9)
      .set(o, { sx: -1, rot: -18 }, 2.08)
      .to(o, { x: w + 120, y: cy - h * 0.32, duration: 1.5, ease: 'power2.in' }, 2.1)
      .to(o, { rot: -6, duration: 1.5, ease: 'sine.out' }, 2.1);
  };
  const schedulePigeon = () => { clearTimeout(pigeonTimer); pigeonTimer = setTimeout(flyPigeon, 6500 + Math.random() * 4500); };
  if (!reduced) setTimeout(flyPigeon, 3200);

  // loop
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0 });
  io.observe(hero);
  let last = performance.now(), acc = 0;
  const env = { dt: 1 / 60, gravity: [0, -0.22, 0], wind: reduced ? 0 : 0.28, damping: 0.975, iterations: 6 };
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) { last = now; return; }
    acc = Math.min(acc + (now - last) / 1000, 1 / 20); last = now;
    while (acc >= env.dt) { sim.step(env); acc -= env.dt; }
    if (isCanvas) { skipFrame = !skipFrame; if (skipFrame) return; }
    view.render();
  };
  requestAnimationFrame(frame);

  // one orchestrated intro
  if (window.gsap && !reduced) {
    gsap.ticker.lagSmoothing(0);
    const tl = gsap.timeline();
    tl.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'power2.out' }, 0.2)
      .from('.hero__title .line', { yPercent: 105, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'power3.out' }, 0.25)
      .from(['.hero__lead', '.hero__cta', '.hero__panel'], { opacity: 0, y: 12, duration: 0.9, stagger: 0.08, ease: 'power2.out' }, 0.7);
    setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 3500);
  }
}

/* ---------- safety demonstration ---------- */
function initSafety() {
  const canvas = $('.safety__canvas'), btn = byId('drop'), state = $('.safety__state');
  const demo = new SafetyDemo(canvas, PAL, reduced);
  let started = false, visible = false, dropped = false;
  const resize = () => { const r = canvas.getBoundingClientRect(); if (r.width) demo.resize(Math.round(r.width), Math.round(r.height)); };
  const drop = () => { demo.drop(); dropped = true; btn.textContent = 'Drop again'; state.textContent = 'Falling'; };
  demo.onSettle = () => { state.textContent = 'Settled. An illustration, not a test.'; };
  btn.addEventListener('click', drop);
  const io = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; resize(); if (!reduced) setTimeout(() => { if (!dropped) drop(); }, 700); }
  }, { threshold: 0.3 });
  io.observe(canvas);
  addEventListener('resize', resize);
  let last = performance.now(), acc = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!started || !visible || document.hidden) { last = now; return; }
    acc = Math.min(acc + (now - last) / 1000, 1 / 20); last = now;
    while (acc >= 1 / 60) { demo.step(); acc -= 1 / 60; if (demo.weight && !demo.weight.settled && demo.weight.z < 0.05 && state.textContent === 'Falling') state.textContent = 'Caught. The net gives, sways and settles.'; }
    demo.render();
  };
  requestAnimationFrame(frame);
}

/* ---------- before and after ---------- */
function initCompare() {
  const root = byId('compare'), range = $('.compare__range', root), before = byId('draw-before'), after = byId('draw-after');
  const set = (v) => root.style.setProperty('--split', v);
  range.addEventListener('input', () => set(range.value));
  set(range.value);
  // two balcony openings in the crop (viewBox 300x400): quad clockwise from railing top-left, rail = railing top edge,
  // wall = the wall face below the slab where droppings streak. The third balcony's opening is hidden by the slab above, so it is left alone.
  const openings = [
    { quad: [[89, 82], [202, 76], [202, 4], [89, 10]], rail: [[86, 82], [205, 76]], wall: null },
    { quad: [[89, 304], [207, 298], [207, 192], [89, 198]], rail: [[86, 304], [209, 298]], wall: [[92, 194], [204, 188]] },
  ];
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // perched pigeon, feet at (0,0), facing +x
  const perched = (x, y, s, flip) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip ? -s : s} ${s})">
    <path d="M-7.5 -2.2 C-9.5 -4.5 -8 -8.5 -4 -9.6 C-1 -10.4 2.6 -9.4 4.4 -7.6 L5.2 -10.2 C5.6 -11.8 7.6 -12.2 8.6 -11 L9.6 -9.6 L12.6 -9 L9.9 -8.2 C9.2 -6 8 -4.4 6 -3.2 C3.6 -1.6 0.4 -1 -2.4 -1.4 L-6 -0.6 L-10.8 1.2 L-8.4 -1.6 Z" fill="#12171E"/>
    <path d="M-1.6 -1.3 l0.5 1.6 M1.4 -1.6 l0.4 1.7" stroke="#12171E" stroke-width="0.6" fill="none"/>
    <circle cx="7.4" cy="-10" r="0.45" fill="#EEEAE3"/></g>`;
  // bird in flight, wings up
  const flying = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#12171E"><path d="M0 0 C-4 -1.4 -8 -1 -11 1 L-14 2.6 C-10 1.6 -6 1.8 -2 3 L0 3.2 L2.2 3 C6 1.8 10 1.6 14 2.4 L11 0.8 C8 -1.2 4 -1.4 0 0 Z"/><path d="M-1.2 -0.6 C-3.4 -4 -3 -8 -0.6 -11 C-0.2 -7.4 0.6 -4 1.4 -0.8 Z"/><path d="M0.8 1.2 l-5.2 0.6 l0.4 1.2 l4.8 -0.6 Z"/></g>`;
  let b = '';
  for (const o of openings) {
    const [r1, r2] = o.rail; const n = 2 + Math.floor(rnd() * 2);
    const slots = [0.14, 0.42, 0.7, 0.88].sort(() => rnd() - 0.5).slice(0, n);
    for (const t of slots) { const [x, y] = lerp(r1, r2, t); b += perched(x, y + 0.6, 1.25 + rnd() * 0.25, rnd() > 0.5); }
    if (o.wall) {
      const [w1, w2] = o.wall;
      for (let i = 0; i < 34; i++) {
        const t = rnd(); const [x, y] = lerp(w1, w2, t); const len = 6 + rnd() * 26;
        b += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(rnd() - 0.5).toFixed(1)} ${(len / 2).toFixed(1)} ${(rnd() - 0.5).toFixed(1)} ${len.toFixed(1)}" stroke="#F3EEE4" stroke-width="${(0.6 + rnd() * 1.1).toFixed(1)}" stroke-linecap="round" opacity="${(0.35 + rnd() * 0.4).toFixed(2)}" fill="none"/>`;
        if (rnd() > 0.5) b += `<ellipse cx="${(x + (rnd() - 0.5) * 3).toFixed(1)}" cy="${(y + 1.5).toFixed(1)}" rx="${(1 + rnd() * 1.6).toFixed(1)}" ry="${(0.5 + rnd() * 0.6).toFixed(1)}" fill="#F3EEE4" opacity="${(0.5 + rnd() * 0.4).toFixed(2)}"/>`;
      }
    }
  }
  b += flying(252, 44, 1.3);
  before.innerHTML = b;
  let a = `<defs><pattern id="netpat" width="4.2" height="4.2" patternUnits="userSpaceOnUse" patternTransform="skewY(-3)"><path d="M0 0.35 H4.2 M0.35 0 V4.2" stroke="#EEEAE3" stroke-width="0.55" opacity="0.9" fill="none"/><path d="M0 0.35 H4.2 M0.35 0 V4.2" stroke="#12171E" stroke-width="1.1" opacity="0.35" fill="none"/></pattern></defs>`;
  for (const o of openings) {
    const [p0, p1, p2, p3] = o.quad; const pts = o.quad.map((p) => p.join(',')).join(' ');
    a += `<polygon points="${pts}" fill="url(#netpat)"/>`;
    a += `<polygon points="${pts}" fill="none" stroke="#12171E" stroke-width="2.6" opacity="0.45" stroke-linejoin="round"/>`;
    a += `<polygon points="${pts}" fill="none" stroke="#F2521B" stroke-width="1.5" stroke-linejoin="round"/>`;
    const hook = (p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.3" fill="#C9D1D9" stroke="#12171E" stroke-width="0.5"/>`;
    for (let i = 0; i <= 6; i++) a += hook(lerp(p3, p2, i / 6));
    for (let i = 1; i < 5; i++) { a += hook(lerp(p0, p3, i / 5)); a += hook(lerp(p1, p2, i / 5)); }
  }
  if (params.has('grid')) {
    let g = '';
    for (let i = 0; i <= 30; i++) { g += `<path d="M${i * 10} 0 V400" stroke="#F2521B" stroke-width="${i % 5 ? 0.2 : 0.6}"/>`; if (i % 5 === 0) g += `<text x="${i * 10 + 1}" y="6" font-size="6" fill="#F2521B">${i * 10}</text>`; }
    for (let j = 0; j <= 40; j++) { g += `<path d="M0 ${j * 10} H300" stroke="#F2521B" stroke-width="${j % 5 ? 0.2 : 0.6}"/>`; if (j % 5 === 0) g += `<text x="2" y="${j * 10 - 1}" font-size="6" fill="#F2521B">${j * 10}</text>`; }
    before.innerHTML += g; a += g;
  }
  after.innerHTML = a;
}

renderContent();
initCompare();
initSafety();
initHero();
