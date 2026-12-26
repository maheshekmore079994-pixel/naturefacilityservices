// Three.js renderer for the hero net: cords drawn as screen-space quads with a vertex shader
// (constant pixel width on any DPR), a dark halo pass offset by 1 px and by depth, hooks and a border rope ribbon.
import * as THREE from 'three';

const VERT = /* glsl */`
attribute vec3 endB; attribute float side; attribute float along;
uniform vec2 uRes; uniform float uWidth; uniform float uShadow; uniform vec2 uShadowDir; uniform vec2 uOffsetPx;
varying float vZ; varying float vSide;
void main(){
  vec3 pa = position, pb = endB;
  if (uShadow > 0.5) { pa = vec3(pa.xy + pa.z * uShadowDir, 0.0); pb = vec3(pb.xy + pb.z * uShadowDir, 0.0); }
  vec4 ca = projectionMatrix * modelViewMatrix * vec4(pa, 1.0);
  vec4 cb = projectionMatrix * modelViewMatrix * vec4(pb, 1.0);
  vec2 sa = ca.xy / ca.w * uRes * 0.5, sb = cb.xy / cb.w * uRes * 0.5;
  vec2 d = sb - sa; float L = length(d); d = L > 0.0001 ? d / L : vec2(1.0, 0.0);
  vec2 nrm = vec2(-d.y, d.x);
  vec4 c = mix(ca, cb, along);
  c.xy += (nrm * side * uWidth * 0.5 + uOffsetPx) / (uRes * 0.5) * c.w;
  gl_Position = c; vZ = mix(pa.z, pb.z, along); vSide = side;
}`;
const FRAG = /* glsl */`
uniform vec3 uColor; uniform vec3 uLight; uniform float uOpacity; uniform float uShade; uniform float uShadow;
varying float vZ; varying float vSide;
void main(){
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
  vec3 col = mix(uColor, uLight, clamp(vZ * uShade, 0.0, 1.0));
  if (uShadow > 0.5) { col = uColor; }
  gl_FragColor = vec4(col, uOpacity * edge);
}`;

function makeMaterial(res, { color, light, width, opacity, shade = 0, shadow = 0, shadowDir = [0.42, -0.5], offsetPx = [0, 0] }) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uRes: { value: res }, uWidth: { value: width }, uShadow: { value: shadow }, uShadowDir: { value: new THREE.Vector2(...shadowDir) },
      uOffsetPx: { value: new THREE.Vector2(...offsetPx) },
      uColor: { value: new THREE.Color(color) }, uLight: { value: new THREE.Color(light || color) }, uOpacity: { value: opacity }, uShade: { value: shade },
    },
  });
}

// geometry for `count` segments: 4 verts each, position = A, endB = B
function makeSegGeometry(count) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 12), endB = new Float32Array(count * 12);
  const side = new Float32Array(count * 4), along = new Float32Array(count * 4);
  const idx = new Uint32Array(count * 6);
  for (let s = 0; s < count; s++) {
    const v = s * 4;
    side[v] = -1; side[v + 1] = 1; side[v + 2] = -1; side[v + 3] = 1;
    along[v] = 0; along[v + 1] = 0; along[v + 2] = 1; along[v + 3] = 1;
    idx.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], s * 6);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('endB', new THREE.BufferAttribute(endB, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('side', new THREE.BufferAttribute(side, 1));
  g.setAttribute('along', new THREE.BufferAttribute(along, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
  return g;
}

function fillSegments(geom, pos, A, B) {
  const p = geom.attributes.position.array, e = geom.attributes.endB.array;
  for (let s = 0, m = A.length; s < m; s++) {
    const a = A[s] * 3, b = B[s] * 3, o = s * 12;
    for (let v = 0; v < 4; v++) {
      p[o + v * 3] = pos[a]; p[o + v * 3 + 1] = pos[a + 1]; p[o + v * 3 + 2] = pos[a + 2];
      e[o + v * 3] = pos[b]; e[o + v * 3 + 1] = pos[b + 1]; e[o + v * 3 + 2] = pos[b + 2];
    }
  }
  geom.attributes.position.needsUpdate = true; geom.attributes.endB.needsUpdate = true;
}

export class NetGL {
  constructor(canvas, palette) {
    this.canvas = canvas; this.palette = palette;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0x000000, 0);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    this.dist = 3.2;
    this.camera.position.set(0, 0, this.dist); this.camera.lookAt(0, 0, 0);
    this.res = new THREE.Vector2(1, 1);
    this.group = new THREE.Group(); this.scene.add(this.group);
    this.sim = null; this.meshes = [];
  }

  viewSize(w, h) {
    const vh = 2 * this.dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return { w: vh * (w / h), h: vh };
  }

  resize(w, h) {
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.res.set(w * this.dpr, h * this.dpr);
  }

  setSim(sim, cordPx) {
    this.sim = sim;
    this.group.clear();
    for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose(); }
    const P = this.palette; const dpr = this.dpr;
    const meshGeom = makeSegGeometry(sim.ma.length), borderGeom = makeSegGeometry(sim.ba.length);
    const hookGeom = makeSegGeometry(sim.hooks.length), anchorGeom = makeSegGeometry(sim.hooks.length);
    this.meshGeom = meshGeom; this.borderGeom = borderGeom;
    const mk = (geom, opts, order) => { const m = new THREE.Mesh(geom, makeMaterial(this.res, opts)); m.frustumCulled = false; m.renderOrder = order; this.group.add(m); return m; };
    const halo = [0.9 * dpr, -0.9 * dpr];
    this.meshes = [
      mk(meshGeom, { color: P.ink, width: (cordPx + 1.7) * dpr, opacity: 0.45, shadow: 1, offsetPx: halo }, 1),
      mk(borderGeom, { color: P.ink, width: 4.8 * dpr, opacity: 0.45, shadow: 1, offsetPx: halo }, 1),
      mk(hookGeom, { color: P.steel, width: 2.2 * dpr, opacity: 0.95 }, 2),
      mk(anchorGeom, { color: P.steel, width: 5 * dpr, opacity: 1 }, 2),
      mk(meshGeom, { color: P.bone, light: '#FFFFFF', width: cordPx * dpr, opacity: 0.78, shade: 1.6 }, 3),
      mk(borderGeom, { color: P.signal, light: P.signalLight, width: 3.4 * dpr, opacity: 1, shade: 1.5 }, 4),
    ];
    // hooks are static: short shank from the pinned point outward, and a square anchor at the wall end
    const n = sim.hooks.length; const hp = new Float32Array(n * 6), ap = new Float32Array(n * 6); const A = [], B = [];
    const len = sim.hookLen || sim.spacing * 1.2, dot = sim.hookDot || sim.spacing * 0.05;
    for (let i = 0; i < n; i++) {
      const k = sim.hooks[i] * 3, nx = sim.hookNormal[i * 2], ny = sim.hookNormal[i * 2 + 1];
      const x = sim.pos[k], y = sim.pos[k + 1];
      hp.set([x, y, 0, x + nx * len, y + ny * len, 0], i * 6);
      ap.set([x + nx * (len - dot), y + ny * (len - dot), 0, x + nx * (len + dot), y + ny * (len + dot), 0], i * 6);
      A.push(i * 2); B.push(i * 2 + 1);
    }
    fillSegments(hookGeom, hp, A, B); fillSegments(anchorGeom, ap, A, B);
  }

  render() {
    const sim = this.sim; if (!sim) return;
    fillSegments(this.meshGeom, sim.pos, sim.ma, sim.mb);
    fillSegments(this.borderGeom, sim.pos, sim.ba, sim.bb);
    this.renderer.render(this.scene, this.camera);
  }

  toPlane(px, py) {
    const v = new THREE.Vector3((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1, 0.5).unproject(this.camera);
    const c = this.camera.position; const d = v.sub(c); const t = -c.z / d.z;
    return { x: c.x + d.x * t, y: c.y + d.y * t };
  }

  dispose() { this.renderer.dispose(); }
}
