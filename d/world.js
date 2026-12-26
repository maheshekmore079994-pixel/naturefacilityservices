// Concept D world: one procedural Mumbai building living through one night.
// Exposes createWorld(canvas, options) -> { update, project, reveal, focus, explode, photos, anchors, floorAnchors }.
import * as THREE from 'three';

export const FLOORS = 9, FH = 3.2, W = 14, D = 10;
const PAL = {
  dusk: ['#1a3f4d', '#4a6672', '#d08140'],
  night: ['#03090c', '#0a1b22', '#2e302f'],
  dawn: ['#4d7f95', '#b6c6c9', '#eccfa8'],
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = (h) => new THREE.Color(h);
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10);

function windowMaterial(seed, color) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0 });
  const u = { uNight: { value: 0 }, uTime: { value: 0 }, uLift: { value: 0 }, uSeed: { value: seed }, uGlow: { value: 1 }, uSky: { value: new THREE.Color() } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vNo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.0)).xyz; vNo=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWp; varying vec3 vNo; uniform float uNight,uTime,uLift,uSeed,uGlow; uniform vec3 uSky;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 winE=vec3(0.0);
{ vec3 n=normalize(vNo); float az=abs(n.z), ax=abs(n.x);
  if(max(az,ax)>0.6){
    float front=step(ax,az);
    float u=mix(vWp.z,vWp.x,front);
    float face=front*2.0+step(0.0,mix(n.x,n.z,front));
    float yy=(vWp.y-uLift)/${FH.toFixed(2)};
    float row=floor(yy), ly=fract(yy);
    float cu=u*0.5; float c=floor(cu), lx=fract(cu);
    vec2 id=vec2(c+face*53.0,row+uSeed);
    float h=hsh(id), h2=hsh(id+7.3), h3=hsh(id+2.9);
    float wide=step(0.7,h3);
    float x0=mix(0.3,0.2,wide), x1=mix(0.7,0.8,wide);
    float valid=step(0.12,hsh(id+5.1));
    float m=step(x0,lx)*step(lx,x1)*step(0.32,ly)*step(ly,0.8)*valid;
    float mf=step(x0-0.035,lx)*step(lx,x1+0.035)*step(0.29,ly)*step(ly,0.83)*valid*(1.0-m);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.36,0.37,0.35),mf);
    float onAt=0.08+1.1*h;
    float lit=smoothstep(onAt-0.03,onAt+0.03,uNight);
    float fl=1.0-0.07*step(0.985,sin(uTime*(1.3+h2*2.0)+h*60.0));
    vec3 warm=mix(vec3(1.0,0.52,0.16),vec3(0.8,0.88,0.95),step(0.86,h2))*mix(0.4,1.05,h3);
    vec3 glass=mix(vec3(0.02,0.03,0.035),uSky*0.3,0.5)*mix(0.35,1.0,smoothstep(0.8,0.6,ly));
    diffuseColor.rgb=mix(diffuseColor.rgb,glass,m);
    winE=warm*lit*fl*m*uGlow;
  } }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=winE;');
  };
  return m;
}

const SKY_V = `uniform mat4 uInvProj; uniform mat4 uCamWorld; varying vec3 vDir;
void main(){ vec4 p=uInvProj*vec4(position.xy,1.0,1.0); vDir=(uCamWorld*vec4(normalize(p.xyz/p.w),0.0)).xyz; gl_Position=vec4(position.xy,1.0,1.0); }`;
const SKY_F = `
uniform float uTod,uTime; uniform vec3 uSun,uMoon; uniform vec3 uDusk[3],uNight[3],uDawn[3]; varying vec3 vDir;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec3 d=normalize(vDir); float y=d.y;
  float a=smoothstep(0.0,1.0,uTod), b=smoothstep(0.0,1.0,uTod-1.0);
  vec3 z=mix(mix(uDusk[0],uNight[0],a),uDawn[0],b);
  vec3 m=mix(mix(uDusk[1],uNight[1],a),uDawn[1],b);
  vec3 h=mix(mix(uDusk[2],uNight[2],a),uDawn[2],b);
  vec3 c=mix(h,m,smoothstep(-0.02,0.22,y)); c=mix(c,z,smoothstep(0.18,0.75,y));
  c=mix(c,h*0.45,smoothstep(0.0,-0.12,y));
  float duskW=1.0-a, dawnW=b, nightW=a*(1.0-b);
  float s=max(dot(d,uSun),0.0);
  c+=vec3(1.0,0.55,0.25)*pow(s,18.0)*0.55*duskW + vec3(1.0,0.85,0.6)*pow(s,14.0)*0.6*dawnW;
  c+=vec3(1.0,0.7,0.4)*pow(s,3.0)*0.08*duskW*smoothstep(0.3,-0.05,y);
  float mo=dot(d,uMoon);
  c+=vec3(0.9,0.93,1.0)*(smoothstep(0.9992,0.9996,mo)*0.9+pow(max(mo,0.0),300.0)*0.12)*nightW;
  vec2 sp=vec2(atan(d.z,d.x)*40.0,asin(clamp(y,-1.0,1.0))*80.0);
  vec2 cell=floor(sp); float st=hsh(cell); vec2 f=fract(sp)-0.5;
  float star=step(0.993,st)*smoothstep(0.08,0.0,length(f))*(0.6+0.4*sin(uTime*2.0+st*50.0));
  c+=star*smoothstep(0.12,0.4,y)*nightW*0.9;
  c+=vec3(0.95,0.75,0.5)*0.05*nightW*smoothstep(0.25,0.0,abs(y-0.02));
  c+=(hsh(gl_FragCoord.xy+uTime)-0.5)*0.012;
  gl_FragColor=vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const NET_V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
const NET_F = `
uniform float uReveal,uGlow,uTime,uMode; uniform vec3 uColor; uniform vec2 uCells; varying vec2 vUv;
void main(){
  float sweep=(vUv.x+vUv.y)*0.5;
  float edge=1.0-smoothstep(uReveal-0.08,uReveal,sweep);
  float a;
  if(uMode<0.5){
    vec2 c=vUv*uCells; vec2 g=abs(fract(c-0.5)-0.5)/fwidth(c);
    float line=1.0-min(min(g.x,g.y),1.0);
    vec2 b=min(vUv,1.0-vUv); float bd=min(b.x,b.y)/max(min(fwidth(vUv.x),fwidth(vUv.y)),1e-5);
    float border=1.0-smoothstep(1.2,2.6,bd);
    a=max(line*0.75,border);
  } else {
    vec2 d=abs(vUv-0.5); float r=max(d.x,d.y);
    float band=smoothstep(0.405,0.41,r)*(1.0-smoothstep(0.43,0.435,r));
    float dash=step(0.45,fract((vUv.x+vUv.y)*30.0-uTime*0.12));
    a=band*mix(0.3,1.0,dash);
  }
  a*=edge; if(a<0.01) discard;
  gl_FragColor=vec4(uColor*(0.55+uGlow),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const PH_V = NET_V;
const PH_F = `
uniform sampler2D tA,tB; uniform float uProg,uTime,uBox,uAsA,uAsB,uHas; varying vec2 vUv;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*0.5+vn(p*2.1+3.7)*0.3+vn(p*4.3+1.3)*0.2;}
vec2 cover(vec2 uv,float ia,float ba){vec2 s=vec2(1.0); if(ia>ba) s.x=ba/ia; else s.y=ia/ba; return (uv-0.5)*s+0.5;}
void main(){
  if(uHas<0.5){ gl_FragColor=vec4(0.05,0.11,0.13,1.0); return; }
  float n=fbm(vUv*3.0+vec2(0.0,uTime*0.02))*0.8+(1.0-vUv.y)*0.2;
  float p=uProg*1.3-0.15;
  float m=smoothstep(p+0.1,p-0.1,n);
  float swing=1.0-abs(2.0*clamp(uProg,0.0,1.0)-1.0);
  vec2 dsp=vec2(n-0.5,(n-0.5)*0.6)*0.035*swing;
  vec3 a=texture2D(tA,cover(vUv+dsp*(1.0-m),uAsA,uBox)).rgb;
  vec2 ub=(vUv-0.5)*0.96+0.5;
  vec3 b=texture2D(tB,cover(ub-dsp*m,uAsB,uBox)).rgb;
  float lb=dot(b,vec3(0.299,0.587,0.114));
  vec3 duo=mix(vec3(0.012,0.05,0.07),vec3(0.62,0.23,0.06),smoothstep(0.03,0.75,lb));
  duo+=vec3(0.95,0.78,0.5)*smoothstep(0.55,1.0,lb)*0.35;
  b=mix(b,duo,0.85);
  vec3 c=mix(a,b,m);
  float ring=1.0-smoothstep(0.0,0.04,abs(n-p));
  c+=ring*vec3(0.95,0.7,0.33)*0.45*swing;
  c=mix(c,c*vec3(0.88,0.96,1.0),0.3)*0.92;
  gl_FragColor=vec4(c,1.0);
  #include <colorspace_fragment>
}`;

function birdGeometry() {
  const v = [];
  const t = (a, b, c) => v.push(...a, ...b, ...c);
  const N = [0, 0, .3], T = [0, .03, -.34], L = [-.09, 0, 0], R = [.09, 0, 0], U = [0, .1, .02], B = [0, -.07, .02];
  t(N, L, U); t(N, U, R); t(N, R, B); t(N, B, L); t(T, U, L); t(T, R, U); t(T, B, R); t(T, L, B);
  t([-.06, .04, .08], [-.52, .07, -.2], [-.06, .04, -.12]); t([.06, .04, .08], [.06, .04, -.12], [.52, .07, -.2]);
  t([0, .1, .18], [-.05, .15, .3], [.05, .15, .3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export function createWorld(canvas, o) {
  const reduced = !!o.reduced;
  // Software renderers (SwiftShader, llvmpipe) get no MSAA and a lower internal resolution
  let soft = false;
  try {
    const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl');
    const e = g && g.getExtension('WEBGL_debug_renderer_info');
    soft = /swiftshader|llvmpipe|software/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '');
    g && g.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* probe only */ }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft, powerPreference: 'high-performance' });
  renderer.setPixelRatio(soft ? .7 : Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 50, 170);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);

  // Palette as linear colours for the sky shader, fog and lights
  const P = { dusk: PAL.dusk.map(col), night: PAL.night.map(col), dawn: PAL.dawn.map(col) };
  const skyU = {
    uTod: { value: 0 }, uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(-0.8, 0.08, 0.55).normalize() },
    uMoon: { value: new THREE.Vector3(0.45, 0.62, -0.5).normalize() },
    uDusk: { value: P.dusk }, uNight: { value: P.night }, uDawn: { value: P.dawn },
    uInvProj: { value: camera.projectionMatrixInverse }, uCamWorld: { value: camera.matrixWorld },
  };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_V, fragmentShader: SKY_F, depthTest: false, depthWrite: false }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // Lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1d1c, 1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2); scene.add(key); scene.add(key.target);
  const spill = new THREE.AmbientLight(0xf2b458, 0); scene.add(spill);

  // Materials
  const M = {
    slab: new THREE.MeshStandardMaterial({ color: 0x8e9391, roughness: .92 }),
    base: new THREE.MeshStandardMaterial({ color: 0x4a5255, roughness: .95 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x070d10, roughness: .6 }),
    shaft: new THREE.MeshStandardMaterial({ color: 0x5b6569, roughness: .95 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x182229, roughness: .15, metalness: .4, transparent: true, opacity: .4 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x6e5244, roughness: .5, metalness: .4 }),
    tank: new THREE.MeshStandardMaterial({ color: 0x9aa3a3, roughness: .7 }),
    ground: new THREE.MeshStandardMaterial({ color: 0x0f171a, roughness: .42, metalness: .2 }),
    spike: new THREE.MeshStandardMaterial({ color: 0xc9ccc8, roughness: .3, metalness: .8 }),
    shadow: new THREE.MeshStandardMaterial({ color: 0x262c2f, roughness: 1 }),
    recess: new THREE.MeshStandardMaterial({ color: 0x151b1e, roughness: .9 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xaab0ae, roughness: .35, metalness: .6 }),
    kitchen: new THREE.MeshStandardMaterial({ color: 0x0a1215, emissive: 0xffa040, emissiveIntensity: 0, roughness: .3 }),
  };
  const winMats = [];
  const wallMat = (seed, c) => { const m = windowMaterial(seed, c); winMats.push(m); return m; };

  const box = (p, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(UNIT, mat); m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m; };
  const cyl = (p, r, h, mat, x, y, z) => { const m = new THREE.Mesh(CYL, mat); m.scale.set(r, h, r); m.position.set(x, y, z); p.add(m); return m; };

  // Ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M.ground);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  // Main building, floor by floor
  const building = new THREE.Group(); scene.add(building);
  const floors = [], floorMats = [], anchors = {}, floorAnchors = [];
  const BH = FH - 0.25;
  for (let i = 0; i < FLOORS; i++) {
    const g = new THREE.Group(); g.position.y = i * FH; g.userData.base = i * FH; building.add(g); floors.push(g);
    const wm = wallMat(i * 11, 0x8e948f); floorMats.push(wm);
    box(g, W, BH, D, wm, 0, BH / 2, 0);
    box(g, W + .5, .25, D + .5, M.slab, 0, FH - .125, 0);
    box(g, W + .5, .14, D + .5, M.shadow, 0, FH - .32, 0);
    // duct shaft on the front right
    box(g, 2.2, BH, 1.1, M.shaft, 4.6, BH / 2, D / 2 + .5);
    box(g, 1.5, 1.9, .06, M.dark, 4.6, 1.55, D / 2 + 1.07);
    cyl(g, .07, FH, M.pipe, 3.72, FH / 2, D / 2 + 1.12);
    cyl(g, .07, FH, M.pipe, 5.48, FH / 2, D / 2 + 1.12);
    if (i >= 1 && i <= 7 && i !== 4) {
      box(g, 4.4, BH - .3, .05, M.recess, -3.6, .22 + (BH - .3) / 2, D / 2 + .03);
      box(g, 4.4, .22, 1.9, M.slab, -3.6, .11, D / 2 + .95);
      box(g, 4.4, .12, 1.9, M.shadow, -3.6, -.06, D / 2 + .95);
      box(g, 4.4, 1.05, .04, M.rail, -3.6, .75, D / 2 + 1.88);
      box(g, .04, 1.05, 1.9, M.rail, -5.78, .75, D / 2 + .95);
      box(g, .04, 1.05, 1.9, M.rail, -1.42, .75, D / 2 + .95);
      box(g, 4.44, .05, .05, M.metal, -3.6, 1.29, D / 2 + 1.88);
      for (let k = 0; k < 4; k++) box(g, .04, 1.06, .04, M.metal, -5.78 + k * 1.4533, .75, D / 2 + 1.88);
    }
    if (i === 4) {
      box(g, 7.4, BH - .1, .06, M.dark, -2.2, BH / 2, D / 2 + .03);
      box(g, 7.8, .2, 1.1, M.slab, -2.2, .1, D / 2 + .55);
      for (const x of [-5.6, -3.3, -1.1, 1.2]) box(g, .22, BH, .22, M.slab, x, BH / 2, D / 2 + .95);
    }
    if (i === 0) {
      box(g, W + .8, .5, D + .8, M.base, 0, .25, 0);
      box(g, 2.4, 2.6, .06, M.dark, .6, 1.5, D / 2 + .03);
      box(g, 3.6, .15, 1.8, M.slab, .6, 2.85, D / 2 + .9);
    }
    if (i === 3) box(g, .95, 1.6, .05, M.kitchen, 1.0, 1.79, D / 2 + .03);
    if (i === FLOORS - 1) {
      const py = FH + .5;
      box(g, W + .5, 1, .2, M.slab, 0, py, D / 2 + .15);
      box(g, W + .5, 1, .2, M.slab, 0, py, -D / 2 - .15);
      box(g, .2, 1, D + .5, M.slab, W / 2 + .15, py, 0);
      box(g, .2, 1, D + .5, M.slab, -W / 2 - .15, py, 0);
      for (const [x, z] of [[-4, -1], [-2, -1], [-4, -3], [-2, -3]]) box(g, .15, 1.5, .15, M.pipe, x, FH + .25 + .75, z);
      cyl(g, 1.3, 1.8, M.tank, -3, FH + .25 + 1.5 + .9, -2);
      box(g, 3, 2.4, 3, M.slab, 4, FH + .25 + 1.2, -2.5);
    }
  }
  const anchor = (id, fi, x, y, z) => { const a = new THREE.Object3D(); a.position.set(x, y, z); floors[fi].add(a); anchors[id] = a; };
  anchor('balcony', 5, -3.6, 1.1, D / 2 + 1.0);
  anchor('duct', 6, 4.6, 1.55, D / 2 + 1.1);
  anchor('kitchen', 3, 1.0, 1.79, D / 2 + .1);
  anchor('corridor', 4, -2.2, 1.5, D / 2 + .95);
  anchor('terrace', 8, 0, FH + 1.0, D / 2 + .15);
  anchor('plinth', 0, W / 2 + .6, .5, D / 2 + .6);
  for (let i = 0; i < FLOORS; i++) { const a = new THREE.Object3D(); a.position.set(W / 2 + .8, FH * .5, D / 2 + .3); floors[i].add(a); floorAnchors.push(a); }

  // Neighbours for depth
  const nb = (x, z, w, h, d, seed, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const m = wallMat(seed, c); m.userData.u.uGlow.value = .45; box(g, w, h, d, m, 0, h / 2, 0); box(g, w + .4, .3, d + .4, M.slab, 0, h + .1, 0); };
  nb(-25, -17, 12, 7 * FH, 12, 40, 0x6c7579);
  nb(23, -21, 9, 12 * FH, 9, 80, 0x66706f);
  nb(-5, -48, 20, 15 * FH, 12, 120, 0x5a6366);
  nb(46, -16, 10, 5 * FH, 10, 160, 0x6c7579);
  nb(-48, -14, 11, 9 * FH, 11, 200, 0x5f686b);

  // Treatments: nets, spikes and the pest perimeter
  const netMat = (cells, mode = 0) => new THREE.ShaderMaterial({ uniforms: { uReveal: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uMode: { value: mode }, uColor: { value: new THREE.Color(0.7, 0.68, 0.62) }, uCells: { value: new THREE.Vector2(...cells) } }, vertexShader: NET_V, fragmentShader: NET_F, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const treat = {}, netMats = [];
  const net = (id, fi, w, h, cells, x, y, z, mode = 0, rotX = 0) => {
    const m = netMat(cells, mode); netMats.push(m);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.x = rotX; floors[fi].add(mesh);
    treat[id] = { mesh, mat: m, reveal: 0 };
  };
  net('balcony', 5, 4.4, BH - .3, [20, 13], -3.6, .22 + (BH - .3) / 2, D / 2 + 1.9);
  net('duct', 6, 1.9, 2.5, [9, 12], 4.6, 1.55, D / 2 + 1.12);
  net('kitchen', 3, .97, 1.62, [26, 44], 1.0, 1.79, D / 2 + .08);
  net('corridor', 4, 7.4, BH - .2, [34, 14], -2.2, BH / 2, D / 2 + 1.0);
  net('plinth', 0, W + 6, D + 6, [1, 1], 0, .05, 0, 1, -Math.PI / 2);
  {
    const n = 38, im = new THREE.InstancedMesh(new THREE.ConeGeometry(.025, .38, 5), M.spike, n);
    const d = new THREE.Object3D();
    for (let k = 0; k < n; k++) { d.position.set(-6.7 + k * (13.4 / (n - 1)), .19, 0); d.rotation.z = (k % 3 - 1) * .35; d.updateMatrix(); im.setMatrixAt(k, d.matrix); }
    im.position.set(0, FH + 1.0, D / 2 + .15); im.scale.y = 0.001; floors[8].add(im);
    treat.terrace = { mesh: im, mat: null, reveal: 0 };
  }

  // Pigeons
  const BIRDS = reduced ? 0 : 36;
  let birds = null, birdData = [];
  const roosts = [];
  for (let i = 1; i <= 7; i++) if (i !== 4) for (let k = 0; k < 4; k++) roosts.push([-5.4 + k * 1.2, i * FH + 1.3, D / 2 + 1.9]);
  for (let k = 0; k < 9; k++) roosts.push([-6 + k * 1.5, FLOORS * FH + 1.02, D / 2 + .15]);
  roosts.push([4.6, FLOORS * FH + .4, D / 2 + .6], [3.7, FLOORS * FH + .4, D / 2 + .9]);
  if (BIRDS) {
    const bm = new THREE.MeshStandardMaterial({ color: 0x2c3237, roughness: .9, side: THREE.DoubleSide });
    const bu = { uTime: { value: 0 } };
    bm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, bu);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aPhase; attribute float aFlap; uniform float uTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=step(0.12,abs(position.x))*sin(uTime*15.0+aPhase)*abs(position.x)*0.9*aFlap;');
    };
    bm.userData.u = bu;
    const g = birdGeometry();
    const phase = new Float32Array(BIRDS), flap = new Float32Array(BIRDS);
    for (let i = 0; i < BIRDS; i++) { phase[i] = Math.random() * 6.28; flap[i] = 1; }
    g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    g.setAttribute('aFlap', new THREE.InstancedBufferAttribute(flap, 1));
    birds = new THREE.InstancedMesh(g, bm, BIRDS); birds.frustumCulled = false; scene.add(birds);
    const rs = roosts.slice().sort(() => Math.random() - .5);
    for (let i = 0; i < BIRDS; i++) birdData.push({
      r: 10 + Math.random() * 9, sp: .22 + Math.random() * .2, ph: Math.random() * 6.28, h: 24 + Math.random() * 9,
      delay: Math.random() * .7, d2: Math.random() * .6, roost: rs[i % rs.length], yaw: Math.random() * .8 - .4,
      away: new THREE.Vector3(Math.random() - .3, .4 + Math.random() * .3, .5 + Math.random()).normalize(),
    });
  }

  // Photo overlay (dissolve shader) drawn in the same canvas, aligned to DOM rectangles
  const oScene = new THREE.Scene();
  const oCam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
  const photos = [];
  const loader = new THREE.TextureLoader();
  const tex = (url, cb) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; cb(t); });
  const photoApi = {
    add(a, b) {
      const u = { tA: { value: null }, tB: { value: null }, uProg: { value: 0 }, uTime: { value: 0 }, uBox: { value: .8 }, uAsA: { value: 1.5 }, uAsB: { value: .8 }, uHas: { value: 0 } };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: PH_V, fragmentShader: PH_F, toneMapped: false }));
      mesh.visible = false; oScene.add(mesh);
      const p = { mesh, u, a, b, loaded: false };
      photos.push(p); return p;
    },
    load(p) {
      if (p.loaded) return; p.loaded = true; let n = 0;
      const done = () => { if (++n === 2) { p.u.uHas.value = 1; o.onPhoto && o.onPhoto(); } };
      tex(p.a, (t) => { p.u.tA.value = t; p.u.uAsA.value = t.image.width / t.image.height; done(); });
      tex(p.b, (t) => { p.u.tB.value = t; p.u.uAsB.value = t.image.width / t.image.height; done(); });
    },
    place(p, r, prog) {
      const on = r.bottom > 0 && r.top < size.h && r.width > 0;
      p.mesh.visible = on; if (!on) return;
      p.mesh.position.set(r.left + r.width / 2, -(r.top + r.height / 2), 0);
      p.mesh.scale.set(r.width, r.height, 1);
      p.u.uBox.value = r.width / r.height; p.u.uProg.value = prog;
    },
  };

  // Camera rig
  const size = { w: 1, h: 1 };
  const basePos = new THREE.Vector3(16, 10, 40), baseLook = new THREE.Vector3(3, 12, 0);
  const curPos = basePos.clone(), curLook = baseLook.clone();
  const focus = { w: 0, obj: null, off: new THREE.Vector3() };
  const explode = { w: 0, on: false };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3();
  const dummy = new THREE.Object3D();

  function resize() {
    size.w = canvas.clientWidth || innerWidth; size.h = canvas.clientHeight || innerHeight;
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h; camera.fov = camera.aspect < 0.8 ? 58 : camera.aspect < 1.2 ? 44 : 34;
    camera.updateProjectionMatrix();
    oCam.right = size.w; oCam.bottom = -size.h; oCam.updateProjectionMatrix();
  }
  resize();

  const lerpC = (out, a, b, t) => out.copy(a).lerp(b, t);
  const cA = new THREE.Color(), cB = new THREE.Color(), cC = new THREE.Color(), cT = new THREE.Color();

  function update(s) {
    const tod = s.tod, t = s.t;
    const a = sm(0, 1, tod), b = sm(0, 1, tod - 1);
    const nightW = a * (1 - b), duskW = 1 - a, dawnW = b;
    // lights follow the sky
    skyU.uTod.value = tod; skyU.uTime.value = t;
    lerpC(cA, P.dusk[1], P.night[1], a); lerpC(cA, cA, P.dawn[1], b);
    lerpC(cB, P.dusk[2], P.night[2], a); lerpC(cB, cB, P.dawn[2], b);
    hemi.color.copy(cA).multiplyScalar(1.2); hemi.groundColor.setRGB(.06, .07, .07);
    hemi.intensity = 1.25 * duskW + .32 * nightW + 1.15 * dawnW;
    scene.fog.color.copy(cB).multiplyScalar(.9);
    scene.fog.near = 55 + 20 * nightW; scene.fog.far = 150 - 30 * nightW;
    cC.setRGB(.86, .66, .5).multiplyScalar(duskW);
    cT.setRGB(.5, .62, .78).multiplyScalar(nightW); cC.add(cT);
    cT.setRGB(1, .82, .64).multiplyScalar(dawnW); cC.add(cT);
    key.color.copy(cC);
    key.intensity = 1.9 * duskW + .5 * nightW + 2.3 * dawnW;
    const px = s.pointer.x, py = s.pointer.y;
    key.position.set((-40 + 80 * dawnW) + px * 14 + 6 * nightW, 16 + 30 * nightW + py * -8, 30 + 10 * nightW);
    key.target.position.set(0, 14, 0);
    spill.intensity = nightW * .22;
    const winNight = sm(.12, 1, tod) * (1 - sm(1.25, 1.85, tod));
    for (const m of winMats) { const u = m.userData.u; u.uNight.value = winNight; u.uTime.value = t; u.uSky.value.copy(cA); }
    for (let i = 0; i < FLOORS; i++) floorMats[i].userData.u.uLift.value = floors[i].position.y - floors[i].userData.base;
    M.kitchen.emissiveIntensity = sm(.2, .6, tod) * (1 - sm(1.3, 1.6, tod)) * 1.6;
    // nets: warm at night, bright at dawn, auto-reveal at dawn
    const dawnReveal = sm(1.3, 1.8, tod) * 1.12;
    cC.setRGB(.62, .6, .55); cT.setRGB(1, .9, .72); cC.lerp(cT, dawnW);
    for (const id in treat) {
      const tr = treat[id], r = Math.max(tr.reveal, dawnReveal);
      if (tr.mat) { tr.mat.uniforms.uReveal.value = r; tr.mat.uniforms.uGlow.value = .25 + dawnW * 1.3; tr.mat.uniforms.uTime.value = t; tr.mat.uniforms.uColor.value.copy(cC); }
      else tr.mesh.scale.y = Math.max(.001, Math.min(1, r));
    }
    // birds
    if (birds) {
      const settle = s.settle, gone = s.gone, hide = explode.w;
      const flapA = birds.geometry.getAttribute('aFlap');
      for (let i = 0; i < BIRDS; i++) {
        const bd = birdData[i];
        const e = sm(0, 1, clamp((settle * 1.4 - bd.delay) / .4, 0, 1));
        const g = sm(0, 1, clamp((gone * 1.3 - bd.d2) / .45, 0, 1));
        const ang = t * bd.sp + bd.ph;
        const fx = Math.cos(ang) * bd.r, fz = 4 + Math.sin(ang) * bd.r * .7, fy = bd.h + Math.sin(t * .6 + bd.ph) * 2.5;
        const rp = bd.roost;
        tmp.set(fx, fy, fz).lerp(tmp2.set(rp[0], rp[1], rp[2]), e);
        tmp.y += Math.sin(e * Math.PI) * 3;
        tmp.addScaledVector(bd.away, g * 45);
        const flying = Math.max(1 - e, g);
        flapA.setX(i, flying);
        dummy.position.copy(tmp);
        const yaw = flying > .5 ? Math.atan2(-Math.sin(ang) * bd.r, Math.cos(ang) * bd.r * .7) + Math.PI / 2 : bd.yaw;
        dummy.rotation.set(flying * -.15, yaw, 0);
        const sc = (1 - sm(.75, 1, g)) * (1 - hide) * .95;
        dummy.scale.setScalar(Math.max(sc, .0001));
        dummy.updateMatrix(); birds.setMatrixAt(i, dummy.matrix);
      }
      flapA.needsUpdate = true; birds.instanceMatrix.needsUpdate = true;
      birds.material.userData.u.uTime.value = t;
    }
    // camera: scroll base -> exploded view -> focus target, plus pointer dolly
    basePos.set(...s.pos); baseLook.set(...s.look);
    if (explode.w > 0) {
      tmp.set(s.mobile ? 22 : 30, s.mobile ? 40 : 34, s.mobile ? 112 : 108); tmp2.set(s.mobile ? 2 : 12, s.mobile ? 28 : 26, 0);
      basePos.lerp(tmp, explode.w); baseLook.lerp(tmp2, explode.w);
    }
    if (!reduced) { basePos.x += px * 1.4; basePos.y += py * -.8; }
    if (focus.w > 0 && focus.obj) {
      focus.obj.getWorldPosition(tmp3);
      tmp.copy(tmp3).add(focus.off); tmp2.copy(tmp3);
      basePos.lerp(tmp, focus.w); baseLook.lerp(tmp2, focus.w);
    }
    const k = reduced ? 1 : 1 - Math.pow(.0001, s.dt);
    curPos.lerp(basePos, k); curLook.lerp(baseLook, k);
    camera.position.copy(curPos); camera.lookAt(curLook);
    camera.updateMatrixWorld();
    renderer.autoClear = true;
    renderer.render(scene, camera);
    let anyPhoto = false;
    for (const p of photos) { p.u.uTime.value = t; if (p.mesh.visible) anyPhoto = true; }
    if (anyPhoto) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(oScene, oCam); }
  }

  function project(obj, out) {
    obj.getWorldPosition(tmp).project(camera);
    out.x = (tmp.x * .5 + .5) * size.w; out.y = (-tmp.y * .5 + .5) * size.h; out.behind = tmp.z > 1;
    return out;
  }

  return {
    camera, renderer, floors, anchors, floorAnchors, treat, focus, explode, photos: photoApi, resize, update, project, reduced,
    dbg: () => ({ hemi: [hemi.color.getHexString(), hemi.intensity], key: [key.color.getHexString(), key.intensity, key.position.toArray()], cam: camera.position.toArray(), fog: scene.fog.color.getHexString(), wall: floorMats[0].color.getHexString(), night: winMats[0].userData.u.uNight.value }),
    FOCUS_OFF: { balcony: [-2.5, 1, 12], duct: [1.8, .8, 11.5], kitchen: [.2, .4, 8], corridor: [-1, .8, 13], terrace: [0, 2.5, 16], plinth: [4, 2, 14] },
  };
}
