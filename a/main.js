// Concept A controller: scroll story, annotations, hotspots, service panel, zones map.
import { services, groups, zones, locations, site } from '../shared/data.js';
import { STORIES, ANNOS } from './building.js';

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('#stage'), canvas = $('#tower'), anno = $('#anno'), labels = $('#labels'), hoverTag = $('#hovertag');
const byslug = Object.fromEntries(services.map((s) => [s.slug, s]));
const gname = Object.fromEntries(groups.map((g) => [g.slug, g.name]));

// ---------- drawing: WebGL tower or SVG fallback
let view = null;
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const useFallback = async () => {
  canvas.hidden = true; const host = $('#fallback'); host.hidden = false;
  const { createFallback } = await import('./fallback.js'); view = createFallback(host, stage); $('#hint').textContent = 'Tap an opening to see what goes there'; afterView();
};
if (hasGL) {
  import('./tower.js').then(({ createTower }) => { view = createTower(canvas, stage, { reduced }); afterView(); }).catch((e) => { console.warn('Tower unavailable, using the drawing fallback.', e); useFallback(); });
} else useFallback();

// ---------- scroll story (native scroll; IntersectionObserver picks the floor nearest the middle of the viewport)
const floors = [...document.querySelectorAll('.floor')];
let story = -1, exploded = false;
const io = new IntersectionObserver((entries) => {
  for (const en of entries) { en.target.__vis = en.isIntersecting; }
  let best = -1, bestD = Infinity; const mid = innerHeight * (innerWidth < 1024 ? 0.62 : 0.5);
  floors.forEach((f, i) => { if (!f.__vis) return; const r = f.getBoundingClientRect(); const d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
  if ($('.hero').getBoundingClientRect().bottom > innerHeight * 0.55) best = -1;
  setStory(best);
}, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
floors.forEach((f) => io.observe(f));
addEventListener('scroll', () => { // keep the nearest-floor choice fresh between IO callbacks
  let best = -1, bestD = Infinity; const mid = innerHeight * (innerWidth < 1024 ? 0.62 : 0.5);
  floors.forEach((f, i) => { const r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
  if ($('.hero').getBoundingClientRect().bottom > innerHeight * 0.55) best = -1;
  setStory(best);
}, { passive: true });
function setStory(i) {
  if (i === story) return; story = i;
  floors.forEach((f, k) => f.classList.toggle('active', k === i));
  view && view.setStory(i); layoutAnnotations();
}

// ---------- explode toggle
const explodeBtn = $('#explode');
explodeBtn.addEventListener('click', () => {
  exploded = !exploded; explodeBtn.setAttribute('aria-pressed', String(exploded)); explodeBtn.textContent = exploded ? 'Close the building' : 'Open the building';
  view && view.setExploded(exploded); setHover(null); layoutAnnotations();
});

// ---------- annotations with leader lines
const NS = 'http://www.w3.org/2000/svg';
let annoItems = [];
function layoutAnnotations() {
  stage.classList.toggle('exploded', exploded);
  const narrow = stage.clientWidth < 600, STORY_GROUPS = [-1, 0, 2, 4, 5, 7];
  const list = exploded ? ANNOS.filter((a) => !narrow || STORY_GROUPS.includes(a.g)) : (story >= 0 && STORIES[story + 1].anchor ? [{ g: STORIES[story + 1].g, p: STORIES[story + 1].anchor, title: STORIES[story + 1].title, sub: STORIES[story + 1].sub }] : []);
  labels.innerHTML = ''; anno.innerHTML = '';
  anno.classList.toggle('thread', !exploded);
  annoItems = list.map((a) => {
    const el = document.createElement('div'); el.className = 'lab'; el.innerHTML = `<b>${a.title}</b><small>${a.sub}</small>`; labels.appendChild(el);
    const pl = document.createElementNS(NS, 'polyline'); const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '2.5'); anno.append(pl, dot);
    return { ...a, el, pl, dot };
  });
  placeAnnotations();
}
function placeAnnotations() {
  if (!view || !annoItems.length) return;
  const w = stage.clientWidth, h = stage.clientHeight, small = w < 600;
  const pts = annoItems.map((a) => { const [x, y, ok] = view.project(a.p, a.g); return { a, x, y, ok }; });
  const left = exploded || pts[0].x > w * 0.5; // single label goes to the emptier side
  pts.sort((p, q) => p.y - q.y);
  // keep labels clear of the sheet title at the top and the buttons at the bottom, evenly spaced when crowded
  const minY = small ? 60 : 80, maxY = h - (small ? 64 : 80);
  let gap = small ? 44 : 32; if ((pts.length - 1) * gap > maxY - minY) gap = (maxY - minY) / Math.max(1, pts.length - 1);
  let prev = minY - gap;
  for (const p of pts) { p.ly = Math.max(p.y, prev + gap); prev = p.ly; }
  const over = prev - maxY; if (over > 0) for (const p of pts) p.ly -= over;
  prev = minY - gap;
  for (const p of pts) { p.ly = Math.max(p.ly, prev + gap); prev = p.ly; }
  if (small && !exploded) for (const p of pts) p.ly = 82; // narrow stage: the story callout sits under the sheet title, clear of the net
  for (const p of pts) {
    const { a } = p; const lw = a.el.offsetWidth;
    const L = left || p.x + 60 + lw > w - 10; // flip to the left when the label would run off the stage
    const lx = L ? (small ? 10 : 20) : p.x + 60;
    a.el.style.left = lx + 'px'; a.el.style.top = p.ly + 'px'; a.el.style.visibility = p.ok ? 'visible' : 'hidden';
    const sx = L ? lx + lw + 4 : lx - 4, kx = L ? Math.max(sx + 12, p.x - 18) : Math.min(sx - 12, p.x + 18);
    a.pl.setAttribute('points', `${sx},${p.ly} ${kx},${p.ly} ${p.x},${p.y}`);
    a.dot.setAttribute('cx', p.x); a.dot.setAttribute('cy', p.y);
    a.pl.style.visibility = a.dot.style.visibility = p.ok ? 'visible' : 'hidden';
  }
}
function afterView() {
  view.onFrame = placeAnnotations; view.onChange = () => { layoutAnnotations(); placeAnnotations(); };
  view.setStory(story); if (exploded) view.setExploded(true); layoutAnnotations();
  // pause rendering when the drawing is off-screen
  new IntersectionObserver(([en]) => view.setPaused && view.setPaused(!en.isIntersecting), { threshold: 0 }).observe(stage);
  addEventListener('resize', () => { view.resize(); placeAnnotations(); });
  if (!hasGL) addEventListener('scroll', placeAnnotations, { passive: true });
}

// ---------- hover and tap on openings
let hovered = null, downAt = null;
function setHover(h, x, y) {
  if (h !== hovered) { hovered = h; view && view.highlight(h); stage.classList.toggle('pointing', !!h); }
  if (!h) { hoverTag.classList.remove('on'); return; }
  const s = byslug[h.slug];
  hoverTag.innerHTML = `<b>${s.name}</b><span>${h.where}: ${h.spec}</span>`; hoverTag.classList.add('on');
  const w = stage.clientWidth, tw = Math.min(230, w - 16);
  hoverTag.style.maxWidth = tw + 'px';
  hoverTag.style.left = Math.max(8, Math.min(x + 12, w - tw - 8)) + 'px'; hoverTag.style.top = Math.max(40, y) + 'px';
}
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
  if (view) view.setPointer((x / r.width) * 2 - 1, (y / r.height) * 2 - 1);
  if (e.pointerType === 'mouse' && view && !e.target.closest('button')) setHover(view.pick(x, y), x, y);
});
stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; setHover(null); view && view.setPointer(0, 0); }); // touch fires leave right after a tap
stage.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) downAt = [e.clientX, e.clientY, performance.now()]; });
stage.addEventListener('pointerup', (e) => {
  if (!downAt || !view) return; const [x0, y0, t0] = downAt; downAt = null;
  if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8 || performance.now() - t0 > 600) return; // a drag or a scroll, not a tap
  const r = stage.getBoundingClientRect(); const h = view.pick(e.clientX - r.left, e.clientY - r.top);
  if (!h) { setHover(null); return; }
  if (e.pointerType !== 'mouse' && hovered !== h) { setHover(h, e.clientX - r.left, e.clientY - r.top); return; } // first tap shows the label
  openPanel(h.slug, e.target);
});

// ---------- service panel
const panel = $('#panel'); let lastFocus = null;
function openPanel(slug, from) {
  const s = byslug[slug]; if (!s) return; lastFocus = from || document.activeElement;
  $('#panel-group').textContent = gname[s.group]; $('#panel-h').textContent = s.name; $('#panel-intro').textContent = s.intro;
  $('#panel-features').innerHTML = s.features.map((f) => `<li>${f}</li>`).join('');
  $('#panel-faq').innerHTML = s.faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('');
  $('#panel-wa').href = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent('Hi, I would like a free survey for ' + s.name.toLowerCase() + '.')}`;
  panel.hidden = false; $('#panel-h').setAttribute('tabindex', '-1'); $('#panel-h').focus({ preventScroll: true }); panel.scrollTop = 0;
}
function closePanel() { panel.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
$('#panel-close').addEventListener('click', closePanel);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-service]'); if (b) { openPanel(b.dataset.service, b); return; }
  if (!panel.hidden && !e.target.closest('#panel') && !e.target.closest('#stage')) closePanel();
});

// ---------- zones and map
const tabs = $('#zonetabs'), detail = $('#zonedetail');
zones.forEach((z, i) => { const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.textContent = z.name; b.dataset.zone = z.slug; b.setAttribute('aria-selected', String(i === 0)); tabs.appendChild(b); });
function showZone(slug) {
  const z = zones.find((x) => x.slug === slug); if (!z) return;
  tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.zone === slug)));
  document.querySelectorAll('.map .zone').forEach((p) => p.classList.toggle('on', p.dataset.zone === slug));
  const locs = locations.filter((l) => l.zone === slug);
  detail.innerHTML = `<h3>${z.name}</h3><p>${z.text}</p><ul aria-label="Localities in ${z.name}">${locs.map((l) => `<li>${l.name}</li>`).join('')}</ul>`;
}
tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showZone(b.dataset.zone); });
$('#map').addEventListener('pointerover', (e) => { const p = e.target.closest('.zone'); if (p) showZone(p.dataset.zone); });
$('#map').addEventListener('click', (e) => { const p = e.target.closest('.zone'); if (p) showZone(p.dataset.zone); });
showZone(zones[0].slug);
