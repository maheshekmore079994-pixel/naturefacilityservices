// Shared building definition for Concept A. Units are metres; y up; the long face is +z, the duct is on +x.
export const W = 24, D = 12, FH = 3, FLOORS = 8, GRADE = -0.6, TY = FLOORS * FH;

// Bays on the long (+z) face, left to right. bal: balcony, win: kitchen window, pas: open passage.
export const BAYS = [
  { t: 'bal', x0: -11, x1: -8 }, { t: 'win', x0: -7, x1: -5.8 },
  { t: 'bal', x0: -4.5, x1: -1.5 }, { t: 'win', x0: -0.5, x1: 0.7 },
  { t: 'bal', x0: 2, x1: 5 }, { t: 'win', x0: 6, x1: 7.2 },
  { t: 'pas', x0: 8.4, x1: 10.8 },
];

export const floorOf = (y) => (y >= TY ? FLOORS : y < 0.15 ? -1 : Math.floor(y / FH));

// Camera per stop. Index 0 is the hero; 1..6 follow the six floor articles.
export const STORIES = [
  { cam: { x: 0, y: 12.5, z: 0, dist: 54, az: 36, el: -12 } },
  { cam: { x: 2, y: -0.4, z: 3, dist: 26, az: 30, el: 9 }, anchor: [W / 2 + 0.7, GRADE - 0.4, D / 2 + 0.7], g: -1, title: 'Termite barrier', sub: 'drill and inject along the plinth' },
  { cam: { x: 0, y: 1.4, z: 3, dist: 30, az: 32, el: 10 }, anchor: [W / 2 + 1.6, GRADE + 0.66, 2], g: -1, title: 'Bait station perimeter', sub: 'tamper-proof, logged each visit' },
  // Targets are the exact centres of the treated openings; distances put the opening at roughly 40 to 55 percent of the column width.
  { cam: { x: 0.1, y: 2 * FH + 0.15 + 1.6, z: D / 2, dist: 4.6, az: 20, el: -3 }, anchor: [0.1, 2 * FH + 0.15 + 1.6, D / 2 + 0.02], g: 2, title: 'Mosquito mesh, kitchen window', sub: '18 to 20 holes per inch' },
  { cam: { x: 9.6, y: 4 * FH + 0.15 + 1.4, z: D / 2, dist: 8.2, az: 20, el: -3 }, anchor: [9.6, 4 * FH + 0.15 + 1.4, D / 2 + 0.02], g: 4, title: 'Safety net, open passage', sub: 'knotted nylon, anchors at 300 mm' },
  { cam: { x: W / 2, y: 5 * FH + 1.5, z: 0, dist: 8.5, az: 80, el: -3 }, anchor: [W / 2 + 0.02, 5 * FH + 1.5, 0], g: 5, title: 'Duct netting, whole shaft', sub: 'floors 1 to 7, per flat or per society' },
  { cam: { x: 3.5, y: 7 * FH + 0.15 + 1.4, z: D / 2, dist: 10, az: 24, el: -3 }, anchor: [3.5, 7 * FH + 0.15 + 1.4, D / 2 + 0.02], g: 7, title: 'Bird net, balcony', sub: '50 mm HDPE, UV-stabilised' },
];

// Hover and tap targets. box = [x0,y0,z0,x1,y1,z1] in unexploded world space; g = floor group for the explode offset.
const SPEC = {
  'bird-netting': '25, 50 or 75 mm HDPE mesh',
  'invisible-grill': '2.5 to 3 mm cables, 50 or 75 mm pitch',
  'children-and-pet-safety': 'every gap in the flat, surveyed',
  'mosquito-netting': '18 to 20 holes per inch',
  'balcony-safety-nets': 'knotted nylon, anchors at 300 mm',
  'duct-area-netting': 'whole shaft, per flat or per society',
  'bird-spikes': 'polycarbonate or stainless strips',
  'honeycomb-removal': 'removed at dusk, spot treated',
  'rodent-control': 'bait stations and rat guards',
  'termite-treatment': 'drill and inject barrier',
  'sanitization-services': 'fogging, with a certificate',
};
export const HOTSPOTS = [];
const hs = (g, face, box, slug, where) => HOTSPOTS.push({ g, face, box, slug, spec: SPEC[slug], where });
const ord = ['Ground', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
for (let f = 1; f < FLOORS; f++) {
  const y = f * FH + 0.15;
  for (const b of BAYS) {
    if (b.t === 'win') hs(f, 'F', [b.x0, y + 1.0, D / 2 - 0.3, b.x1, y + 2.2, D / 2 + 0.05], 'mosquito-netting', `${ord[f]} floor, kitchen window`);
    else if (b.t === 'pas') hs(f, 'F', [b.x0, y + 0.25, D / 2 - 2.4, b.x1, y + 2.55, D / 2 + 0.05], 'balcony-safety-nets', `${ord[f]} floor, open passage`);
    else hs(f, 'F', [b.x0, y + 0.25, D / 2 - 1.5, b.x1, y + 2.55, D / 2 + 0.05], f === 3 ? 'children-and-pet-safety' : f % 2 && f !== 7 ? 'invisible-grill' : 'bird-netting', `${ord[f]} floor, balcony`);
  }
  hs(f, 'R', [W / 2 - 1.5, y, -1, W / 2 + 0.05, y + FH - 0.15, 1], 'duct-area-netting', `${ord[f]} floor, service duct`);
}
hs(FLOORS, 'F', [-W / 2, TY + 0.15, D / 2 - 0.3, W / 2, TY + 1.15, D / 2 + 0.05], 'bird-spikes', 'Terrace parapet');
hs(FLOORS, 'F', [-10, TY + 1.35, -4.2, -6, TY + 3.15, -1.8], 'honeycomb-removal', 'Under the water tank');
hs(0, 'F', [-W / 2, 0.15, -D / 2, 7.4, FH, D / 2 + 0.05], 'rodent-control', 'Stilt parking');
hs(0, 'F', [7.4, 0.15, D / 2 - 0.3, W / 2, FH, D / 2 + 0.05], 'sanitization-services', 'Ground floor lobby');
hs(-1, 'F', [-W / 2 - 0.5, GRADE, -D / 2 - 0.5, W / 2 + 0.5, 0, D / 2 + 0.5], 'termite-treatment', 'Plinth and footing');

// Annotations for the exploded view: one per group.
export const ANNOS = [
  { g: -1, p: [W / 2 + 0.7, GRADE - 0.3, D / 2 + 0.7], title: 'Termite barrier', sub: 'footing line' },
  { g: 0, p: [W / 2 + 1.6, GRADE + 0.66, 2], title: 'Bait stations, rat guards', sub: 'ground floor' },
  { g: 1, p: [-9.5, FH + 1.5, D / 2], title: 'Invisible grill', sub: 'first floor balcony' },
  { g: 2, p: [0.1, 2 * FH + 1.75, D / 2], title: 'Mosquito mesh', sub: 'second floor window' },
  { g: 3, p: [-3, 3 * FH + 1.5, D / 2], title: 'Children and pet safety', sub: 'third floor survey' },
  { g: 4, p: [9.6, 4 * FH + 2.0, D / 2], title: 'Safety net', sub: 'fourth floor passage' },
  { g: 5, p: [W / 2, 5 * FH + 1.5, 0], title: 'Duct netting', sub: 'fifth floor shaft' },
  { g: 6, p: [3.5, 6 * FH + 1.5, D / 2], title: 'Bird netting', sub: 'sixth floor balcony' },
  { g: 7, p: [3.5, 7 * FH + 1.5, D / 2], title: 'Bird netting, 50 mm', sub: 'seventh floor balcony' },
  { g: 8, p: [0, TY + 1.3, D / 2], title: 'Bird spikes', sub: 'terrace parapet' },
];
