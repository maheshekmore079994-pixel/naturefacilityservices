// No-WebGL fallback: an SVG oblique drawing of the same tower, floor groups highlighted by CSS as the copy scrolls.
import { BAYS, FH, FLOORS, W, D, GRADE, TY, HOTSPOTS } from './building.js';

const S = 14, X0 = 60, Y0 = 440;                 // px per metre, left edge, y of slab level 0
const OX = 0.42 * D * S, OY = -0.42 * D * S;    // oblique offset for the +x face
const X = (x) => X0 + (x + W / 2) * S, Y = (y) => Y0 - y * S;
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

export function createFallback(host, stage) {
  const svg = el('svg', { viewBox: `0 0 ${X(W / 2) + OX + 40} 520`, class: 'fb' }, host);
  const root = el('g', {}, svg);
  const groups = new Map();
  const g = (i) => { if (!groups.has(i)) { const o = el('g', { class: 'fl', 'data-g': i }, root); groups.set(i, o); } return groups.get(i); };
  const line = (p, x1, y1, x2, y2, cls = 'thin') => el('line', { x1, y1, x2, y2, class: cls }, p);
  const rect = (p, x, y, w, h, cls) => el('rect', { x, y, width: w, height: h, class: cls }, p);
  const grid = (p, x, y, w, h, step, cls) => {
    const path = []; for (let i = step; i < w; i += step) path.push(`M${x + i} ${y}v${h}`); for (let j = step; j < h; j += step) path.push(`M${x} ${y + j}h${w}`);
    return el('path', { d: `M${x} ${y}h${w}v${h}h${-w}z` + path.join(''), class: cls }, p);
  };

  // ground works
  const gw = g(-1);
  line(gw, X(-W / 2) - 60, Y(GRADE), X(W / 2) + OX + 30, Y(GRADE), 'thin');
  rect(gw, X(-W / 2) - 0.5 * S, Y(0), (W + 1) * S, 0.6 * S, 'wall');
  el('path', { d: `M${X(W / 2) + 0.5 * S} ${Y(0)} l${OX} ${OY} v${0.6 * S} l${-OX} ${-OY} z`, class: 'side' }, gw);
  el('path', { d: `M${X(-W / 2) - 0.5 * S} ${Y(GRADE - 1.8)} h${(W + 1) * S} M${X(-W / 2) - 0.5 * S} ${Y(GRADE)} v${1.8 * S} M${X(W / 2) + 0.5 * S} ${Y(GRADE)} v${1.8 * S}`, class: 'thin', 'stroke-dasharray': '4 3' }, gw);
  const tb = el('path', { class: 'net dash', d: `M${X(-W / 2) - 0.9 * S} ${Y(GRADE) + 1} h${(W + 1.8) * S}` + Array.from({ length: 31 }, (_, i) => `M${X(-W / 2) + i * 0.8 * S} ${Y(GRADE)} v${0.9 * S}`).join('') }, gw);
  tb.dataset.story = 0;
  const bs = el('path', { class: 'net', d: Array.from({ length: 5 }, (_, i) => { const x = X(-W / 2) + i * 6 * S; return `M${x - 3} ${Y(GRADE + 0.65) - 3} h6 v6 h-6 z`; }).join('') + `M${X(-W / 2) - 1.6 * S} ${Y(GRADE + 0.65)} h${(W + 3.2) * S}` }, gw);
  bs.setAttribute('stroke-dasharray', '5 4'); bs.dataset.story = 1;

  const H_BAL = [0.25, 2.55], H_WIN = [1.0, 2.2];
  for (let f = 0; f < FLOORS; f++) {
    const G = g(f), y = f * FH;
    // side face slice (oblique) and front band
    el('path', { d: `M${X(W / 2)} ${Y(y)} l${OX} ${OY} v${-FH * S} l${-OX} ${-OY} z`, class: 'side' }, G);
    rect(G, X(-W / 2), Y(y + FH), W * S, FH * S, 'wall');
    rect(G, X(-W / 2) - 0.25 * S, Y(y + 0.15), (W + 0.5) * S, 0.15 * S, 'wall');
    // duct on the side face
    const dz0 = D / 2 - 1, dz1 = D / 2 + 1; const dx = (z) => X(W / 2) + (z / D) * OX, dy = (z) => (z / D) * OY;
    el('path', { d: `M${dx(dz0)} ${Y(y + 0.15) + dy(dz0)} L${dx(dz1)} ${Y(y + 0.15) + dy(dz1)} L${dx(dz1)} ${Y(y + FH) + dy(dz1)} L${dx(dz0)} ${Y(y + FH) + dy(dz0)} z`, class: 'op' }, G);
    if (f > 0) {
      const dn = el('path', { class: 'net', d: `M${dx(dz0)} ${Y(y + 0.15) + dy(dz0)} L${dx(dz1)} ${Y(y + 0.15) + dy(dz1)} L${dx(dz1)} ${Y(y + FH) + dy(dz1)} L${dx(dz0)} ${Y(y + FH) + dy(dz0)} z` + Array.from({ length: 9 }, (_, i) => { const yy = y + 0.15 + (i + 1) * 0.3; return `M${dx(dz0)} ${Y(yy) + dy(dz0)} L${dx(dz1)} ${Y(yy) + dy(dz1)}`; }).join('') }, G);
      dn.dataset.story = 4;
    }
    if (f === 0) {
      for (const x of [-11.8, -8, -4, 0, 4]) rect(G, X(x) - 0.2 * S, Y(FH), 0.4 * S, (FH - 0.15) * S, 'op');
      rect(G, X(7.4), Y(FH), (W / 2 - 7.4) * S, (FH - 0.15) * S, 'wall'); rect(G, X(8.6), Y(2.3 + 0.15), 1.2 * S, 2.2 * S, 'op');
      continue;
    }
    for (const b of BAYS) {
      const hh = b.t === 'win' ? H_WIN : H_BAL, x = X(b.x0), w = (b.x1 - b.x0) * S, yy = Y(y + 0.15 + hh[1]), h = (hh[1] - hh[0]) * S;
      const r = rect(G, x, yy, w, h, 'op');
      if (b.t === 'win') { line(G, x + w / 2, yy, x + w / 2, yy + h); line(G, x, yy + h / 2, x + w, yy + h / 2); }
      else if (b.t === 'bal') { line(G, x, yy + h - 1.05 * S, x + w, yy + h - 1.05 * S, 'thin'); for (let i = 1; i < 10; i++) line(G, x + (w / 10) * i, yy + h - 1.05 * S, x + (w / 10) * i, yy + h); }
      else rect(G, x, yy + h - 0.9 * S, w, 0.9 * S, 'wall');
      // nets: story mapping and extras for the exploded view
      let story = null;
      if (f === 2 && b.t === 'win' && b.x0 === -0.5) story = 2; if (f === 4 && b.t === 'pas') story = 3; if (f === 7 && b.t === 'bal' && b.x0 === 2) story = 5;
      const step = b.t === 'win' ? 2.5 : b.t === 'pas' ? 4 : f % 2 ? 0 : 4;
      if (story !== null || (b.t === 'bal')) {
        const n = step ? grid(G, x, yy, w, h, step, 'net') : el('path', { class: 'net', d: Array.from({ length: 12 }, (_, i) => `M${x} ${yy + h - (i + 1) * 0.17 * S}h${w}`).join('') }, G);
        if (story !== null) n.dataset.story = story; else n.dataset.extra = 1;
      }
      // pigeon marks on railings
      if (b.t === 'bal' && f % 2 === 0) el('path', { class: 'pg', d: `M${x + w * 0.3} ${yy + h - 1.05 * S} l4 -3 l4 3 z` }, G);
      r.dataset.g = f;
    }
  }
  const T = g(FLOORS);
  rect(T, X(-W / 2) - 0.25 * S, Y(TY + 0.15), (W + 0.5) * S, 0.15 * S, 'wall');
  rect(T, X(-W / 2), Y(TY + 1.15), W * S, 1.0 * S, 'wall');
  el('path', { d: `M${X(W / 2)} ${Y(TY + 0.15)} l${OX} ${OY} v${-1.0 * S} l${-OX} ${-OY} z`, class: 'side' }, T);
  rect(T, X(7.8), Y(TY + 2.95), 3.6 * S, 2.8 * S, 'wall');
  rect(T, X(-10), Y(TY + 3.15), 4 * S, 1.8 * S, 'wall'); line(T, X(-9.6), Y(TY + 1.15), X(-9.6), Y(TY + 1.35)); line(T, X(-6.4), Y(TY + 1.15), X(-6.4), Y(TY + 1.35));
  for (let i = 0; i < 8; i++) el('path', { class: 'pg', d: `M${X(-W / 2) + 20 + i * 36} ${Y(TY + 1.15)} l4 -3 l4 3 z` }, T);
  const sp = el('path', { class: 'net', d: Array.from({ length: 56 }, (_, i) => `M${X(-W / 2) + 4 + i * 6} ${Y(TY + 1.15)} v-4`).join('') }, T); sp.dataset.extra = 1;
  el('text', { x: X(-W / 2), y: 505, class: 'cap' }, svg).textContent = 'Elevation and side, schematic. WebGL is unavailable in this browser, so the drawing is static.';

  // hotspots as transparent rects on the front face
  for (const h of HOTSPOTS) {
    if (h.face !== 'F') continue;
    const r = rect(g(h.g), X(h.box[0]), Y(h.box[4]), (h.box[3] - h.box[0]) * S, (h.box[4] - h.box[1]) * S, 'hit');
    r.style.fill = 'transparent'; r.style.stroke = 'none'; r.style.cursor = 'pointer'; r.__hot = h;
  }

  let story = -1, exploded = false;
  const apply = () => {
    svg.querySelectorAll('.net').forEach((n) => { const s = n.dataset.story; const on = exploded ? true : s !== undefined && Number(s) <= story; n.style.opacity = on ? 1 : 0; });
    for (const [gi, grp] of groups) { grp.style.transform = `translateY(${-(gi < 0 ? 0 : gi) * (exploded ? 22 : 0)}px)`; grp.classList.toggle('on', exploded || (story >= 0 && gi <= story + 1)); }
  };
  const api = {
    setStory(i) { story = i; apply(); api.onChange && api.onChange(); },
    setExploded(on) { exploded = on; apply(); },
    setPointer() {}, setPaused() {}, resize() {},
    highlight(h) { svg.querySelectorAll('.hit').forEach((r) => { r.style.stroke = r.__hot === h ? '#17A05E' : 'none'; r.style.strokeWidth = 2; }); },
    pick(px, py) { const r = document.elementFromPoint(px + stage.getBoundingClientRect().left, py + stage.getBoundingClientRect().top); return r && r.__hot ? r.__hot : null; },
    project(p, gi) {
      const pt = svg.createSVGPoint(); pt.x = X(p[0]); pt.y = Y(p[1]) - (gi < 0 ? 0 : gi) * (exploded ? 22 : 0); if (p[2] < D / 2 - 0.5) { pt.x += (p[2] / D + 0.5) * OX; pt.y += (p[2] / D + 0.5) * OY; }
      const m = pt.matrixTransform(svg.getScreenCTM()); const r = stage.getBoundingClientRect(); return [m.x - r.left, m.y - r.top, true];
    },
    onChange: null,
  };
  apply();
  return api;
}
