// Verlet mass-spring net. Plane coordinates x,y (metres), z = out of plane.
// Mesh cords are distance constraints at slightly less than grid pitch (pre-tension);
// the border rope is a stiffer loop solved twice per iteration; hooks are pinned points.
export class NetSim {
  constructor(opts) { this.build(opts); }

  build({ width, height, spacing, hookSpacing = 0.3, pretension = 0.985, borderPretension = 0.965, pinAllBorder = false }) {
    const cols = Math.max(4, Math.round(width / spacing)) + 1;
    const rows = Math.max(4, Math.round(height / spacing)) + 1;
    const n = cols * rows;
    this.cols = cols; this.rows = rows; this.n = n;
    this.width = width; this.height = height; this.spacing = spacing;
    const sx = width / (cols - 1), sy = height / (rows - 1);
    this.sx = sx; this.sy = sy;
    const pos = new Float32Array(n * 3), old = new Float32Array(n * 3), home = new Float32Array(n * 3);
    const pinned = new Uint8Array(n);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      pos[i] = -width / 2 + c * sx; pos[i + 1] = height / 2 - r * sy; pos[i + 2] = 0;
    }
    old.set(pos); home.set(pos);
    // ordered border loop: top L->R, right T->B, bottom R->L, left B->T
    const loop = [];
    for (let c = 0; c < cols; c++) loop.push(c);
    for (let r = 1; r < rows; r++) loop.push(r * cols + cols - 1);
    for (let c = cols - 2; c >= 0; c--) loop.push((rows - 1) * cols + c);
    for (let r = rows - 2; r >= 1; r--) loop.push(r * cols);
    this.loop = Int32Array.from(loop);
    // hooks: corners plus every hookSpacing along each side
    const hooks = []; const hookNormal = [];
    const perSide = (len, pitch) => Math.max(1, Math.round(len / hookSpacing));
    const addHook = (idx, nx, ny) => { if (!pinned[idx]) { pinned[idx] = 1; hooks.push(idx); hookNormal.push(nx, ny); } };
    const hx = perSide(width), hy = perSide(height);
    for (let k = 0; k <= hx; k++) { const c = Math.round(k * (cols - 1) / hx); addHook(c, 0, 1); addHook((rows - 1) * cols + c, 0, -1); }
    for (let k = 0; k <= hy; k++) { const r = Math.round(k * (rows - 1) / hy); addHook(r * cols + cols - 1, 1, 0); addHook(r * cols, -1, 0); }
    if (pinAllBorder) for (const idx of loop) if (!pinned[idx]) { pinned[idx] = 1; }
    this.hooks = Int32Array.from(hooks); this.hookNormal = Float32Array.from(hookNormal);
    // constraints: interior mesh (excluding border edges) and border loop edges
    const ma = [], mb = [], ml = [], ba = [], bb = [], bl = [];
    const isBorderEdge = (r1, c1, r2, c2) => (r1 === r2 && (r1 === 0 || r1 === rows - 1)) || (c1 === c2 && (c1 === 0 || c1 === cols - 1));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) { const j = i + 1; if (isBorderEdge(r, c, r, c + 1)) { ba.push(i); bb.push(j); bl.push(sx * borderPretension); } else { ma.push(i); mb.push(j); ml.push(sx * pretension); } }
      if (r + 1 < rows) { const j = i + cols; if (isBorderEdge(r, c, r + 1, c)) { ba.push(i); bb.push(j); bl.push(sy * borderPretension); } else { ma.push(i); mb.push(j); ml.push(sy * pretension); } }
    }
    this.ma = Int32Array.from(ma); this.mb = Int32Array.from(mb); this.ml = Float32Array.from(ml);
    this.ba = Int32Array.from(ba); this.bb = Int32Array.from(bb); this.bl = Float32Array.from(bl);
    this.pos = pos; this.old = old; this.home = home; this.pinned = pinned;
    this.grab = null; this.hover = null; this.time = 0;
    this.segCount = this.ma.length + this.ba.length;
  }

  // env: { dt, gravity:[gx,gy,gz], wind, damping, iterations }
  step(env) {
    const { pos, old, pinned, n } = this;
    const dt = env.dt || 1 / 60, dt2 = dt * dt, damp = env.damping ?? 0.98;
    const [gx, gy, gz] = env.gravity || [0, -1.2, 0];
    const wind = env.wind || 0; const t = (this.time += dt);
    const gust = 0.55 + 0.45 * Math.sin(t * 0.37) * Math.sin(t * 0.11 + 1.3);
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const k = i * 3;
      const x = pos[k], y = pos[k + 1], z = pos[k + 2];
      let az = gz;
      if (wind) az += wind * gust * (Math.sin(x * 3.1 + t * 1.9) * Math.sin(y * 2.4 - t * 1.2) + 0.5 * Math.sin(x * 1.3 - y * 0.8 + t * 0.7));
      const vx = (x - old[k]) * damp, vy = (y - old[k + 1]) * damp, vz = (z - old[k + 2]) * damp;
      old[k] = x; old[k + 1] = y; old[k + 2] = z;
      pos[k] = x + vx + gx * dt2; pos[k + 1] = y + vy + gy * dt2; pos[k + 2] = z + vz + az * dt2;
    }
    const iters = env.iterations || 4;
    for (let it = 0; it < iters; it++) {
      this.solve(this.ma, this.mb, this.ml);
      this.solve(this.ba, this.bb, this.bl);
      this.solve(this.ba, this.bb, this.bl);
      if (this.grab) this.applyGrab();
      if (env.collide) env.collide(this, it);
    }
    if (this.hover) this.press(this.hover.x, this.hover.y, this.hover.r, this.hover.depth);
  }

  solve(A, B, L) {
    const { pos, pinned } = this;
    for (let c = 0, m = A.length; c < m; c++) {
      const a = A[c] * 3, b = B[c] * 3;
      const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const diff = (d - L[c]) / d;
      const pa = pinned[A[c]], pb = pinned[B[c]];
      if (pa && pb) continue;
      if (pa) { pos[b] -= dx * diff; pos[b + 1] -= dy * diff; pos[b + 2] -= dz * diff; }
      else if (pb) { pos[a] += dx * diff; pos[a + 1] += dy * diff; pos[a + 2] += dz * diff; }
      else {
        const h = diff * 0.5;
        pos[a] += dx * h; pos[a + 1] += dy * h; pos[a + 2] += dz * h;
        pos[b] -= dx * h; pos[b + 1] -= dy * h; pos[b + 2] -= dz * h;
      }
    }
  }

  // points within r of (x,y) in plane
  nearby(x, y, r) {
    const { pos, pinned, n } = this; const out = []; const r2 = r * r;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const k = i * 3; const dx = pos[k] - x, dy = pos[k + 1] - y; const d2 = dx * dx + dy * dy;
      if (d2 < r2) { const w = 1 - d2 / r2; out.push(i, w * w * (3 - 2 * w)); }
    }
    return out;
  }

  // soft continuous pull toward +z (hover)
  press(x, y, r, depth) {
    const { pos } = this; const near = this.nearby(x, y, r);
    for (let q = 0; q < near.length; q += 2) {
      const k = near[q] * 3, w = near[q + 1];
      pos[k + 2] += (depth * w - pos[k + 2]) * 0.18 * w;
    }
  }

  // velocity kick toward +z (pigeon strike, dropped object)
  impulse(x, y, r, vz, dt = 1 / 60) {
    const { old } = this; const near = this.nearby(x, y, r);
    for (let q = 0; q < near.length; q += 2) old[near[q] * 3 + 2] -= vz * dt * near[q + 1];
  }

  startGrab(x, y, r, depth) {
    const near = this.nearby(x, y, r);
    if (!near.length) return false;
    const base = new Float32Array(near.length / 2 * 3);
    for (let q = 0, j = 0; q < near.length; q += 2, j += 3) { const k = near[q] * 3; base[j] = this.pos[k]; base[j + 1] = this.pos[k + 1]; base[j + 2] = this.pos[k + 2]; }
    this.grab = { near, base, dx: 0, dy: 0, depth, x, y };
    return true;
  }
  moveGrab(x, y) { if (this.grab) { this.grab.dx = x - this.grab.x; this.grab.dy = y - this.grab.y; } }
  endGrab() { this.grab = null; }
  applyGrab() {
    const { pos, old } = this; const g = this.grab;
    // limit how far the net can be dragged: cords stretch a little, not infinitely
    const lim = this.spacing * 1.6; const len = Math.hypot(g.dx, g.dy); const s = len > lim ? lim / len : 1;
    const dx = g.dx * s, dy = g.dy * s;
    for (let q = 0, j = 0; q < g.near.length; q += 2, j += 3) {
      const k = g.near[q] * 3, w = g.near[q + 1];
      const tx = g.base[j] + dx * w, ty = g.base[j + 1] + dy * w, tz = g.depth * w;
      pos[k] += (tx - pos[k]) * w; pos[k + 1] += (ty - pos[k + 1]) * w; pos[k + 2] += (tz - pos[k + 2]) * w;
      old[k] = pos[k]; old[k + 1] = pos[k + 1]; old[k + 2] = pos[k + 2];
    }
  }
}
