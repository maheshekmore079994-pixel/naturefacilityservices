// Safety-net demonstration: a horizontal knotted net (plane x,y; sag along z) drawn in Canvas 2D
// from an elevated viewpoint. A weight drops, the net catches it, sways and settles. Illustrative only.
import { NetSim } from './net-sim.js';

export class SafetyDemo {
  constructor(canvas, palette, reduced) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.P = palette; this.reduced = reduced;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.sim = new NetSim({ width: 2.4, height: 1.6, spacing: 0.08, hookSpacing: 0.3, pretension: 0.99, borderPretension: 0.985 });
    this.weight = null; this.yaw = 0.42; this.pitch = 0.62; this.R = 0.2;
    this.running = false; this.idle = 0;
    this.onSettle = null;
  }
  resize(w, h) { this.w = w; this.h = h; this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr); this.scale = Math.min(w / 3.2, h / 2.1); }
  drop() {
    const s = this.sim; s.pos.set(s.home); s.old.set(s.home); s.time = 0;
    this.weight = { x: 0.18, y: -0.1, z: 1.25, ox: 0.18, oy: -0.1, oz: 1.25, settled: false, t: 0 };
    this.running = true; this.idle = 0;
  }
  step() {
    const s = this.sim; const w = this.weight; const dt = 1 / 60;
    const collide = (sim) => {
      if (!w) return;
      const { pos, pinned } = sim; const R = this.R, R2 = R * R; let lift = 0, cnt = 0;
      for (let i = 0; i < sim.n; i++) {
        const k = i * 3; const dx = pos[k] - w.x, dy = pos[k + 1] - w.y; const d2 = dx * dx + dy * dy;
        if (d2 >= R2) continue;
        const surf = w.z - Math.sqrt(R2 - d2);
        if (pos[k + 2] > surf) { const pen = pos[k + 2] - surf; if (!pinned[i]) pos[k + 2] = surf + pen * 0.12; lift += pen; cnt++; }
      }
      if (cnt) w.z += (lift / cnt) * 0.55;
    };
    if (w) {
      const vz = (w.z - w.oz) * 0.985, vx = (w.x - w.ox) * 0.985, vy = (w.y - w.oy) * 0.985;
      w.oz = w.z; w.ox = w.x; w.oy = w.y; w.z += vz - 3.2 * dt * dt; w.x += vx; w.y += vy; w.t += dt;
      // the weight rolls very slightly toward the deepest point of the sag (centre)
      w.x -= w.x * 0.0006; w.y -= w.y * 0.0006;
      if (w.z < -1.2) { w.z = -1.2; }
    }
    s.step({ dt, gravity: [0, 0, -3.2], wind: this.reduced ? 0 : 0.5, damping: 0.985, iterations: 5, collide });
    if (w) {
      const v = Math.abs(w.z - w.oz);
      if (v < 0.00025 && w.t > 1.2) { this.idle++; } else this.idle = 0;
      if (this.idle > 70 && !w.settled) { w.settled = true; this.onSettle && this.onSettle(); }
    }
  }
  project(x, y, z, out) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
    const depth = y1 * cp + z * sp, up = -y1 * sp + z * cp;
    const f = 4.2; const s = f / (f + depth) * this.scale;
    out[0] = this.w * 0.5 + x1 * s; out[1] = this.h * 0.56 - up * s; out[2] = s;
  }
  render() {
    const { ctx, dpr, w, h, P, sim } = this; const pos = sim.pos; const p = [0, 0, 0], q = [0, 0, 0];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const { cols, rows } = sim;
    const line = (a, b) => { this.project(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], p); this.project(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2], q); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
    const wt = this.weight; let wrow = rows;
    if (wt) wrow = Math.round((sim.height / 2 - wt.y) / sim.sy);
    // shadow of the sag on an imagined floor far below is not drawn; keep to the net itself
    const drawRows = (from, to) => {
      ctx.beginPath(); ctx.lineWidth = 1.5; ctx.strokeStyle = P.cord;
      for (let r = from; r < to; r++) for (let c = 0; c < cols - 1; c++) { const i = r * cols + c; if (r === 0 || r === rows - 1) continue; line(i, i + 1); }
      ctx.stroke();
    };
    // columns first (they pass under the weight)
    ctx.beginPath(); ctx.lineWidth = 1.5; ctx.strokeStyle = P.cord;
    for (let c = 1; c < cols - 1; c++) for (let r = 0; r < rows - 1; r++) { const i = r * cols + c; line(i, i + cols); }
    ctx.stroke();
    drawRows(0, Math.min(rows, Math.max(0, wrow + 1)));
    // knots
    ctx.fillStyle = P.knot;
    for (let r = 1; r < rows - 1; r += 1) for (let c = 1; c < cols - 1; c += 1) {
      const k = (r * cols + c) * 3; this.project(pos[k], pos[k + 1], pos[k + 2], p);
      ctx.fillRect(p[0] - 1.2, p[1] - 1.2, 2.4, 2.4);
    }
    // border rope and anchors
    ctx.beginPath(); ctx.lineWidth = 3; ctx.strokeStyle = P.signal; ctx.lineJoin = 'round';
    for (let s = 0; s < sim.ba.length; s++) line(sim.ba[s], sim.bb[s]);
    ctx.stroke();
    ctx.beginPath(); ctx.lineWidth = 2; ctx.strokeStyle = P.steel;
    for (let i = 0; i < sim.hooks.length; i++) {
      const k = sim.hooks[i] * 3, nx = sim.hookNormal[i * 2], ny = sim.hookNormal[i * 2 + 1];
      this.project(pos[k], pos[k + 1], 0, p); this.project(pos[k] + nx * 0.12, pos[k + 1] + ny * 0.12, 0, q); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
    if (wt) {
      this.project(wt.x, wt.y, wt.z, p); const r = this.R * p[2];
      const g = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.4, r * 0.1, p[0], p[1], r);
      g.addColorStop(0, P.weightHi); g.addColorStop(1, P.weight);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
      drawRows(Math.max(0, wrow + 1), rows);
    }
  }
}
