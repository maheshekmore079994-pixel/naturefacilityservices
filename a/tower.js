// Concept A: procedural Mumbai society tower drawn as line art. Three.js 0.170, fat lines from addons.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { BAYS, FH, FLOORS, W, D, GRADE, STORIES, HOTSPOTS, floorOf } from './building.js';

const INK = 0x1f2544, INK2 = 0x8a93ab, THREAD = 0x17a05e;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createTower(canvas, stage, opts) {
  const reduced = !!opts.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaab4c6, 3.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(6, 10, 14); scene.add(sun);

  const faceMat = new THREE.MeshLambertMaterial({ color: 0xf3f6fa, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const deepMat = new THREE.MeshLambertMaterial({ color: 0xaab3c2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); // recess interiors stay visibly darker than the facade
  const noneMat = new THREE.MeshBasicMaterial({ visible: false });
  const lineMats = [];
  const lmat = (color, w, dashed) => {
    const m = new LineMaterial({ color, linewidth: w, dashed: !!dashed, dashSize: 0.5, gapSize: 0.3, alphaToCoverage: true });
    lineMats.push(m); return m;
  };
  const inkMat = lmat(INK, 1.15), ink2Mat = lmat(INK2, 0.9), ink2Dash = lmat(INK2, 0.9, true);
  const netMat = lmat(THREAD, 2.0), netDash = lmat(THREAD, 2.0, true), hiMat = lmat(THREAD, 2.6);

  // ---- group bookkeeping: index -1 = ground works, 0..7 floors, 8 terrace
  const groups = new Map();
  const g = (i) => { if (!groups.has(i)) { const o = new THREE.Group(); o.userData = { ink: [], ink2: [], ink2d: [], base: 0 }; groups.set(i, o); scene.add(o); } return groups.get(i); };
  const M = new THREE.Matrix4();
  const addMesh = (gi, geo, pos, mat, rotY, store = 'ink') => {
    const mesh = new THREE.Mesh(geo, mat || faceMat);
    mesh.position.set(pos[0], pos[1], pos[2]); if (rotY) mesh.rotation.y = rotY; mesh.updateMatrix();
    g(gi).add(mesh);
    const e = new THREE.EdgesGeometry(geo, 8).attributes.position.array; const out = g(gi).userData[store]; const v = new THREE.Vector3();
    for (let i = 0; i < e.length; i += 3) { v.set(e[i], e[i + 1], e[i + 2]).applyMatrix4(mesh.matrix); out.push(v.x, v.y, v.z); }
    return mesh;
  };
  const box = (gi, sx, sy, sz, cx, cy, cz, mat, openFace) => {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    let m = mat || faceMat;
    if (openFace !== undefined) { m = [mat, mat, mat, mat, mat, mat]; m[openFace] = noneMat; }
    return addMesh(gi, geo, [cx, cy, cz], m);
  };
  const seg = (gi, store, a, b) => g(gi).userData[store].push(a[0], a[1], a[2], b[0], b[1], b[2]);

  // wall panel with holes. face: 'F' (+z), 'B' (-z), 'R' (+x), 'L' (-x). u along the face, v up from y0.
  const T = 0.25;
  const panel = (gi, face, u0, u1, y0, h, holes) => {
    const flip = face === 'R' || face === 'B';
    const mapU = (u) => (flip ? -u : u);
    const a = Math.min(mapU(u0), mapU(u1)), b = Math.max(mapU(u0), mapU(u1));
    const s = new THREE.Shape(); s.moveTo(a, 0); s.lineTo(b, 0); s.lineTo(b, h); s.lineTo(a, h); s.closePath();
    for (const [hu0, hu1, hv0, hv1] of holes) {
      const p = new THREE.Path(); const x0 = Math.min(mapU(hu0), mapU(hu1)), x1 = Math.max(mapU(hu0), mapU(hu1));
      p.moveTo(x0, hv0); p.lineTo(x1, hv0); p.lineTo(x1, hv1); p.lineTo(x0, hv1); p.closePath(); s.holes.push(p);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
    const half = { F: [0, y0, D / 2 - T, 0], B: [0, y0, -D / 2, Math.PI], R: [W / 2 - T, y0, 0, Math.PI / 2], L: [-W / 2, y0, 0, -Math.PI / 2] }[face];
    return addMesh(gi, geo, [half[0], half[1], half[2]], faceMat, half[3]);
  };

  // ---- ground works (group -1)
  const GW = -1;
  box(GW, W + 1, 0.6, D + 1, 0, GRADE + 0.3, 0);                       // plinth
  const gx = W / 2 + 14, gz = D / 2 + 12;                                // ground datum frame
  seg(GW, 'ink2', [-gx, GRADE, gz], [gx, GRADE, gz]); seg(GW, 'ink2', [gx, GRADE, gz], [gx, GRADE, -gz]);
  seg(GW, 'ink2', [gx, GRADE, -gz], [-gx, GRADE, -gz]); seg(GW, 'ink2', [-gx, GRADE, -gz], [-gx, GRADE, gz]);
  const fy = GRADE - 1.8, px = W / 2 + 0.5, pz = D / 2 + 0.5;            // footing outline, dashed
  for (const [a, b] of [[[-px, fy, pz], [px, fy, pz]], [[px, fy, pz], [px, fy, -pz]], [[px, fy, -pz], [-px, fy, -pz]], [[-px, fy, -pz], [-px, fy, pz]]]) seg(GW, 'ink2d', a, b);
  for (const [x, z] of [[-px, pz], [px, pz], [px, -pz], [-px, -pz]]) seg(GW, 'ink2d', [x, GRADE, z], [x, fy, z]);

  // ---- floors
  const H_BAL = [0.25, 2.55], H_WIN = [1.0, 2.2];
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH;
    box(f, W + 0.5, 0.15, D + 0.5, 0, y + 0.075, 0);                   // slab with projecting edge
    g(f).userData.base = y;
    if (f === 0) {                                                       // stilt parking + lobby
      for (const x of [-11.8, -8, -4, 0, 4]) for (const z of [-5.8, 0, 5.8]) box(0, 0.4, FH - 0.15, 0.4, x, y + 0.15 + (FH - 0.15) / 2, z);
      panel(0, 'F', 7.4, 12, y + 0.15, FH - 0.15, [[8.6, 9.8, 0.1, 2.3]]);
      panel(0, 'R', -6, 6, y + 0.15, FH - 0.15, [[-4.4, -3.2, 1.0, 2.2], [3.2, 4.4, 1.0, 2.2]]);
      panel(0, 'B', 7.4, 12, y + 0.15, FH - 0.15, []);
      box(0, 0.25, FH - 0.15, D, 7.4, y + 0.15 + (FH - 0.15) / 2, 0);
      continue;
    }
    const holes = BAYS.map((b) => [b.x0, b.x1, ...(b.t === 'win' ? H_WIN : H_BAL)]);
    panel(f, 'F', -W / 2, W / 2, y + 0.15, FH - 0.15, holes);
    panel(f, 'B', -W / 2, W / 2, y + 0.15, FH - 0.15, [-10, -6, -2, 2, 6, 10].map((x) => [x - 0.6, x + 0.6, ...H_WIN]));
    panel(f, 'L', -6, 6, y + 0.15, FH - 0.15, [[-4.1, -2.9, ...H_WIN], [2.9, 4.1, ...H_WIN]]);
    panel(f, 'R', -6, -1, y + 0.15, FH - 0.15, [[-4.4, -3.2, ...H_WIN]]);
    panel(f, 'R', 1, 6, y + 0.15, FH - 0.15, [[3.2, 4.4, ...H_WIN]]);
    // duct channel: recess 1.5 deep, open on +x (face index 0)
    box(f, 1.5, FH - 0.15, 2, W / 2 - 0.75, y + 0.15 + (FH - 0.15) / 2, 0, deepMat, 0);
    for (const z of [-0.55, 0, 0.55]) seg(f, 'ink2', [W / 2 - 1.1, y + 0.15, z], [W / 2 - 1.1, y + FH, z]);
    seg(f, 'ink2', [W / 2 - 1.1, y + 1.2, -0.55], [W / 2 - 0.2, y + 1.2, -0.55]);
    for (const b of BAYS) {
      const cx = (b.x0 + b.x1) / 2, w = b.x1 - b.x0;
      if (b.t === 'win') {
        box(f, w, H_WIN[1] - H_WIN[0], T, cx, y + 0.15 + (H_WIN[0] + H_WIN[1]) / 2, D / 2 - T / 2, deepMat, 4);
        seg(f, 'ink2', [cx, y + 0.15 + H_WIN[0], D / 2 - 0.05], [cx, y + 0.15 + H_WIN[1], D / 2 - 0.05]);
        seg(f, 'ink2', [b.x0, y + 0.15 + 1.6, D / 2 - 0.05], [b.x1, y + 0.15 + 1.6, D / 2 - 0.05]);
      } else {
        const h = H_BAL[1] - H_BAL[0], deep = b.t === 'bal' ? 1.5 : 2.4;
        box(f, w, h, deep, cx, y + 0.15 + (H_BAL[0] + H_BAL[1]) / 2, D / 2 - deep / 2, deepMat, 4);
        if (b.t === 'bal') {                                             // railing: two rails and balusters
          const zr = D / 2 - 0.08, yb = y + 0.15 + H_BAL[0];
          seg(f, 'ink', [b.x0, yb + 1.05, zr], [b.x1, yb + 1.05, zr]); seg(f, 'ink2', [b.x0, yb + 0.12, zr], [b.x1, yb + 0.12, zr]);
          for (let x = b.x0 + 0.15; x < b.x1; x += 0.3) seg(f, 'ink2', [x, yb + 0.12, zr], [x, yb + 1.05, zr]);
        } else {                                                         // passage parapet
          box(f, w, 0.9, T, cx, y + 0.15 + H_BAL[0] + 0.45, D / 2 - T / 2);
        }
      }
    }
  }
  // ---- terrace (group 8)
  const TY = FLOORS * FH, TG = FLOORS;
  box(TG, W + 0.5, 0.15, D + 0.5, 0, TY + 0.075, 0); g(TG).userData.base = TY;
  box(TG, W, 1.0, 0.15, 0, TY + 0.65, D / 2 - 0.075); box(TG, W, 1.0, 0.15, 0, TY + 0.65, -D / 2 + 0.075);
  box(TG, 0.15, 1.0, D, W / 2 - 0.075, TY + 0.65, 0); box(TG, 0.15, 1.0, D, -W / 2 + 0.075, TY + 0.65, 0);
  box(TG, 3.6, 2.8, 3.6, 9.6, TY + 0.15 + 1.4, 0);                      // lift machine room
  for (const [x, z] of [[-9.6, -3.8], [-6.4, -3.8], [-9.6, -2.2], [-6.4, -2.2]]) box(TG, 0.3, 1.2, 0.3, x, TY + 0.15 + 0.6, z, deepMat);
  box(TG, 4, 1.8, 2.4, -8, TY + 0.15 + 1.2 + 0.9, -3);                  // water tank

  // ---- build the fat line objects per group
  const toLines = (arr, mat, dashed) => {
    if (!arr.length) return null;
    const geo = new LineSegmentsGeometry(); geo.setPositions(arr);
    const l = new LineSegments2(geo, mat); if (dashed) l.computeLineDistances(); l.userData.total = arr.length / 6; return l;
  };
  const inkLines = [];
  for (const [, grp] of groups) {
    const u = grp.userData;
    for (const [k, mat, d] of [['ink', inkMat, 0], ['ink2', ink2Mat, 0], ['ink2d', ink2Dash, 1]]) { const l = toLines(u[k], mat, d); if (l) { grp.add(l); inkLines.push(l); } }
  }

  // ---- nets and treatments per story (accent). Each returns {line, group}
  const gridSegs = (o, u, v, lu, lv, du, dv) => {
    const a = []; const P = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t];
    const push = (p, q) => a.push(...p, ...q);
    push(P(0, 0), P(lu, 0)); push(P(lu, 0), P(lu, lv)); push(P(lu, lv), P(0, lv)); push(P(0, lv), P(0, 0));
    for (let t = lv - dv; t > 0.001; t -= dv) push(P(0, t), P(lu, t));
    for (let s = du; s < lu - 0.001; s += du) push(P(s, 0), P(s, lv));
    return a;
  };
  const rectSegs = (y, ox, oz) => {
    const x = W / 2 + ox, z = D / 2 + oz;
    return [-x, y, z, x, y, z, x, y, z, x, y, -z, x, y, -z, -x, y, -z, -x, y, -z, -x, y, z];
  };
  const nets = []; // index = story
  const addNet = (story, gi, arr, mat, dashed) => { const l = toLines(arr, mat, dashed); l.geometry.instanceCount = 0; l.visible = false; g(gi).add(l); nets[story] = { line: l, p: 0 }; };
  // 0 basement: termite barrier, dashed ring at grade + injection ticks along the plinth
  { const a = rectSegs(GRADE + 0.02, 0.9, 0.9); const z = D / 2 + 0.7;
    for (let x = -W / 2; x <= W / 2; x += 0.8) a.push(x, GRADE + 0.02, z, x, GRADE - 0.9, z);
    for (let zz = -D / 2; zz <= D / 2; zz += 0.8) a.push(W / 2 + 0.7, GRADE + 0.02, zz, W / 2 + 0.7, GRADE - 0.9, zz);
    addNet(0, GW, a, netDash, true); }
  // 1 ground: bait-station perimeter (dashed ring with station squares)
  { const a = rectSegs(GRADE + 0.65, 1.6, 1.6); const sq = (x, z) => { const s = 0.22, y = GRADE + 0.66; a.push(x - s, y, z - s, x + s, y, z - s, x + s, y, z - s, x + s, y, z + s, x + s, y, z + s, x - s, y, z + s, x - s, y, z + s, x - s, y, z - s); };
    for (let x = -W / 2; x <= W / 2 + 0.1; x += 6) { sq(x, D / 2 + 1.6); sq(x, -D / 2 - 1.6); }
    for (const z of [-D / 2 + 2, 2]) { sq(W / 2 + 1.6, z); sq(-W / 2 - 1.6, z); }
    addNet(1, GW, a, netMat); }
  // 2 second floor kitchen window (bay index of the middle window), fine mesh
  const winB = BAYS.filter((b) => b.t === 'win')[1];
  addNet(2, 2, gridSegs([winB.x0, 2 * FH + 0.15 + H_WIN[0], D / 2 + 0.02], [1, 0, 0], [0, 1, 0], winB.x1 - winB.x0, H_WIN[1] - H_WIN[0], 0.08, 0.08), netMat);
  // 3 fourth floor passage: knotted safety net
  const pas = BAYS.find((b) => b.t === 'pas');
  addNet(3, 4, gridSegs([pas.x0, 4 * FH + 0.15 + H_BAL[0], D / 2 + 0.02], [1, 0, 0], [0, 1, 0], pas.x1 - pas.x0, H_BAL[1] - H_BAL[0], 0.2, 0.2), netMat);
  // 4 duct: one net across the shaft mouth per floor, drawn bottom-up, attached to the ground works group so it stays whole;
  //   in exploded view it is rebuilt per floor (see setExploded).
  const ductNetFor = (f) => gridSegs([W / 2 + 0.02, f * FH + 0.15, -1], [0, 0, 1], [0, 1, 0], 2, FH - 0.15, 0.3, 0.3);
  { const a = []; for (let f = 1; f < FLOORS; f++) a.push(...ductNetFor(f)); addNet(4, GW, a, netMat); }
  const ductPerFloor = []; for (let f = 1; f < FLOORS; f++) { const l = toLines(ductNetFor(f), netMat); l.visible = false; g(f).add(l); ductPerFloor.push(l); }
  // 5 seventh floor balcony C: 50 mm pigeon net (illustrative spacing)
  const balC = BAYS.filter((b) => b.t === 'bal')[2];
  addNet(5, 7, gridSegs([balC.x0, 7 * FH + 0.15 + H_BAL[0], D / 2 + 0.02], [1, 0, 0], [0, 1, 0], balC.x1 - balC.x0, H_BAL[1] - H_BAL[0], 0.2, 0.2), netMat);
  // extra nets for the exploded view: every other balcony gets a grid (bird net) or cable lines (invisible grill)
  const extra = [];
  for (let f = 1; f < FLOORS; f++) for (const b of BAYS) {
    if (b.t !== 'bal' || (f === 7 && b === balC)) continue;
    const grill = f % 2 === 1 && f !== 7;
    const arr = grill ? (() => { const a = []; for (let yy = 0.1; yy < H_BAL[1] - H_BAL[0]; yy += 0.12) a.push(b.x0, f * FH + 0.15 + H_BAL[0] + yy, D / 2 + 0.02, b.x1, f * FH + 0.15 + H_BAL[0] + yy, D / 2 + 0.02); return a; })()
      : gridSegs([b.x0, f * FH + 0.15 + H_BAL[0], D / 2 + 0.02], [1, 0, 0], [0, 1, 0], b.x1 - b.x0, H_BAL[1] - H_BAL[0], 0.25, 0.25);
    const l = toLines(arr, netMat); l.visible = false; g(f).add(l); extra.push(l);
  }
  { const a = []; for (let x = -W / 2 + 0.3; x < W / 2; x += 0.4) a.push(x, TY + 1.15, D / 2 - 0.075, x, TY + 1.45, D / 2 - 0.075); const l = toLines(a, netMat); l.visible = false; g(TG).add(l); extra.push(l); }

  // ---- hover highlight: unit rectangle
  const hi = toLines([0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0], hiMat); hi.visible = false; scene.add(hi);

  // ---- pigeons: instanced bodies and wings
  const body = new THREE.BufferGeometry();
  const N = [0.17, 0.03, 0], Tt = [-0.19, 0.06, 0], P = [0.03, 0.1, 0], Q = [0, -0.04, 0], L = [0, 0.03, -0.06], R = [0, 0.03, 0.06];
  body.setAttribute('position', new THREE.Float32BufferAttribute([N, P, L, N, R, P, N, L, Q, N, Q, R, Tt, L, P, Tt, P, R, Tt, Q, L, Tt, R, Q].flat(), 3)); body.computeVertexNormals();
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.08, 0, -0.07, 0.09, -0.22, 0.08, 0.09, -0.2, 0, 0.08, 0, 0.08, 0.09, 0.2, -0.07, 0.09, 0.22], 3)); wing.computeVertexNormals();
  const birdMat = new THREE.MeshLambertMaterial({ color: 0x5a6280, side: THREE.DoubleSide, flatShading: true });
  const birds = [];
  const perch = (x, y, z, key, yaw) => birds.push({ p: V(x, y, z), key, yaw: yaw ?? (Math.random() * 1.2 - 0.6), t: -1, dir: V(0.5 + Math.random(), 0, 1).normalize() });
  const bals = BAYS.filter((b) => b.t === 'bal');
  for (let f = 1; f < FLOORS; f++) {
    const b = bals[(f * 2) % 3], b2 = bals[(f * 2 + 1) % 3];
    perch(b.x0 + 0.5 + Math.random() * 1.8, f * FH + 0.15 + H_BAL[0] + 1.08, D / 2 - 0.08, 'bal' + f);
    if (f % 2) perch(b2.x0 + 0.4 + Math.random() * 2, f * FH + 0.15 + H_BAL[0] + 1.08, D / 2 - 0.08, 'bal' + f);
    perch(W / 2 - 1.1, f * FH + 1.22, -0.55, 'duct', 0.3);
    if (f === 2) { perch(winB.x0 + 0.3, 2 * FH + 0.15 + H_WIN[0] + 0.02, D / 2 + 0.06, 'win2', 0.2); perch(winB.x1 - 0.3, 2 * FH + 0.15 + H_WIN[0] + 0.02, D / 2 + 0.06, 'win2', -0.4); }
    if (f === 7) { perch(balC.x0 + 0.6, 7 * FH + 0.15 + H_BAL[0] + 1.08, D / 2 - 0.08, 'bal7', 0.5); perch(balC.x1 - 0.7, 7 * FH + 0.15 + H_BAL[0] + 1.08, D / 2 - 0.08, 'bal7', -0.3); }
    if (f === 4) { perch(pas.x0 + 0.7, 4 * FH + 0.15 + H_BAL[0] + 0.92, D / 2 - 0.12, 'pas4'); perch(pas.x1 - 0.5, 4 * FH + 0.15 + H_BAL[0] + 0.92, D / 2 - 0.12, 'pas4'); }
  }
  for (let i = 0; i < 9; i++) perch(-W / 2 + 1 + i * 2.6 + Math.random(), TY + 1.17, D / 2 - 0.075, 'roof');
  perch(-7.6, TY + 0.15 + 1.2 + 1.8 + 0.02, -3.4, 'roof', 1.2); perch(-8.8, TY + 0.15 + 1.2 + 1.8 + 0.02, -2.6, 'roof', -0.8);
  const bodies = new THREE.InstancedMesh(body, birdMat, birds.length), wings = new THREE.InstancedMesh(wing, birdMat, birds.length);
  scene.add(bodies, wings);
  const dummy = new THREE.Object3D();
  const flown = new Set();
  const layBirds = (dt) => {
    let anyFlying = false;
    birds.forEach((b, i) => {
      let pos = b.p, sc = 1, flap = 0.28, pitch = 0;
      if (b.t >= 0) {
        if (reduced || b.t >= 1) { sc = 0; } else {
          anyFlying = true; b.t += dt / 2.6; const t = Math.min(b.t, 1);
          pos = b.p.clone().addScaledVector(b.dir, t * t * 18 + t * 2); pos.y += t * 10 + 2.2 * Math.sin(Math.PI * t);
          flap = 0.45 + 0.6 * Math.abs(Math.sin(t * 46)); pitch = -0.35; sc = 1 - Math.max(0, t - 0.8) * 5;
        }
      }
      const yaw = b.t >= 0 ? Math.atan2(b.dir.x, b.dir.z) + Math.PI / 2 : b.yaw;
      const fo = floorOffset(floorOf(b.p.y));
      dummy.position.set(pos.x, pos.y + fo, pos.z); dummy.rotation.set(0, yaw, pitch); dummy.scale.setScalar(Math.max(sc, 0.0001));
      dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(Math.max(sc, 0.0001), Math.max(sc, 0.0001), Math.max(sc * flap, 0.0001)); dummy.updateMatrix(); wings.setMatrixAt(i, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = true; wings.instanceMatrix.needsUpdate = true;
    return anyFlying;
  };
  const scare = (key) => { if (flown.has(key)) return; flown.add(key); birds.forEach((b) => { if (b.key === key && b.t < 0) b.t = Math.random() * -0.25; }); };
  const calm = (key) => { if (!flown.has(key)) return; flown.delete(key); birds.forEach((b) => { if (b.key === key) b.t = -1; }); };
  const SCARE = { 2: ['win2'], 3: ['pas4'], 4: ['duct'], 5: ['bal1', 'bal2', 'bal3', 'bal4', 'bal5', 'bal6', 'bal7'] };

  // ---- explode offsets
  const GAP = 2.2; let explodeT = 0; // 0 closed, 1 open
  const floorOffset = (gi) => (gi < 0 ? 0 : gi * GAP * explodeT);
  const applyExplode = () => { for (const [gi, grp] of groups) grp.position.y = floorOffset(gi); };

  // ---- camera rig
  const rig = { ...STORIES[0].cam };
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let aspect = 1;
  const placeCamera = () => {
    const az = THREE.MathUtils.degToRad(rig.az + par.x * 4), el = THREE.MathUtils.degToRad(rig.el + par.y * 2.5);
    const d = rig.dist * Math.max(1, 0.98 / aspect);
    camera.position.set(rig.x + d * Math.cos(el) * Math.sin(az), rig.y + d * Math.sin(el), rig.z + d * Math.cos(el) * Math.cos(az));
    camera.lookAt(rig.x, rig.y, rig.z);
  };
  const tweenRig = (to, dur = 1.5) => {
    if (reduced || !window.gsap) { Object.assign(rig, to); return; }
    window.gsap.to(rig, { ...to, duration: dur, ease: 'power3.inOut', overwrite: true, onUpdate: mark });
  };
  let dirty = true, flying = true;
  const mark = () => { dirty = true; };

  // ---- story state
  let story = -1, exploded = false;
  const setNet = (i, on) => {
    const n = nets[i]; if (!n) return; const target = on ? 1 : 0; if (n.p === target && !n.tw) return;
    const apply = () => { const c = Math.round(n.p * n.line.userData.total); n.line.geometry.instanceCount = c; n.line.visible = c > 0; mark(); };
    if (reduced || !window.gsap) { n.p = target; apply(); return; }
    if (n.tw) n.tw.kill();
    n.tw = window.gsap.to(n, { p: target, duration: on ? 1.6 : 0.5, ease: on ? 'power1.inOut' : 'power1.in', onUpdate: apply, onComplete: () => { n.tw = null; } });
  };
  const applyStory = () => {
    mark(); flying = true;
    for (let i = 0; i < nets.length; i++) setNet(i, exploded || i <= story);
    for (const k in SCARE) for (const key of SCARE[k]) { if (exploded || Number(k) <= story) scare(key); else calm(key); }
    if (!exploded && story >= 0) tweenRig(STORIES[story + 1].cam); else if (!exploded) tweenRig(STORIES[0].cam);
  };

  // ---- API
  const api = {
    setStory(i) { if (i === story) return; story = i; applyStory(); api.onChange && api.onChange(); },
    setExploded(on) {
      exploded = on; applyStory();
      const show = (l, v) => { l.visible = v; };
      ductPerFloor.forEach((l) => show(l, on)); extra.forEach((l) => show(l, on)); if (on) nets[4].line.visible = false;
      const done = () => { if (!on) { nets[4].line.visible = nets[4].p > 0; } };
      if (reduced || !window.gsap) { explodeT = on ? 1 : 0; applyExplode(); done(); } else {
        window.gsap.to({ t: explodeT }, { t: on ? 1 : 0, duration: 1.4, ease: 'power3.inOut', onUpdate() { explodeT = this.targets()[0].t; applyExplode(); mark(); }, onComplete: done, overwrite: true });
      }
      if (on) tweenRig({ x: -4, y: 20, z: 2, dist: 76, az: 38, el: 12 }, 1.6);
      else tweenRig(STORIES[story + 1]?.cam || STORIES[0].cam, 1.6);
    },
    setPointer(nx, ny) { if (!reduced) { par.tx = nx; par.ty = ny; mark(); } },
    project(p, gi) { const v = V(p[0], p[1] + floorOffset(gi), p[2]).project(camera); return [(v.x + 1) / 2 * size.w, (1 - v.y) / 2 * size.h, v.z < 1]; },
    pick(px, py) {
      const ndc = new THREE.Vector2((px / size.w) * 2 - 1, -(py / size.h) * 2 + 1);
      ray.setFromCamera(ndc, camera); let best = null, bd = Infinity; const hitP = new THREE.Vector3();
      for (const h of HOTSPOTS) {
        const gi = h.g, off = floorOffset(gi); tmpBox.min.set(h.box[0], h.box[1] + off, h.box[2]); tmpBox.max.set(h.box[3], h.box[4] + off, h.box[5]);
        if (ray.ray.intersectBox(tmpBox, hitP)) { const d = hitP.distanceTo(camera.position); if (d < bd) { bd = d; best = h; } }
      }
      return best;
    },
    highlight(h) {
      mark(); if (!h) { hi.visible = false; return; }
      const [x0, y0, z0, x1, y1, z1] = h.box; const off = floorOffset(h.g);
      hi.visible = true;
      if (h.face === 'R') { hi.position.set(x1, y0 + off, z0); hi.rotation.set(0, Math.PI / 2, 0); hi.scale.set(z1 - z0, y1 - y0, 1); hi.position.z = z1; }
      else { hi.position.set(x0, y0 + off, z1); hi.rotation.set(0, 0, 0); hi.scale.set(x1 - x0, y1 - y0, 1); }
    },
    resize() {
      const r = stage.getBoundingClientRect(); size.w = Math.max(1, Math.round(r.width)); size.h = Math.max(1, Math.round(r.height));
      aspect = size.w / size.h; camera.aspect = aspect; camera.updateProjectionMatrix();
      renderer.setSize(size.w, size.h, false); for (const m of lineMats) m.resolution.set(size.w, size.h); mark();
    },
    setPaused(p) { paused = p; if (!p) loop(); },
    onChange: null,
    reveal: 1,
  };
  const ray = new THREE.Raycaster(), tmpBox = new THREE.Box3(), size = { w: 1, h: 1 };
  let paused = false, rafId = 0, last = performance.now();

  // ---- load-in: the ink lines are drawn bottom to top once
  const totalInk = inkLines.reduce((s, l) => s + l.userData.total, 0);
  const applyReveal = (t) => { let acc = 0; for (const l of inkLines) { const n = l.userData.total; const c = Math.round(THREE.MathUtils.clamp((t * totalInk - acc) / n, 0, 1) * n); l.geometry.instanceCount = c; l.visible = c > 0; acc += n; } };
  inkLines.sort((a, b) => a.parent.userData.base - b.parent.userData.base);
  if (reduced || !window.gsap) applyReveal(1); else { const o = { t: 0 }; applyReveal(0); window.gsap.to(o, { t: 1, duration: 2.2, ease: 'power2.out', onUpdate: () => { applyReveal(o.t); mark(); } }); }

  const loop = () => {
    if (paused) return;
    rafId = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    const settling = Math.abs(par.tx - par.x) > 0.002 || Math.abs(par.ty - par.y) > 0.002;
    if (!dirty && !flying && !settling) return;              // render only when something changed
    dirty = false;
    par.x += (par.tx - par.x) * 0.06; par.y += (par.ty - par.y) * 0.06;
    placeCamera();
    flying = layBirds(dt);
    renderer.render(scene, camera);
    api.onFrame && api.onFrame();
  };
  api.resize(); placeCamera(); layBirds(0); applyStory(); loop();
  window.addEventListener('resize', api.resize);
  return api;
}
