// Concept D, "The Living Building": orchestration, content, hotspots, kinetic type, fallbacks.
import { site, groups, services, steps, zones, locations } from '../shared/data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const svc = Object.fromEntries(services.map((s) => [s.slug, s]));
const wa = (txt) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(txt)}`;
const svcUrl = (slug) => `${site.url}/services/${slug}/`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const HOTSPOTS = [
  { id: 'balcony', slug: 'bird-netting', where: 'Fifth-floor balcony', label: 'Balcony', sx: 86, sy: 190 },
  { id: 'duct', slug: 'duct-area-netting', where: 'Duct shaft, sixth floor', label: 'Duct shaft', sx: 212, sy: 150 },
  { id: 'kitchen', slug: 'mosquito-netting', where: 'Kitchen window, third floor', label: 'Kitchen window', sx: 142, sy: 270 },
  { id: 'corridor', slug: 'balcony-safety-nets', where: 'Open corridor, fourth floor', label: 'Open corridor', sx: 100, sy: 230 },
  { id: 'terrace', slug: 'bird-spikes', where: 'Terrace parapet', label: 'Terrace', sx: 150, sy: 36 },
  { id: 'plinth', slug: 'residential-pest-control', where: 'Plinth and compound', label: 'Plinth', sx: 238, sy: 392 },
];
const FLOOR_NOTES = [
  ['Ground and plinth', 'Pest perimeter, rat guards on pipes, housekeeping'],
  ['First floor', 'Mosquito mesh on the bedroom windows'],
  ['Second floor', 'Invisible grill where the family wants the view'],
  ['Third floor', 'Kitchen window: mosquito netting'],
  ['Fourth floor', 'Open corridor: safety net between the columns'],
  ['Fifth floor', 'Balcony: bird netting with a zip for AC servicing'],
  ['Sixth floor', 'Duct shaft: netting over the void'],
  ['Seventh floor', 'Balcony safety net for children and pets'],
  ['Terrace', 'Bird spikes along the parapet'],
];

/* ---------- Content from data.js ---------- */
function fillContent() {
  $('#cta-wa').href = wa('Hello Nature Facility Services, I would like to book a free survey for netting.');
  const call = $('#cta-call'); call.href = `tel:${site.phoneLinks[0]}`; call.textContent = `Call ${site.phones[0]}`;
  $$('[data-step]').forEach((el) => { const s = steps[+el.dataset.step]; el.textContent = `${s.n}  ${s.name}`; });
  $$('[data-steptext]').forEach((el) => { el.textContent = steps[+el.dataset.steptext].text; });

  const idx = $('#index');
  for (const g of groups) {
    const lead = g.slug === 'netting' || g.slug === 'safety';
    const list = services.filter((s) => s.group === g.slug);
    const d = document.createElement('div'); d.className = 'idx' + (lead ? ' lead' : '');
    d.innerHTML = `<h3>${esc(g.name)}</h3><ul>${list.map((s) => `<li><a href="${svcUrl(s.slug)}">${esc(s.name)}</a></li>`).join('')}</ul>${lead ? `<p class="blurb">${esc(g.blurb)}</p>` : ''}`;
    idx.appendChild(d);
  }
  const z = $('#zones');
  z.innerHTML = `<h3>Five zones, ${locations.length} localities</h3><ol>${zones.map((zo) => `<li><h4>${esc(zo.name)}</h4><p>${esc(zo.text)}</p></li>`).join('')}</ol>`;
  const names = locations.map((l) => `<span>${esc(l.name)}</span>`).join('');
  $('#track').innerHTML = names + names;

  $('#f-phones').innerHTML = site.phones.map((p, i) => `<a class="big" href="tel:${site.phoneLinks[i]}">${p}</a>`).join('');
  $('#f-wa').innerHTML = `<a href="https://wa.me/${site.whatsapp}">WhatsApp +${site.whatsapp.replace(/^91/, '91 ')}</a>`;
  $('#f-mail').innerHTML = `<a href="mailto:${site.email}">${site.email}</a>`;
  $('#f-office-name').textContent = site.headOffice.name;
  $('#f-office').innerHTML = site.headOffice.lines.map(esc).join('<br>');
  $('#f-hours').textContent = site.hours;
  $('#f-sister').innerHTML = `${esc(site.name)} is the netting and facility arm of <a href="${site.sister.url}">${esc(site.sister.name)}</a>.`;
  $('#f-note').textContent = `${site.licence} Serving Mumbai since ${site.since}.`;
}

/* ---------- Kinetic type helpers ---------- */
function splitLetters(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(/(\s+)/).map((w) => /^\s+$/.test(w) ? ' ' : `<span class="w" aria-hidden="true">${[...w].map((l) => `<span class="l">${esc(l)}</span>`).join('')}</span>`).join('');
}

/* ---------- Hotspot DOM, panel ---------- */
const hsLayer = $('#hs-layer');
const panel = $('#panel');
const hsEls = {}, flEls = [];
let current = null, focusScroll = 0;

function buildHotspots() {
  for (const h of HOTSPOTS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hs'; b.dataset.id = h.id;
    b.setAttribute('aria-label', `${h.label}: ${svc[h.slug].name}`);
    b.innerHTML = `<i></i><span>${esc(h.label)}</span>`;
    b.addEventListener('click', () => (current === h.id ? closeHotspot() : openHotspot(h.id)));
    hsLayer.appendChild(b); hsEls[h.id] = b;
  }
  const short = ['Pest perimeter, rat guards', 'Bedroom mosquito mesh', 'Invisible grill', 'Kitchen mosquito mesh', 'Corridor safety net', 'Balcony bird netting', 'Duct netting', 'Balcony safety net', 'Bird spikes on the parapet'];
  FLOOR_NOTES.forEach(([t, s], i) => {
    const d = document.createElement('div'); d.className = 'fl'; d.innerHTML = `<b>${esc(t)}</b>${esc(innerWidth < 720 ? short[i] : s)}`;
    hsLayer.appendChild(d); flEls.push(d);
  });
  $('#panel-close').addEventListener('click', () => closeHotspot());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) closeHotspot(); });
}
function fillPanel(h) {
  const s = svc[h.slug];
  $('#panel-where').textContent = h.where;
  $('#panel-h').textContent = s.name;
  $('#panel-p').textContent = s.short;
  $('#panel-ul').innerHTML = s.features.slice(0, 3).map((f) => `<li>${esc(f)}</li>`).join('');
  $('#panel-wa').href = wa(`Hello, I am interested in ${s.name}. Can I book a free survey?`);
  $('#panel-more').href = svcUrl(h.slug);
}

/* ---------- Scroll model ---------- */
const S = { vh: innerHeight, vw: innerWidth, docH: 1, sec: {}, mobile: innerWidth < 720 };
const secIds = ['evening', 'dusk', 'night', 'dawn', 'contact'];
function measure() {
  S.vh = innerHeight; S.vw = innerWidth; S.mobile = innerWidth < 720;
  S.docH = document.documentElement.scrollHeight - S.vh;
  const sy = scrollY;
  for (const id of secIds) { const r = document.getElementById(id).getBoundingClientRect(); S.sec[id] = { top: r.top + sy, h: r.height }; }
  const { dusk, night, dawn, contact } = S.sec, vh = S.vh;
  S.todKeys = mono([[0, .05], [dusk.top - vh * .3, .35], [dusk.top + dusk.h * .55, .85], [night.top - vh * .2, 1], [night.top + night.h - vh, 1.08], [dawn.top + dawn.h * .3, 1.72], [dawn.top + dawn.h * .75, 2], [S.docH + 10, 2]]);
  S.camKeys = S.mobile ? mono([
    [0, [9, 15, 60], [0, 15, 0]],
    [dusk.top - vh * .15, [3, 31, 54], [1, 31.5, 0]],
    [dusk.top + vh * .7, [3, 31, 54], [1, 31.5, 0]],
    [night.top, [8, 4, 42], [-1, 19, 0]],
    [night.top + night.h * .5, [10, 12, 46], [-2, 16, 0]],
    [dawn.top - vh * .1, [-10, 18, 62], [1, 12, 0]],
    [contact.top, [0, 22, 72], [0, 12, 0]],
  ]) : mono([
    [0, [6, 14, 72], [-11, 14, 0]],
    [dusk.top - vh * .15, [-9, 15, 72], [11, 14, 0]],
    [night.top, [18, 5, 42], [-7, 18, 0]],
    [night.top + night.h * .5, [22, 12, 48], [-9, 14, 0]],
    [dawn.top - vh * .1, [-30, 14, 72], [19, 12, 0]],
    [contact.top, [0, 24, 86], [0, 12, 0]],
  ]);
}
function mono(keys) { for (let i = 1; i < keys.length; i++) keys[i][0] = Math.max(keys[i][0], keys[i - 1][0] + 1); return keys; }
function interp(keys, y, out) {
  if (y <= keys[0][0]) return copyKey(keys[0], out);
  for (let i = 1; i < keys.length; i++) {
    if (y <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = sm(0, 1, (y - a[0]) / (b[0] - a[0]));
      if (typeof a[1] === 'number') return a[1] + (b[1] - a[1]) * t;
      for (let k = 0; k < 3; k++) { out.pos[k] = a[1][k] + (b[1][k] - a[1][k]) * t; out.look[k] = a[2][k] + (b[2][k] - a[2][k]) * t; }
      return out;
    }
  }
  return copyKey(keys[keys.length - 1], out);
}
function copyKey(k, out) { if (typeof k[1] === 'number') return k[1]; out.pos = k[1].slice(); out.look = k[2].slice(); return out; }

/* ---------- Rail ---------- */
const railBtns = $$('#rail button'), railProg = $('#rail-prog');
railBtns.forEach((b) => b.addEventListener('click', () => document.getElementById(b.dataset.to).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })));
function updateRail(y) {
  let act = 0;
  secIds.forEach((id, i) => { if (S.sec[id] && S.sec[id].top <= y + S.vh * .5) act = i; });
  if (y + S.vh >= S.docH + S.vh - 4) act = secIds.length - 1;
  railBtns.forEach((b, i) => b.classList.toggle('on', i === act));
  railProg.style.height = `${clamp(y / S.docH, 0, 1) * 100}%`;
}

/* ---------- WebGL path ---------- */
let world = null, raf = 0, running = false, until = 0, last = 0;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const cam = { pos: [6, 14, 72], look: [-11, 14, 0] };
const pt = { x: 0, y: 0, behind: false };
const photoEls = $$('.ph');
let photoObjs = [];

function request(ms = 0) {
  until = Math.max(until, performance.now() + ms);
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  tick(now / 1000, dt);
  if (!reduced || now < until) raf = requestAnimationFrame(frame); else running = false;
}
function tick(t, dt) {
  const y = scrollY, vh = S.vh;
  const tod = reduced ? .3 : interp(S.todKeys, y);
  if (reduced) { cam.pos = S.camKeys[0][1].slice(); cam.look = S.camKeys[0][2].slice(); } else interp(S.camKeys, y, cam);
  pointer.x += (pointer.tx - pointer.x) * .06; pointer.y += (pointer.ty - pointer.y) * .06;
  const { dusk, night, dawn } = S.sec;
  const settle = sm(vh * .2, dusk.top + vh * .25, y);
  const gone = sm(dawn.top - vh * .4, dawn.top + vh * .45, y);
  world.update({ t, dt, tod, pos: cam.pos, look: cam.look, pointer, settle, gone, mobile: S.mobile });
  // hotspots and floor annotations follow the world
  const vis = y > vh * .35 && y < night.top - vh * .25;
  hsLayer.classList.toggle('on', vis);
  if (vis || current) for (const h of HOTSPOTS) {
    const el = hsEls[h.id]; world.project(world.anchors[h.id], pt);
    el.style.transform = `translate(${pt.x.toFixed(1)}px,${pt.y.toFixed(1)}px)`;
    el.classList.toggle('behind', pt.behind); el.classList.toggle('flip', pt.x > S.vw * .66);
  }
  if (world.explode.w > 0) {
    // project every floor label, then push labels apart from the ground up so none overlap
    const ys = [], xs = [], hs = [];
    flEls.forEach((el, i) => { world.project(world.floorAnchors[i], pt); xs[i] = pt.x; ys[i] = pt.y; hs[i] = el.offsetHeight || 40; });
    for (let i = 1; i < flEls.length; i++) ys[i] = Math.min(ys[i], ys[i - 1] - (hs[i - 1] + hs[i]) / 2 - 6);
    flEls.forEach((el, i) => { el.style.transform = `translate(${xs[i].toFixed(1)}px,${ys[i].toFixed(1)}px) translateY(-50%)`; });
  }
  // photos: dissolve progress from the figure's position in the viewport
  photoObjs.forEach((p, i) => {
    const r = photoEls[i].getBoundingClientRect();
    if (!p.loaded && r.top < vh * 2.2) world.photos.load(p);
    const wr = photoEls[i].closest('.word').getBoundingClientRect();
    world.photos.place(p, r, reduced ? 1 : clamp((vh * .95 - wr.top) / (vh * .9), 0, 1));
  });
  if (current && Math.abs(y - focusScroll) > vh * .45) closeHotspot(false);
  updateRail(y);
}

function openHotspot(id) {
  const h = HOTSPOTS.find((x) => x.id === id);
  if (current) closeHotspot(false, true);
  current = id; hsEls[id].classList.add('open'); fillPanel(h); panel.hidden = false; focusScroll = scrollY;
  if (world) {
    const off = world.FOCUS_OFF[id].map((v, i) => (i === 2 && S.mobile ? v * 1.3 : v));
    world.focus.obj = world.anchors[id]; world.focus.off.set(...off);
    gsap.to(world.focus, { w: 1, duration: reduced ? 0 : 1.5, ease: 'power3.inOut' });
    gsap.to(world.treat[id], { reveal: 1.12, duration: reduced ? 0 : 1.6, ease: 'power2.out', delay: reduced ? 0 : .45 });
    request(2400);
  } else fbReveal(id);
  $('#panel-h').setAttribute('tabindex', '-1'); $('#panel-h').focus({ preventScroll: true });
}
function closeHotspot(returnFocus = true, keepPanel = false) {
  if (!current) return;
  const el = hsEls[current]; el.classList.remove('open');
  if (world) { gsap.to(world.focus, { w: 0, duration: reduced ? 0 : 1.2, ease: 'power3.inOut' }); request(1500); }
  if (!keepPanel) panel.hidden = true;
  if (returnFocus) el.focus({ preventScroll: true });
  current = null;
}
const exBtn = $('#explode');
function setExplode(on) {
  exBtn.setAttribute('aria-pressed', String(on));
  exBtn.textContent = on ? 'Close the building' : 'Open the building';
  hsLayer.classList.toggle('exploded', on); document.body.classList.toggle('exploded', on);
  if (world) {
    world.explode.on = on;
    const dur = reduced ? 0 : 1.5;
    const gap = S.mobile ? 3.6 : 2.7;
    world.floors.forEach((f, i) => gsap.to(f.position, { y: f.userData.base + (on ? i * gap : 0), duration: dur, ease: 'expo.inOut', delay: reduced ? 0 : i * .04 }));
    gsap.to(world.explode, { w: on ? 1 : 0, duration: dur, ease: 'power3.inOut' });
    request(2200);
  } else fbExplode(on);
}
exBtn.addEventListener('click', () => setExplode(exBtn.getAttribute('aria-pressed') !== 'true'));

/* ---------- No-WebGL fallback: layered SVG facade ---------- */
const PALF = { dusk: ['#1a3f4d', '#4a6672', '#d08140'], night: ['#03090c', '#0a1b22', '#2e302f'], dawn: ['#4d7f95', '#b6c6c9', '#eccfa8'] };
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hex2(a).map((v, i) => Math.round(v + (hex2(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
let fb = null;
function buildFallback() {
  const root = $('#fallback');
  let floorsSvg = '', wins = [], birds = '';
  for (let i = 0; i < 9; i++) {
    const fy = 400 - (i + 1) * 40;
    let f = `<g class="floor" data-f="${i}"><rect x="60" y="${fy}" width="180" height="40" fill="#5d676b"/><rect x="58" y="${fy}" width="184" height="3" fill="#8e9391"/>`;
    for (let k = 0; k < 5; k++) { const on = (i * 7 + k * 13) % 10 / 10; f += `<rect class="win" data-on="${on.toFixed(2)}" x="${76 + k * 26}" y="${fy + 12}" width="12" height="16"/>`; }
    f += `<rect x="202" y="${fy}" width="22" height="40" fill="#4a5457"/><rect x="208" y="${fy + 8}" width="10" height="20" fill="#0a1317"/>`;
    if (i >= 1 && i <= 7 && i !== 4) { f += `<rect x="40" y="${fy + 24}" width="44" height="3" fill="#8e9391"/><rect x="40" y="${fy + 12}" width="44" height="12" fill="#182229" opacity=".7"/>`; for (let k = 0; k < 3; k++) birds += `<ellipse class="bird" cx="${48 + k * 14}" cy="${fy + 10}" rx="3.2" ry="2.2"/>`; }
    if (i === 4) f += `<rect x="62" y="${fy + 3}" width="90" height="36" fill="#0a1317"/><rect x="84" y="${fy}" width="3" height="40" fill="#8e9391"/><rect x="118" y="${fy}" width="3" height="40" fill="#8e9391"/>`;
    if (i === 8) f += `<rect x="58" y="${fy - 10}" width="184" height="10" fill="#8e9391"/><rect x="90" y="${fy - 34}" width="26" height="24" rx="3" fill="#9aa3a3"/><rect x="170" y="${fy - 30}" width="36" height="20" fill="#8e9391"/>`;
    if (i === 0) f += `<rect x="130" y="${fy + 10}" width="26" height="30" fill="#0a1317"/>`;
    f += '</g>';
    floorsSvg += f;
  }
  const nets = { balcony: '<rect class="net" data-n="balcony" x="40" y="172" width="44" height="26" fill="url(#grid)"/>', duct: '<rect class="net" data-n="duct" x="206" y="126" width="14" height="26" fill="url(#grid)"/>', kitchen: '<rect class="net" data-n="kitchen" x="128" y="252" width="12" height="16" fill="url(#grid)"/>', corridor: '<rect class="net" data-n="corridor" x="62" y="203" width="90" height="36" fill="url(#grid)"/>', terrace: '<path class="net" data-n="terrace" d="' + Array.from({ length: 30 }, (_, k) => `M${62 + k * 6} 30 l0 -7`).join(' ') + '"/>', plinth: '<rect class="net" data-n="plinth" x="30" y="396" width="240" height="6" rx="3" stroke-dasharray="6 4"/>' };
  const anc = HOTSPOTS.map((h) => `<circle class="anc" data-id="${h.id}" cx="${h.sx}" cy="${h.sy}" r="1" fill="none"/>`).join('');
  root.innerHTML = `<svg viewBox="-80 -20 460 440" role="img" aria-label="Illustration of a Mumbai apartment building at dusk">
    <defs><pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="#efe7d8" stroke-width=".5"/></pattern>
    <radialGradient id="haze" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="#f2b458" stop-opacity=".22"/><stop offset="1" stop-color="#f2b458" stop-opacity="0"/></radialGradient></defs>
    <rect class="haze" x="-200" y="200" width="800" height="220"/>
    <rect x="-70" y="200" width="100" height="200" fill="#2d363a"/><rect x="262" y="120" width="80" height="280" fill="#2a3337"/><rect x="330" y="260" width="60" height="140" fill="#2d363a"/>
    ${floorsSvg}${Object.values(nets).join('')}${birds}${anc}
    <rect class="ground" x="-3000" y="400" width="6500" height="60"/></svg>`;
  fb = { wins: $$('.win', root), birds: $$('.bird', root), nets: $$('.net', root), floors: $$('.floor', root), anc: Object.fromEntries($$('.anc', root).map((c) => [c.dataset.id, c])) };
  photoEls.forEach((ph) => {
    const w = ph.closest('.word');
    ph.insertAdjacentHTML('afterbegin', `<img class="a" alt="" loading="lazy" src="../shared/img/photos/${w.dataset.a}.webp"><img class="b" alt="${esc(w.dataset.cap)}" loading="lazy" src="../shared/img/photos/${w.dataset.b}.webp">`);
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $('.a', e.target).classList.add('show'); setTimeout(() => $('.b', e.target).classList.add('show'), reduced ? 0 : 900); } }), { threshold: .4 });
  photoEls.forEach((p) => io.observe(p));
  const onScroll = () => {
    const y = scrollY, tod = reduced ? .3 : interp(S.todKeys, y);
    const a = sm(0, 1, tod), b = sm(0, 1, tod - 1), nightW = a * (1 - b), dawnW = b;
    const rs = document.documentElement.style;
    [0, 1, 2].forEach((i) => rs.setProperty(`--sky-${'abc'[i]}`, mixHex(mixHex(PALF.dusk[i], PALF.night[i], a), PALF.dawn[i], b)));
    const winNight = sm(.12, 1, tod) * (1 - sm(1.25, 1.85, tod));
    fb.wins.forEach((w) => w.classList.toggle('lit', +w.dataset.on < winNight));
    const settle = sm(S.vh * .2, S.sec.dusk.top + S.vh * .25, y), gone = sm(S.sec.dawn.top - S.vh * .4, S.sec.dawn.top + S.vh * .45, y);
    fb.birds.forEach((bd, i) => { bd.style.opacity = String(clamp(settle * 1.4 - (i % 5) * .1, 0, 1) * (1 - gone)); });
    if (dawnW > .4) fb.nets.forEach((n) => n.classList.add('on'));
    const vis = y > S.vh * .35 && y < S.sec.night.top - S.vh * .25;
    hsLayer.classList.toggle('on', vis);
    for (const h of HOTSPOTS) { const r = fb.anc[h.id].getBoundingClientRect(); hsEls[h.id].style.transform = `translate(${(r.left + r.width / 2).toFixed(1)}px,${(r.top + r.height / 2).toFixed(1)}px)`; }
    if (current && Math.abs(y - focusScroll) > S.vh * .45) closeHotspot(false);
    updateRail(y);
  };
  fb.onScroll = onScroll;
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
function fbReveal(id) { fb.nets.find((n) => n.dataset.n === id).classList.add('on'); }
function fbExplode(on) { fb.floors.forEach((f) => { f.style.transform = on ? `translateY(${-(+f.dataset.f) * 14}px)` : ''; }); setTimeout(fb.onScroll, on && !reduced ? 1150 : 0); }

/* ---------- Motion ---------- */
function setupMotion() {
  $$('h2.kinetic').forEach(splitLetters);
  $$('.kw').forEach(splitLetters);
  if (!window.gsap || reduced) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('#hero-h1 .ln > span', { yPercent: 110, skewY: 5, duration: 1.3, ease: 'expo.out', stagger: .13, delay: .15 });
  gsap.from('.hero .lede, .hero .actions, .hero .scroll-hint', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: .1, delay: .7 });
  $$('h2.kinetic').forEach((h) => gsap.from($$('.l', h), { yPercent: 70, opacity: 0, skewX: -14, duration: .9, ease: 'power3.out', stagger: .02, scrollTrigger: { trigger: h, start: 'top 82%', once: true } }));
  $$('.word').forEach((w) => { const m = innerWidth < 720; gsap.fromTo($$('.l', w), { x: (i) => m ? -16 - i * 6 : -40 - i * 18, skewX: -24, opacity: m ? 0 : .1 }, { x: 0, skewX: 0, opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: m ? w : w.querySelector('.txt'), start: m ? 'top 100%' : 'top 92%', end: m ? 'top 70%' : 'top 45%', scrub: .5 } }); });
}

/* ---------- Boot ---------- */
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

async function boot() {
  fillContent(); buildHotspots(); measure();
  if (hasWebGL()) {
    try {
      const { createWorld } = await import('./world.js');
      world = createWorld($('#scene'), { reduced, onPhoto: () => request(400) }); window.__world = world;
      photoObjs = photoEls.map((ph) => { const w = ph.closest('.word'); return world.photos.add(`../shared/img/photos/${w.dataset.a}.webp`, `../shared/img/photos/${w.dataset.b}.webp`); });
      if (!reduced) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.tx = e.clientX / S.vw * 2 - 1; pointer.ty = e.clientY / S.vh * 2 - 1; } }, { passive: true });
      addEventListener('scroll', () => request(160), { passive: true });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); running = false; } else request(300); });
      request(600);
    } catch (e) { console.warn('WebGL world failed, using fallback', e); world = null; }
  }
  if (!world) { document.documentElement.classList.add('no-webgl'); buildFallback(); }
  setupMotion();
  const onResize = () => { measure(); if (world) { world.resize(); request(200); } else fb.onScroll(); };
  addEventListener('resize', onResize);
  document.fonts?.ready.then(onResize);
  setTimeout(onResize, 1200);
}
boot();
