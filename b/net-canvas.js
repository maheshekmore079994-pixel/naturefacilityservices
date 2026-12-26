// Canvas 2D renderer for the hero net (no-WebGL fallback). Same simulation, cheaper grid.
export class NetCanvas {
  constructor(canvas, palette) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.palette = palette;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dist = 3.2; this.fovTan = Math.tan((34 / 2) * Math.PI / 180);
  }
  viewSize(w, h) { const vh = 2 * this.dist * this.fovTan; return { w: vh * (w / h), h: vh }; }
  resize(w, h) {
    this.w = w; this.h = h; this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    const v = this.viewSize(w, h); this.scale = h / v.h; // px per metre at z=0
  }
  setSim(sim, cordPx) { this.sim = sim; this.cordPx = cordPx; }
  project(x, y, z, out) { const s = this.scale * this.dist / (this.dist - z); out[0] = this.w / 2 + x * s; out[1] = this.h / 2 - y * s; }
  toPlane(px, py) { return { x: (px - this.w / 2) / this.scale, y: -(py - this.h / 2) / this.scale }; }
  render() {
    const { ctx, sim, dpr, palette: P } = this; if (!sim) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.w, this.h);
    const pos = sim.pos; const p = [0, 0], q = [0, 0];
    const pass = (A, B, width, style, halo) => {
      ctx.beginPath(); ctx.lineWidth = width; ctx.strokeStyle = style;
      for (let s = 0; s < A.length; s++) {
        const a = A[s] * 3, b = B[s] * 3;
        if (halo) { this.project(pos[a] + pos[a + 2] * 0.42, pos[a + 1] - pos[a + 2] * 0.5, 0, p); this.project(pos[b] + pos[b + 2] * 0.42, pos[b + 1] - pos[b + 2] * 0.5, 0, q); p[0] += 0.9; p[1] += 0.9; q[0] += 0.9; q[1] += 0.9; }
        else { this.project(pos[a], pos[a + 1], pos[a + 2], p); this.project(pos[b], pos[b + 1], pos[b + 2], q); }
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    };
    ctx.lineCap = 'round';
    pass(sim.ma, sim.mb, this.cordPx + 1.7, 'rgba(18,23,30,0.45)', true);
    pass(sim.ba, sim.bb, 4.8, 'rgba(18,23,30,0.45)', true);
    // hooks: short shank and a square anchor
    ctx.beginPath(); ctx.lineWidth = 2.2; ctx.strokeStyle = P.steel; ctx.fillStyle = P.steel;
    const len = sim.hookLen || sim.spacing * 1.2;
    for (let i = 0; i < sim.hooks.length; i++) {
      const k = sim.hooks[i] * 3, nx = sim.hookNormal[i * 2], ny = sim.hookNormal[i * 2 + 1]; const x = pos[k], y = pos[k + 1];
      this.project(x, y, 0, p); this.project(x + nx * len, y + ny * len, 0, q); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      ctx.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5);
    }
    ctx.stroke();
    pass(sim.ma, sim.mb, this.cordPx, 'rgba(238,234,227,0.8)', false);
    pass(sim.ba, sim.bb, 3.4, P.signal, false);
  }
  dispose() {}
}
