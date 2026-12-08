const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const WA = '5551995658230';
const isMobile = () => innerWidth < 900;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const D = s => (RM ? 0 : s);
let need = 3;
function invalidate(n = 2) { need = Math.max(need, n); }

const ldBar = $('#ldBar'), ldNum = $('#ldNum'), ldStep = $('#ldStep');
let prog = 0;
function progress(p, label) {
  prog = Math.max(prog, p);
  ldBar.style.transform = `scaleX(${prog / 100})`;
  ldNum.textContent = String(Math.round(prog)).padStart(2, '0');
  if (label) ldStep.textContent = label;
}
progress(3, 'Carregando o motor 3D');

const THREE = await import('three');
progress(30, 'Carregando os controles de câmera');
const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
progress(38, 'Carregando as animações');
const gsap = window.gsap || makeShim();
progress(42, 'Carregando as fontes');
await Promise.race([document.fonts.ready, sleep(2500)]).catch(() => {});
progress(48, 'Preparando a cena');
await nextFrame();

function makeShim() {
  const apply = (t, v) => {
    (Array.isArray(t) ? t : [t]).forEach(o => {
      if (!o) return;
      if (o instanceof Element) {
        if (v.clearProps) { o.style.transform = ''; o.style.opacity = ''; o.style.visibility = ''; return; }
        if ('autoAlpha' in v) { o.style.opacity = v.autoAlpha; o.style.visibility = v.autoAlpha ? 'visible' : 'hidden'; }
        if ('opacity' in v) o.style.opacity = v.opacity;
        const tr = [];
        if ('x' in v) tr.push(`translateX(${v.x}px)`);
        if ('y' in v) tr.push(`translateY(${v.y}px)`);
        if ('xPercent' in v) tr.push(`translateX(${v.xPercent}%)`);
        if ('yPercent' in v) tr.push(`translateY(${v.yPercent}%)`);
        if (tr.length) o.style.transform = tr.join(' ');
        if ('width' in v) o.style.width = v.width + 'px';
      } else for (const k in v) if (typeof v[k] === 'number' && k !== 'duration' && k !== 'delay') o[k] = v[k];
    });
    v.onUpdate && v.onUpdate(); v.onComplete && v.onComplete();
    return { kill() {} };
  };
  return { to: apply, set: apply, fromTo: (t, a, b) => apply(t, b), killTweensOf() {} };
}

/* ---------- dados do empreendimento ---------- */
const TYP = {
  loft: { short: 'Loft', name: 'Loft 1 suíte + home office', area: 56, s: 1, vagas: 1, where: 'Torre Poente · finais 01 e 02', desc: 'Estar integrado à cozinha, office fechado e varanda.' },
  d2: { short: '2 suítes', name: '2 suítes com varanda', area: 74, s: 2, vagas: 1, where: 'Torre Nascente · finais 01 e 02', desc: 'Duas suítes de frente e estar aberto para a varanda.' },
  d3: { short: '3 suítes', name: '3 suítes, varanda gourmet', area: 108, s: 3, vagas: 2, where: 'Duas torres · finais 03 e 04', desc: 'Varanda com churrasqueira e suíte master com closet.' },
  gar: { short: 'Garden', name: 'Garden 2 suítes', area: 92, s: 2, vagas: 2, where: 'Térreo · finais 01 e 02', extra: 'mais 58 m² de quintal', desc: 'Térreo com varanda coberta e quintal privativo de 58 m².' },
  c3: { short: 'Cobertura 3 suítes', name: 'Cobertura duplex 3 suítes', area: 168, s: 3, vagas: 3, where: '14º e 15º · finais 01 e 02', desc: 'Dois pavimentos, sala gourmet e terraço de 46 m².' },
  c4: { short: 'Cobertura 4 suítes', name: 'Cobertura duplex 4 suítes', area: 214, s: 4, vagas: 3, where: '14º e 15º · finais 03 e 04', desc: 'Dois pavimentos e terraço com piscina privativa.' },
};
const TYP_ORDER = ['loft', 'd2', 'd3', 'gar', 'c3', 'c4'];
const PHOTOS = {
  loft: ['Estar com varanda', 'Cozinha integrada', 'Suíte'],
  d2: ['Estar e jantar com varanda', 'Cozinha', 'Suíte'],
  d3: ['Estar e jantar', 'Varanda gourmet', 'Suíte master'],
  gar: ['Estar aberto para o jardim', 'Varanda coberta com cozinha', 'Suíte com saída para o jardim'],
  c3: ['Estar com pé-direito duplo', 'Terraço gourmet', 'Suíte do pavimento superior'],
  c4: ['Estar com pé-direito duplo', 'Terraço com piscina', 'Suíte master'],
};
const photoList = k => PHOTOS[k].map((cap, i) => ({ f: `${k}-${i + 1}`, cap }));
const FACE = {
  1: { face: 'Sul e leste', sol: 'Manhã', txt: 'De frente para o mar, com o Pão de Açúcar à esquerda e sol da manhã na varanda.', h: 8 },
  2: { face: 'Sul e oeste', sol: 'Tarde', txt: 'De frente para o mar, com o pôr do sol para os lados dos Dois Irmãos.', h: 16.5 },
  3: { face: 'Norte e oeste', sol: 'Tarde', txt: 'Vista para o Cristo Redentor; a face norte pega sol nas quatro estações.', h: 15 },
  4: { face: 'Norte e leste', sol: 'Manhã', txt: 'Sol da manhã o ano todo, sombra à tarde e vista para os morros da cidade.', h: 9 },
};
const STATUS = { d: 'Disponível', r: 'Reservada', v: 'Vendida' };
const STC = { d: '#9fcdf0', r: '#c6a6ee', v: '#5d6474' };
const TOWERS = [
  { id: 'P', name: 'Torre Poente', cx: -24, cz: -10 },
  { id: 'N', name: 'Torre Nascente', cx: 24, cz: -10 },
];
const SPOTS = [
  { img: 'lazer-piscina', t: 'Piscina com raia de 16 m', d: 'Deck de madeira, prainha e piscina infantil aquecida.', m: 'Deck de 420 m²', p: [0, 1.4, 23.5] },
  { img: 'lazer-salao', t: 'Salão de festas', d: 'Cozinha de apoio e portas que abrem por inteiro para o jardim.', m: '120 m² · até 80 pessoas', p: [-32, 4.6, 31] },
  { img: 'lazer-academia', t: 'Academia e spa', d: 'Musculação, sala de pilates, sauna seca e vestiários.', m: '140 m²', p: [32, 4.6, 31] },
  { img: 'lazer-playground', t: 'Playground', d: 'Piso emborrachado, brinquedos de madeira e sombra das árvores.', m: '70 m²', p: [-16, 2.6, 40] },
  { img: 'lazer-pet', t: 'Pet place', d: 'Área cercada com obstáculos, bebedouro e ducha.', m: '63 m²', p: [17, 1.4, 40] },
  { img: 'lazer-fogo', t: 'Praça do fogo', d: 'Lareira externa entre as torres, com bancos para as noites de brisa do mar.', m: 'Para 24 pessoas', p: [0, 1.6, -10] },
  { img: 'lazer-beach', t: 'Quadra de beach tennis', d: 'Areia tratada e iluminação para jogar à noite.', m: 'Medida oficial', p: [0, 1.6, -28] },
];

function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rnd(seed) { let t = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
let seedN = 7;
const rand = () => rnd(seedN++ * 7919);

const UNITS = [], UMAP = {};
function typOf(T, floor, f) {
  if (floor === 1) return 'gar';
  if (floor === 14) return f <= 2 ? 'c3' : 'c4';
  if (f >= 3) return 'd3';
  return T.id === 'N' ? 'd2' : 'loft';
}
function addUnit(T, floor, f) {
  const num = String(floor * 100 + f);
  const id = T.id + '-' + num;
  const r = rnd(hash(id));
  const bias = floor <= 5 ? 0.12 : floor >= 12 ? 0.06 : 0;
  const status = r < 0.25 + bias ? 'v' : r < 0.38 + bias ? 'r' : 'd';
  const u = { i: UNITS.length, id, num, floor, final: f, tower: T.id, towerName: T.name, typ: typOf(T, floor, f), status, inst: [], c: null };
  UNITS.push(u); UMAP[`${T.id}-${floor}-${f}`] = u;
  return u;
}

const state = {
  explode: 0, mode: 'maquete', hour: 9, typ: new Set(), onlyFree: false,
  hover: null, sel: null, favs: new Set(),
};
try { JSON.parse(localStorage.getItem('heliora:favs') || '[]').forEach(id => state.favs.add(id)); } catch (e) {}

/* ---------- three ---------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.75 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e6ecf1', 1400, 9500);
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 1, 14000);

const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float y = max(vP.y, 0.0); vec3 c = mix(bot, mid, smoothstep(0.0, 0.07, y)); c = mix(c, top, smoothstep(0.07, 0.42, y)); gl_FragColor = vec4(c, 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }',
}));
sky.renderOrder = -1;
scene.add(sky);

const hemi = new THREE.HemisphereLight('#dfe9f5', '#b8b1a5', 1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e6', 2.6);
sun.castShadow = true;
const SM = isMobile() ? 1536 : 2048;
sun.shadow.mapSize.set(SM, SM);
Object.assign(sun.shadow.camera, { left: -88, right: 88, top: 88, bottom: -88, near: 20, far: 420 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
sun.target.position.set(0, 0, 0);
scene.add(sun, sun.target);

const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.075, minDistance: 22, maxDistance: 320, maxPolarAngle: Math.PI * 0.468, minPolarAngle: 0.12, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.8, screenSpacePanning: false });
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.addEventListener('change', () => {
  const t = controls.target;
  t.x = Math.max(-75, Math.min(75, t.x)); t.y = Math.max(0, Math.min(70, t.y)); t.z = Math.max(-70, Math.min(120, t.z));
  if (camera.position.y < 3) camera.position.y = 3;
  invalidate();
});

/* ---------- registro instanciado ---------- */
const REG = {};
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
const disc = new THREE.CylinderGeometry(1, 1, 1, 32);
const ico = new THREE.IcosahedronGeometry(1, 0);
const cone = new THREE.ConeGeometry(1, 1, 7);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, metalness: 0, ...o });
function kind(key, geo, mat, { cast = true, recv = true } = {}) { REG[key] = { geo, mat, cast, recv, items: [] }; }
function put(key, x, y, z, sx, sy, sz, level = -1, color = null, ry = 0) {
  REG[key].items.push({ x, y, z, sx, sy, sz, level, color, ry });
  return REG[key].items.length - 1;
}
const unitMat = M('#ffffff', { roughness: 0.3, metalness: 0.12, emissive: '#ffb76a', emissiveIntensity: 0 });
const finMat = M('#b9774f', { roughness: 0.42, metalness: 0.4 });
kind('slab', box, M('#efede9', { roughness: 0.92 }));
kind('wall', box, M('#e5e2dc'));
kind('unit', box, unitMat);
kind('lobby', box, M('#2a3644', { roughness: 0.18, metalness: 0.4 }));
kind('mull', box, M('#2b303a', { roughness: 0.55 }), { recv: false });
kind('fin', box, finMat);
kind('bowl', cyl, finMat);
kind('rail', box, new THREE.MeshStandardMaterial({ color: '#c4dcea', transparent: true, opacity: 0.34, roughness: 0.1, depthWrite: false }), { cast: false, recv: false });
kind('water', box, M('#4fb4da', { roughness: 0.06, metalness: 0.1, emissive: '#0d4058', emissiveIntensity: 0.45 }), { cast: false });
kind('pave', box, M('#e3e0d9'), { cast: false });
kind('path', box, M('#f1eee8'), { cast: false });
kind('lawn', box, M('#a5b493', { roughness: 1 }), { cast: false });
kind('hedge', box, M('#71895f'));
kind('wood', box, M('#b58b6b'), { cast: false });
kind('asphalt', box, M('#4a4f57', { roughness: 0.96 }), { cast: false });
kind('mark', box, M('#f1efe9'), { cast: false, recv: false });
kind('side', box, M('#d2cfc8'), { cast: false });
kind('massa', box, M('#ffffff', { roughness: 0.92 }));
kind('glass', box, M('#34424f', { roughness: 0.16, metalness: 0.42 }));
kind('white', box, M('#f7f6f3'));
kind('toy', box, M('#ffffff'));
kind('sand', box, M('#e3d0a8', { roughness: 1 }), { cast: false });
kind('car', box, M('#ffffff', { roughness: 0.38, metalness: 0.35 }));
kind('trunk', cyl, M('#7d6455'));
kind('crown', ico, M('#ffffff', { flatShading: true, roughness: 0.9 }));
kind('cone', cone, M('#ffffff', { flatShading: true, roughness: 0.9 }));
kind('disc', disc, M('#d9d3c9'), { cast: false });
const lampMat = new THREE.MeshStandardMaterial({ color: '#3a3f48', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.5 });
kind('lamp', ico, lampMat, { cast: false, recv: false });
const glowMat = new THREE.MeshBasicMaterial({ color: '#ffbf73', transparent: true, opacity: 0, depthWrite: false });
kind('glow', disc, glowMat, { cast: false, recv: false });

/* ---------- Rio: fachadas texturizadas, carros, orla ---------- */
const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
let ENV = null;
const MAXANI = renderer.capabilities.getMaxAnisotropy();
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const facadeMats = [];
function facade(style, sd) {
  const S = 256, B = 64;
  const [c, g] = cnv(S, S), [e, ge] = cnv(S, S);
  const r = () => rnd(sd++ * 131);
  g.fillStyle = '#efede8'; g.fillRect(0, 0, S, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const glass = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w * 0.6, y + h);
    gr.addColorStop(0, '#4a5b6a'); gr.addColorStop(0.5, '#27323d'); gr.addColorStop(1, '#3c4b58');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (r() < 0.4) { ge.fillStyle = `hsl(${30 + r() * 14},${65 + r() * 25}%,${50 + r() * 18}%)`; ge.fillRect(x, y, w, h); }
  };
  for (let fy = 0; fy < 4; fy++) for (let bx = 0; bx < 4; bx++) {
    const x = bx * B, y = fy * B;
    if (style === 0) {
      glass(x + 7, y + 8, 50, 38);
      g.fillStyle = '#d6d2ca'; g.fillRect(x, y + 50, B, 7);
      g.fillStyle = 'rgba(38,44,52,.6)'; g.fillRect(x, y + 44, B, 2);
      for (let k = 0; k < 9; k++) g.fillRect(x + 2 + k * 7, y + 44, 1.4, 6);
      g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, y + 57, B, 3);
    } else if (style === 1) {
      glass(x, y + 12, B, 32);
      g.fillStyle = '#e6e3dc'; g.fillRect(x + B - 3, y + 12, 3, 32);
      g.fillStyle = '#cbc7bf'; g.fillRect(x, y + 44, B, 5);
    } else if (style === 2) {
      glass(x + 1, y + 1, B - 2, B - 11);
      g.fillStyle = '#87939c'; g.fillRect(x, y + B - 10, B, 10);
      g.fillStyle = '#56616b'; g.fillRect(x + B - 2, y, 2, B);
    } else {
      glass(x + 8, y + 14, 20, 28); glass(x + 36, y + 14, 20, 28);
      g.fillStyle = '#cfcac1'; g.fillRect(x + 6, y + 42, 24, 3); g.fillRect(x + 34, y + 42, 24, 3);
      if (r() < 0.55) { const ax = x + 11 + (r() < 0.5 ? 0 : 28); g.fillStyle = '#f6f5f1'; g.fillRect(ax, y + 47, 14, 9); g.fillStyle = '#a3a8ad'; g.fillRect(ax + 2, y + 49, 10, 1); g.fillRect(ax + 2, y + 52, 10, 1); }
    }
  }
  g.fillStyle = '#efede8'; g.fillRect(0, S - 4, 4, 4); ge.fillStyle = '#000'; ge.fillRect(0, S - 4, 4, 4);
  return [texOf(c), texOf(e)];
}
function bldMat(style) {
  const [map, emi] = facade(style, 900 + style * 77);
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: '#ffffff', emissiveIntensity: 0, roughness: style === 2 ? 0.35 : 0.82, metalness: style === 2 ? 0.3 : 0.02 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 bS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec2 bO = floor(fract(vec2(instanceMatrix[3].x * 0.0137 + instanceMatrix[3].z * 0.0291, instanceMatrix[3].z * 0.0173 - instanceMatrix[3].x * 0.0071)) * 4.0) / 4.0;
      vec2 bU = vec2(uv.x * (abs(normal.x) > 0.5 ? bS.z : bS.x) / 12.0, uv.y * bS.y / 12.0) + bO;
      if (abs(normal.y) > 0.5) bU = vec2(0.006);
      vMapUv = bU; vEmissiveMapUv = bU;
    #endif`);
  };
  facadeMats.push(m);
  return m;
}
const BK = ['bA', 'bB', 'bC', 'bD'];
BK.forEach((k, i) => kind(k, box, bldMat(i)));
const BKF = ['fA', 'fB', 'fC', 'fD'];
BKF.forEach((k, i) => kind(k, box, facadeMats[i], { cast: false }));
kind('casa', box, M('#ffffff', { roughness: 0.92 }), { cast: false });

const ni = g => (g.index ? g.toNonIndexed() : g);
function tint(geo, col) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
function prof(pts, w, col) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w, bevelEnabled: false, curveSegments: 3 });
  g.translate(0, 0, -w / 2); g.deleteAttribute('uv'); return tint(ni(g), col);
}
function bx(sx, sy, sz, x, y, z, col) { const g = ni(new THREE.BoxGeometry(sx, sy, sz)); g.translate(x, y, z); g.deleteAttribute('uv'); return tint(g, col); }
function wheels(w, r, xs) {
  const out = [];
  for (const x of xs) for (const s of [-1, 1]) {
    const t = ni(new THREE.CylinderGeometry(r, r, 0.26, 14)); t.rotateX(Math.PI / 2); t.translate(x, r, s * (w / 2 - 0.13)); t.deleteAttribute('uv'); out.push(tint(t, '#16171a'));
    const h = ni(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.28, 10)); h.rotateX(Math.PI / 2); h.translate(x, r, s * (w / 2 - 0.13)); h.deleteAttribute('uv'); out.push(tint(h, '#a7adb3'));
  }
  return out;
}
function carGeo(t) {
  const P = {
    hatch: { L: 3.95, w: 1.74, r: 0.31, xs: [-1.28, 1.3], body: [[-1.97, .32], [1.92, .32], [1.98, .5], [1.95, .74], [1.15, .9], [.4, 1.43], [-1.55, 1.46], [-1.9, 1.05], [-1.98, .6]], glass: [[1.2, .93], [.43, 1.41], [-1.55, 1.43], [-1.94, 1.04], [-1.86, .94]] },
    sedan: { L: 4.6, w: 1.78, r: 0.32, xs: [-1.42, 1.48], body: [[-2.3, .33], [2.22, .33], [2.3, .52], [2.25, .76], [1.25, .9], [.45, 1.42], [-.95, 1.44], [-1.6, .98], [-2.28, .9], [-2.32, .6]], glass: [[1.3, .93], [.47, 1.4], [-.95, 1.41], [-1.65, .99], [-1.5, .94]] },
    suv: { L: 4.55, w: 1.86, r: 0.38, xs: [-1.4, 1.42], body: [[-2.27, .42], [2.2, .42], [2.28, .62], [2.25, .95], [1.4, 1.08], [.75, 1.66], [-1.95, 1.7], [-2.2, 1.5], [-2.28, .8]], glass: [[1.45, 1.1], [.77, 1.64], [-1.95, 1.67], [-2.24, 1.49], [-2.19, 1.12]] },
  }[t === 'taxi' ? 'sedan' : t];
  const body = t === 'taxi' ? '#f2c12e' : '#ffffff';
  const parts = [prof(P.body, P.w, body), prof(P.glass, P.w + 0.03, '#1b222a'), ...wheels(P.w, P.r, P.xs)];
  const L = P.L;
  for (const s of [-1, 1]) {
    parts.push(bx(0.06, 0.13, 0.36, L / 2 - 0.04, 0.7, s * (P.w / 2 - 0.3), '#f3f0e4'));
    parts.push(bx(0.06, 0.12, 0.34, -L / 2 + 0.03, 0.82, s * (P.w / 2 - 0.28), '#b8221d'));
  }
  if (t === 'taxi') {
    parts.push(bx(3.9, 0.12, P.w + 0.02, 0, 0.66, 0, '#1f4fa8'));
    parts.push(bx(0.5, 0.18, 0.22, -0.2, 1.53, 0, '#f6f4ee'));
  }
  return mergeGeometries(parts);
}
function busGeo() {
  const w = 2.5;
  return mergeGeometries([
    prof([[-6.1, .45], [6.1, .45], [6.12, 2.95], [5.95, 3.15], [-6.0, 3.15], [-6.12, 2.95]], w, '#ffffff'),
    prof([[-5.8, 1.55], [6.15, 1.35], [6.15, 2.85], [-5.8, 2.85]], w + 0.03, '#1a2129'),
    bx(12.1, 0.28, w + 0.02, 0, 1.2, 0, '#2a2f36'),
    ...wheels(w, 0.52, [-3.7, 3.9]),
  ]);
}
const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45 });
for (const t of ['hatch', 'sedan', 'suv', 'taxi']) kind('car_' + t, carGeo(t), carMat);
kind('bus', busGeo(), carMat);
function palmGeo() {
  const tr = new THREE.CylinderGeometry(0.15, 0.25, 9, 7, 8); tr.translate(0, 4.5, 0);
  const p = tr.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.006 * y * y); }
  tr.deleteAttribute('uv');
  const parts = [tint(ni(tr), '#8c7a66')];
  for (let k = 0; k < 11; k++) {
    const f = ni(new THREE.BoxGeometry(3.4, 0.05, 0.62)); f.deleteAttribute('uv');
    f.translate(1.7, 0, 0); f.rotateZ(-0.28 - (k % 3) * 0.2); f.rotateY((k / 11) * Math.PI * 2 + (k % 2) * 0.2); f.translate(0.49, 9, 0);
    parts.push(tint(f, k % 2 ? '#5d8a3c' : '#6f9b47'));
  }
  return mergeGeometries(parts);
}
kind('palm', palmGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  for (const k of ['glass', 'lobby', 'water', 'rail', 'car']) { REG[k].mat.envMap = envTex; REG[k].mat.envMapIntensity = k === 'car' ? 0.5 : 0.9; }
  unitMat.envMap = envTex; unitMat.envMapIntensity = 0.35;
  ENV = envTex; carMat.envMap = envTex; carMat.envMapIntensity = 0.8;
  facadeMats.forEach(m => { if (m.metalness > 0.2) { m.envMap = envTex; m.envMapIntensity = 0.7; } });
}

const H = 3.1, SL = 0.35, UH = H - SL, W = 24, Dp = 20, BAL = 1.9;
const UW = W / 2 - 0.45, UD = Dp / 2 - BAL - 0.3, UXC = 0.3 + UW / 2, UZC = 0.3 + UD / 2;
const GAP = 2.4;

function buildTower(T) {
  const { cx, cz } = T;
  for (let L = 0; L <= 14; L++) {
    const y0 = L * H, ym = y0 + SL + UH / 2;
    if (L === 0) put('slab', cx, 0.28, cz, W + 0.8, 0.56, Dp + 0.8, 0);
    else put('slab', cx, y0 + SL / 2, cz, W + 0.3, SL, Dp, L);
    if (L <= 13) {
      put('wall', cx, ym, cz, 0.6, UH, Dp - 2 * BAL, L);
      put('wall', cx, ym, cz, W - 0.4, UH, 0.6, L);
      for (const sx of [-1, 1]) put('wall', cx + sx * (W / 2 - 0.25), ym, cz, 0.5, UH, 3.2, L);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('fin', cx + sx * (W / 2 + 0.05), ym, cz + sz * (Dp / 2 - 0.15), 0.36, UH, 0.36, L);
      for (let f = 1; f <= 4; f++) {
        const sx = f === 1 || f === 4 ? 1 : -1, sz = f <= 2 ? 1 : -1;
        if (L === 0 && f >= 3) continue;
        const u = addUnit(T, L + 1, f);
        const ux = cx + sx * UXC, uz = cz + sz * UZC;
        u.inst.push(put('unit', ux, ym, uz, UW, UH, UD, L));
        u.c = [ux, ym, uz]; u.level = L; u.sx = sx; u.sz = sz;
        const fz = cz + sz * (Dp / 2 - BAL + 0.03);
        for (let k = 0; k <= 4; k++) put('mull', cx + sx * (0.3 + (k * UW) / 4), ym, fz, 0.1, UH, 0.12, L);
        for (let k = 1; k <= 3; k++) put('mull', cx + sx * (0.3 + UW + 0.03), ym, cz + sz * (0.3 + (k * UD) / 3), 0.12, UH, 0.1, L);
      }
      if (L === 0) {
        put('lobby', cx, ym, cz - UZC, W - 1, UH, UD, 0);
        put('fin', cx, 3.05, cz - Dp / 2 - 1.4, 9, 0.22, 3.4, 0);
        put('mull', cx - 4.2, 1.55, cz - Dp / 2 - 2.8, 0.18, 2.9, 0.18, 0);
        put('mull', cx + 4.2, 1.55, cz - Dp / 2 - 2.8, 0.18, 2.9, 0.18, 0);
      }
      if (L >= 1) for (const sz of [-1, 1]) {
        put('rail', cx, y0 + SL + 0.55, cz + sz * (Dp / 2 - 0.06), W, 1.1, 0.06, L);
        put('mull', cx, y0 + SL + 1.12, cz + sz * (Dp / 2 - 0.06), W, 0.07, 0.1, L);
        put('wall', cx, ym, cz + sz * (Dp / 2 - BAL / 2), 0.25, UH, BAL, L);
      }
    } else {
      put('wall', cx, ym, cz, 0.7, UH, 11.6, L);
      put('wall', cx, ym, cz, 15.4, UH, 0.7, L);
      for (let f = 1; f <= 4; f++) {
        const sx = f === 1 || f === 4 ? 1 : -1, sz = f <= 2 ? 1 : -1;
        const u = UMAP[`${T.id}-14-${f}`];
        u.inst.push(put('unit', cx + sx * 4.05, ym, cz + sz * 3.1, 7.4, UH, 5.4, L));
        for (let k = 0; k <= 3; k++) put('mull', cx + sx * (0.35 + (k * 7.4) / 3), ym, cz + sz * 5.83, 0.1, UH, 0.12, L);
        if (sz < 0) put('water', cx + sx * 8.4, y0 + SL + 0.12, cz - 8, 5.4, 0.22, 2.6, L);
        else {
          for (let k = 0; k < 5; k++) put('fin', cx + sx * (5.6 + k * 1.4), y0 + SL + 2.6, cz + 7.6, 0.14, 0.14, 4.4, L);
          put('fin', cx + sx * 8.4, y0 + SL + 2.72, cz + 9.6, 6, 0.12, 0.14, L);
          put('mull', cx + sx * 11.2, y0 + SL + 1.3, cz + 9.6, 0.12, 2.6, 0.12, L);
        }
      }
      for (const sz of [-1, 1]) {
        put('rail', cx, y0 + SL + 0.55, cz + sz * (Dp / 2 - 0.06), W, 1.1, 0.06, L);
        put('mull', cx, y0 + SL + 1.12, cz + sz * (Dp / 2 - 0.06), W, 0.07, 0.1, L);
      }
      for (const sx of [-1, 1]) {
        put('rail', cx + sx * (W / 2 + 0.08), y0 + SL + 0.55, cz, 0.06, 1.1, Dp, L);
        put('mull', cx + sx * (W / 2 + 0.08), y0 + SL + 1.12, cz, 0.1, 0.07, Dp, L);
      }
      put('wall', cx, ym, cz, 0.25, UH, Dp - 0.4, L);
      put('slab', cx, 15 * H + SL / 2, cz, 15.8, SL, 11.8, 15);
      put('wall', cx - 2, 15 * H + SL + 1.2, cz - 1, 5, 2.4, 4.4, 15);
      put('fin', cx + 3.2, 15 * H + SL + 0.25, cz + 1.5, 6, 0.5, 4, 15);
    }
  }
  for (const sx of [-1, 1]) {
    put('lawn', cx + sx * UXC, 0.15, cz + Dp / 2 + 3.9, UW, 0.1, 6.6);
    put('hedge', cx + sx * UXC, 0.55, cz + Dp / 2 + 7.4, UW + 0.4, 0.9, 0.5);
    put('hedge', cx + sx * (W / 2 + 0.2), 0.55, cz + Dp / 2 + 3.9, 0.5, 0.9, 7.4);
    put('wood', cx + sx * UXC, 0.22, cz + Dp / 2 + 1.1, UW - 2, 0.1, 2);
  }
  put('hedge', cx, 0.55, cz + Dp / 2 + 3.9, 0.5, 0.9, 7.4);
}

function tree(x, z, s = 1, type = 'round', col) {
  const h = (1.6 + rand() * 0.9) * s;
  put('trunk', x, h / 2, z, 0.2 * s, h, 0.2 * s);
  const greens = ['#7f9a6e', '#6d8a62', '#8ea67a', '#64805a', '#7a956b'];
  const c = col || greens[Math.floor(rand() * greens.length)];
  if (type === 'cone') put('cone', x, h + 2.3 * s, z, 1.1 * s, 5 * s, 1.1 * s, -1, c, rand() * 3);
  else {
    const r = (1.7 + rand() * 0.9) * s;
    put('crown', x, h + r * 0.75, z, r, r * 1.08, r, -1, c, rand() * 3);
  }
}

/* ---------- Rio: mar, areia, calçadão, morros e cidade ---------- */
const BEACH = { x0: -1300, x1: 640, cal0: 62, cal1: 72, sea: 134 };
const cristoMat = new THREE.MeshStandardMaterial({ color: '#ece8df', roughness: 0.7, emissive: '#dfe6ff', emissiveIntensity: 0 });
let seaMat = null;
function vnoise(x, y, z) { return Math.sin(x * 1.7 + y * 3.1 + z * 2.3) * 0.5 + Math.sin(x * 3.9 - z * 2.7 + y * 1.3) * 0.3 + Math.sin(x * 7.3 + z * 6.1 - y * 5.2) * 0.2; }
/* relevo real do Rio (Terrain Tiles da AWS/Mapzen), girado para a praia ficar no eixo x e em escala 0,6 */
const TG = { x0: -6400, z0: -6400, step: 20, nx: 541, nz: 501, cut: 20 };
const RELEVO = await fetch(new URL('rio-relevo.bin', import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => b && new Int16Array(b)).catch(() => null);
function hRaw(ix, iz) { ix = Math.max(0, Math.min(TG.nx - 1, ix)); iz = Math.max(0, Math.min(TG.nz - 1, iz)); return RELEVO[iz * TG.nx + ix] / 10 - TG.cut; }
function hAt(x, z) {
  if (!RELEVO) return -99;
  const fx = (x - TG.x0) / TG.step, fz = (z - TG.z0) / TG.step, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  return hRaw(ix, iz) * (1 - tx) * (1 - tz) + hRaw(ix + 1, iz) * tx * (1 - tz) + hRaw(ix, iz + 1) * (1 - tx) * tz + hRaw(ix + 1, iz + 1) * tx * tz;
}
const inMount = (x, z) => hAt(x, z) > 0.8;
function peakNear(x, z, rad) {
  let best = -1e9, bx = x, bz = z;
  for (let dz = -rad; dz <= rad; dz += 4) for (let dx = -rad; dx <= rad; dx += 4) { const h = hAt(x + dx, z + dz); if (h > best) { best = h; bx = x + dx; bz = z + dz; } }
  return new THREE.Vector3(bx, best, bz);
}
function canopyTex() {
  const n = 512, [c, g] = cnv(n, n);
  g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) {
    const x = rnd(i * 3 + 1) * n, y = rnd(i * 5 + 2) * n, rr = 2 + rnd(i * 7 + 3) * 7, l = 150 + rnd(i * 11 + 4) * 105;
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      const gr = g.createRadialGradient(x + ox - rr * 0.3, y + oy - rr * 0.3, 0, x + ox, y + oy, rr);
      gr.addColorStop(0, `rgb(${l},${l},${l})`); gr.addColorStop(1, `rgba(${l * 0.55},${l * 0.55},${l * 0.55},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, rr, 0, 7); g.fill();
    }
  }
  return texOf(c);
}
function buildTerrain() {
  if (!RELEVO) return;
  const sub = isMobile() ? 2 : 1, st = TG.step * sub;
  const nx = Math.floor((TG.nx - 1) / sub) + 1, nz = Math.floor((TG.nz - 1) / sub) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * nx + ix, x = TG.x0 + ix * st, z = TG.z0 + iz * st, h = hRaw(ix * sub, iz * sub);
    pos[i * 3] = x; pos[i * 3 + 1] = h > 0 ? h : -6; pos[i * 3 + 2] = z;
    uv[i * 2] = x / 46; uv[i * 2 + 1] = z / 46;
  }
  const idx = [];
  for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) {
    const a = iz * nx + ix, b = a + 1, c = a + nx, d = c + 1;
    if (pos[a * 3 + 1] > 0 || pos[b * 3 + 1] > 0 || pos[c * 3 + 1] > 0 || pos[d * 3 + 1] > 0) idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const nr = geo.attributes.normal, col = new Float32Array(nx * nz * 3);
  const f1 = new THREE.Color('#2c4524'), f2 = new THREE.Color('#46652f'), f3 = new THREE.Color('#5d7344'), r1 = new THREE.Color('#6f6a62'), r2 = new THREE.Color('#a29d92'), t = new THREE.Color(), rk = new THREE.Color();
  for (let i = 0; i < nx * nz; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], slope = 1 - nr.getY(i);
    const n1 = vnoise(x * 0.011, y * 0.02, z * 0.011), n2 = vnoise(x * 0.06, y * 0.05, z * 0.06);
    t.copy(f1).lerp(f2, 0.5 + 0.45 * n1);
    if (y < 30) t.lerp(f3, (1 - y / 30) * 0.5);
    rk.copy(r1).lerp(r2, 0.5 + 0.5 * vnoise(x * 0.02, y * 0.15, z * 0.02));
    rk.multiplyScalar(0.82 + 0.18 * Math.sin(y * 0.9 + n2 * 3));
    t.lerp(rk, THREE.MathUtils.smoothstep(slope + n2 * 0.07, 0.36, 0.56));
    col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: canopyTex(), roughness: 0.96 }));
  m.receiveShadow = true; scene.add(m);
}
function cristo(pos, s) {
  const g = new THREE.Group();
  const add = (geo, y) => { const m = new THREE.Mesh(geo, cristoMat); m.position.y = y; g.add(m); };
  add(new THREE.BoxGeometry(1.8, 1.8, 1.8), 0.9);
  add(new THREE.CylinderGeometry(0.42, 0.95, 5.6, 10), 4.6);
  add(new THREE.BoxGeometry(6.8, 0.55, 0.6), 6.75);
  add(new THREE.SphereGeometry(0.45, 10, 8), 7.85);
  g.scale.setScalar(s); g.position.copy(pos); g.position.y -= 2 * s; g.rotation.y = 0.3;
  scene.add(g);
}
function calcTex() {
  const S = 512, [c, g] = cnv(S, S), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const yy = (y / S) * 4 + 0.45 * Math.sin((x / S) * Math.PI * 2);
    const b = ((Math.floor(yy) % 2) + 2) % 2, j = (rnd(x * 977 + y * 131) - 0.5) * 16, o = (y * S + x) * 4;
    const v = b ? 40 + j : 236 + j;
    im.data[o] = v; im.data[o + 1] = v - (b ? 0 : 3); im.data[o + 2] = v - (b ? -2 : 9); im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return texOf(c);
}
function grainTex(base, amp, n = 256) {
  const [c, g] = cnv(n, n), im = g.createImageData(n, n), bc = new THREE.Color(base);
  for (let i = 0; i < n * n; i++) { const j = (rnd(i * 7 + 3) - 0.5) * amp; im.data[i * 4] = bc.r * 255 + j; im.data[i * 4 + 1] = bc.g * 255 + j; im.data[i * 4 + 2] = bc.b * 255 + j; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return texOf(c);
}
function waveNormal() {
  const n = 256, [c, g] = cnv(n, n), im = g.createImageData(n, n), hgt = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * Math.PI * 2, v = (y / n) * Math.PI * 2;
    hgt[y * n + x] = Math.sin(u * 3 + Math.sin(v * 2) * 1.5) * 0.5 + Math.sin(v * 5 + u * 2) * 0.3 + Math.sin(u * 9 - v * 7) * 0.15 + Math.sin(u * 14 + v * 11) * 0.08;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const hx = hgt[y * n + ((x + 1) % n)] - hgt[y * n + ((x + n - 1) % n)], hy = hgt[((y + 1) % n) * n + x] - hgt[((y + n - 1) % n) * n + x];
    const v = new THREE.Vector3(-hx * 2.2, -hy * 2.2, 1).normalize(), o = (y * n + x) * 4;
    im.data[o] = (v.x * 0.5 + 0.5) * 255; im.data[o + 1] = (v.y * 0.5 + 0.5) * 255; im.data[o + 2] = (v.z * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return texOf(c, false);
}
const CITY = { x0: -1310, x1: 620, z0: -800, z1: 72 };
const URB = { ox: -1303, oz: 14, per: 120 };
function urbanTex() {
  const n = 512, c4 = n / 4, px = c4 / 30, [c, g] = cnv(n, n);
  g.fillStyle = '#cdc8be'; g.fillRect(0, 0, n, n);
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
    const x = cx * c4, y = cy * c4, sd = cy * 4 + cx;
    g.fillStyle = ['#cbc6bb', '#d3cec4', '#c4bfb5', '#d0cbc0'][sd % 4]; g.fillRect(x, y, c4, c4);
    for (let k = 0; k < 6; k++) { const bw = (6 + rnd(sd * 31 + k) * 10) * px, bh = (6 + rnd(sd * 37 + k) * 10) * px; g.fillStyle = `rgba(${140 + rnd(sd + k * 7) * 60 | 0},${135 + rnd(sd + k * 9) * 55 | 0},${125 + rnd(sd + k * 11) * 50 | 0},.55)`; g.fillRect(x + (8 + rnd(sd * 13 + k) * 14) * px, y + (2 + rnd(sd * 17 + k) * 14) * px, bw, bh); }
    for (let k = 0; k < 5; k++) { if (rnd(sd * 19 + k) < 0.45) continue; const tx = x + (8 + rnd(sd * 23 + k) * 20) * px, ty = y + (1 + rnd(sd * 29 + k) * 20) * px; g.fillStyle = '#5f7a4a'; g.beginPath(); g.arc(tx, ty, (1.6 + rnd(sd * 41 + k) * 1.6) * px, 0, 7); g.fill(); }
    g.fillStyle = '#dcd8cf'; g.fillRect(x + 6 * px, y + c4 - 8 * px, c4 - 6 * px, 2 * px); g.fillRect(x + 6 * px, y, 2 * px, c4 - 6 * px);
    g.fillStyle = '#56595e'; g.fillRect(x, y, 6 * px, c4); g.fillRect(x, y + c4 - 6 * px, c4, 6 * px);
    g.fillStyle = 'rgba(240,236,226,.7)';
    for (let k = 0; k < 4; k++) { g.fillRect(x + 2.9 * px, y + (k * 7.5 + 1) * px, 0.25 * px, 3 * px); g.fillRect(x + (k * 7.5 + 1) * px, y + c4 - 3.1 * px, 3 * px, 0.25 * px); }
  }
  return texOf(c);
}
let URBTEX = null;
const urbMat = () => new THREE.MeshStandardMaterial({ map: URBTEX || (URBTEX = urbanTex()), roughness: 0.97 });
function urbUV(geo) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - URB.ox) / URB.per; uv[i * 2 + 1] = (p.getZ(i) - URB.oz) / URB.per; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function rawAt(x, z) { return hAt(x, z) + TG.cut; }
const inCityRect = (x, z, m = 0) => x > CITY.x0 - m && x < CITY.x1 + m && z > CITY.z0 - m && z < CITY.z1 + 70 + m;
const isLand = (x, z) => RELEVO && z < 60 && rawAt(x, z) > 0.6;
function buildLand() {
  if (!RELEVO) return;
  const sub = isMobile() ? 2 : 1, st = TG.step * sub;
  const nx = Math.floor((TG.nx - 1) / sub) + 1, nz = Math.floor((TG.nz - 1) / sub) + 1;
  const pos = new Float32Array(nx * nz * 3);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * nx + ix, x = TG.x0 + ix * st, z = TG.z0 + iz * st;
    const land = z < 60 && hRaw(ix * sub, iz * sub) + TG.cut > 0.6 && !inCityRect(x, z);
    pos[i * 3] = x; pos[i * 3 + 1] = land ? 0.3 : -6; pos[i * 3 + 2] = z;
  }
  const idx = [];
  for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) {
    const a = iz * nx + ix, b = a + 1, c = a + nx, d = c + 1;
    if (pos[a * 3 + 1] > 0 || pos[b * 3 + 1] > 0 || pos[c * 3 + 1] > 0 || pos[d * 3 + 1] > 0) idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals(); urbUV(geo);
  const m = new THREE.Mesh(geo, urbMat()); m.receiveShadow = true; scene.add(m);
}
function buildOutskirts(bld, pick) {
  if (!RELEVO) return;
  const mob = isMobile();
  for (let x = -1285 - 30 * 110; x < 4000; x += 30) for (let z = 2 - 30 * 160; z < 50; z += 30) {
    if (inCityRect(x, z, 12)) continue;
    const d = Math.hypot(x, z + 300);
    if (d > 4400 || rand() > (mob ? 0.5 : 0.85) * (1 - d / 5600)) continue;
    if (![[0, 0], [11, 11], [-11, 11], [11, -11], [-11, -11]].every(([dx, dz]) => isLand(x + dx, z + dz) && hAt(x + dx, z + dz) < -1)) continue;
    const w = 15 + rand() * 7, dd = 15 + rand() * 7, h = Math.round((8 + rand() * 30 * (1 - d / 6500)) / 3) * 3 + 1.2;
    put(BKF[Math.floor(rand() * 4)], x + (rand() - 0.5) * 3, h / 2, z + (rand() - 0.5) * 3, w, h, dd, -1, pick(['#f2efe8', '#ece4d6', '#e5dccd', '#dfe3e6', '#efe4cc', '#e6d6cc', '#d8dcd5']));
  }
  const casaC = ['#c96f4a', '#b5543d', '#d98b5f', '#c4664a', '#e6d3b3', '#d9c7a6', '#a9a9a0', '#f0e6d6', '#8fa3b0', '#e8b04f', '#cf7f5a', '#bfae95'];
  const stp = mob ? 9.5 : 7;
  for (let x = -4500; x < 4000; x += stp) for (let z = -4800; z < 120; z += stp) {
    if (Math.hypot(x, z + 300) > 4000) continue;
    const jx = x + (rand() - 0.5) * stp * 0.6, jz = z + (rand() - 0.5) * stp * 0.6;
    const hh = hAt(jx, jz);
    if (hh < 0.4 || hh > 52) continue;
    if (vnoise(jx * 0.0032 + 7, 0.5, jz * 0.0032 - 3) + (1 - hh / 52) * 0.25 < (inCityRect(jx, jz) && hh < 30 ? 0.05 : 0.5)) continue;
    const gr = Math.hypot(hAt(jx + 3, jz) - hAt(jx - 3, jz), hAt(jx, jz + 3) - hAt(jx, jz - 3)) / 6;
    if (gr > 0.85) continue;
    const w = 4 + rand() * 3.5, dd = 4 + rand() * 3.5, top = hh + 2.8 + rand() * 4.5, bot = hh - 2.5 - gr * 4;
    put('casa', jx, (top + bot) / 2, jz, w, top - bot, dd, -1, pick(casaC), rand() * 0.5);
    if (rand() < 0.22) put('casa', jx + (rand() - 0.5) * 2, top + 0.6, jz + (rand() - 0.5) * 2, 1.2, 1.2, 1.2, -1, '#2f6db3');
  }
}
function flat(w, d, x, z, y, mat, recv = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = recv; scene.add(m); return m;
}
function buildRio() {
  const L = BEACH.x1 - BEACH.x0, cx = (BEACH.x0 + BEACH.x1) / 2;
  // terra firme até a areia
  { const gg = new THREE.PlaneGeometry(CITY.x1 - CITY.x0 + 40, CITY.z1 - CITY.z0 + 20, 1, 1); gg.rotateX(-Math.PI / 2); gg.translate((CITY.x0 + CITY.x1) / 2, 0, (CITY.z0 + CITY.z1) / 2 - 10); urbUV(gg);
    const gm = new THREE.Mesh(gg, urbMat()); gm.receiveShadow = true; scene.add(gm); }
  if (!RELEVO) flat(16000, 7600, 0, 72 - 3800, -0.02, M('#c3c2b9', { roughness: 1 }));
  buildLand();
  // calçadão de ondas
  const ct = calcTex(); ct.repeat.set(L / 6, 10 / 6);
  flat(L, 10, cx, (BEACH.cal0 + BEACH.cal1) / 2, 0.07, new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 }));
  put('toy', cx, 0.085, 62.9, L, 0.02, 1.5, -1, '#a8493b');
  // areia, areia molhada e espuma
  const st = grainTex('#ead9b0', 26); st.repeat.set(L / 3, 62 / 3);
  flat(L + 400, 64, cx - 200, 72 + 31, 0.04, new THREE.MeshStandardMaterial({ map: st, roughness: 1 }));
  flat(L + 400, 10, cx - 200, BEACH.sea - 4, 0.05, new THREE.MeshStandardMaterial({ color: '#cbb487', roughness: 0.35, metalness: 0.1 }));
  const foam = o => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o, depthWrite: false });
  flat(L + 400, 1.6, cx - 200, BEACH.sea + 0.2, 0.06, foam(0.75), false);
  flat(L + 400, 1.0, cx - 200, BEACH.sea + 6, 0.02, foam(0.45), false);
  flat(L + 400, 0.8, cx - 200, BEACH.sea + 15, 0.0, foam(0.25), false);
  // mar
  const sg = new THREE.PlaneGeometry(16000, 17000, 90, 90); sg.rotateX(-Math.PI / 2); sg.translate(0, -0.12, 500);
  const sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), c1 = new THREE.Color('#58b3b0'), c2 = new THREE.Color('#1f6a8c'), c3 = new THREE.Color('#174c6e'), tc2 = new THREE.Color();
  const cBay = new THREE.Color('#2d6b7c');
  for (let i = 0; i < sp.count; i++) { const k = (sp.getZ(i) - BEACH.sea) / 260; if (sp.getZ(i) < 40) { tc2.copy(cBay); sc[i * 3] = tc2.r; sc[i * 3 + 1] = tc2.g; sc[i * 3 + 2] = tc2.b; continue; } tc2.copy(c1).lerp(c2, THREE.MathUtils.clamp(k, 0, 1)).lerp(c3, THREE.MathUtils.clamp((k - 1) / 6, 0, 1)); sc[i * 3] = tc2.r; sc[i * 3 + 1] = tc2.g; sc[i * 3 + 2] = tc2.b; }
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const wn = waveNormal(); wn.repeat.set(500, 280);
  seaMat = new THREE.MeshStandardMaterial({ envMap: ENV, envMapIntensity: 0.9, vertexColors: true, roughness: 0.1, metalness: 0.3, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35) });
  const sea = new THREE.Mesh(sg, seaMat); sea.receiveShadow = true; scene.add(sea);

  // morros
  // morros com o relevo real
  buildTerrain();
  if (RELEVO) {
    cristo(peakNear(-645, -2179, 90), 4);
    const urca = peakNear(1478, -84, 70), pao = peakNear(1958, 73, 70);
    urca.y += 2; pao.y += 2;
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, v = urca.clone().lerp(pao, t); v.y -= Math.sin(t * Math.PI) * 22; pts.push(v); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2b2b2b' })));
    const bond = new THREE.Mesh(new THREE.BoxGeometry(5, 3.6, 3.4), new THREE.MeshStandardMaterial({ color: '#d7dde2', roughness: 0.4 }));
    bond.position.copy(pts[9]).add(new THREE.Vector3(0, -2.4, 0)); scene.add(bond);
  }

  // avenida Atlântica e rua lateral
  put('asphalt', (BEACH.x0 + 54) / 2, 0.03, 56, 54 - BEACH.x0, 0.06, 12); put('asphalt', (66 + BEACH.x1) / 2, 0.03, 56, BEACH.x1 - 66, 0.06, 12);
  put('asphalt', 60, 0.03, -355, 12, 0.06, 798); put('asphalt', 60, 0.03, 56, 12, 0.06, 12);
  put('side', (BEACH.x0 + 54) / 2, 0.08, 48, 54 - BEACH.x0, 0.16, 4); put('side', (66 + BEACH.x1) / 2, 0.08, 48, BEACH.x1 - 66, 0.16, 4);
  for (const x of [52, 68]) put('side', x, 0.08, -355, 4, 0.16, 798);
  for (let x = BEACH.x0 + 10; x < BEACH.x1; x += 9) if (Math.abs(x - 60) > 9) put('mark', x, 0.07, 56, 3.4, 0.02, 0.2);
  for (let z = -740; z < 44; z += 9) put('mark', 60, 0.07, z, 0.2, 0.02, 3.4);
  for (let k = 0; k < 7; k++) put('mark', 60 - 4.5 + k * 1.5, 0.07, 46.5, 0.8, 0.02, 3);
  for (let k = 0; k < 8; k++) put('mark', 60 - 5.25 + k * 1.5, 0.07, 64.6 - 1.2, 0.8, 0.02, 2.2);

  // carros e ônibus
  const paintC = ['#f2f1ee', '#f2f1ee', '#c9ccd0', '#c9ccd0', '#8b9096', '#2a2d31', '#1c1e22', '#9b2a24', '#2d3f5e', '#e9e6df'];
  const types = ['hatch', 'hatch', 'hatch', 'sedan', 'sedan', 'suv', 'suv', 'suv', 'taxi', 'taxi'];
  const used = [];
  const free = (x, lane, len) => !used.some(([ux, ul, ulen]) => ul === lane && Math.abs(ux - x) < (ulen + len) / 2 + 2.5);
  const busC = ['#f4f2ec', '#2f6db3', '#e2a33a', '#3a8f5b'];
  for (let i = 0; i < 6; i++) {
    const lane = i % 2 ? 59.4 : 52.6, x = -560 + rand() * 1150;
    if (Math.abs(x - 60) < 16 || !free(x, lane, 12.2)) continue;
    used.push([x, lane, 12.2]); put('bus', x, 0, lane, 1, 1, 1, -1, busC[i % busC.length], lane > 56 ? Math.PI : 0);
  }
  for (let i = 0; i < 90; i++) {
    const lane = [52.6, 54.3, 57.7, 59.4][i % 4], x = BEACH.x0 + 60 + rand() * (BEACH.x1 - BEACH.x0 - 90);
    if (Math.abs(x - 60) < 12 || !free(x, lane, 4.6)) continue;
    used.push([x, lane, 4.6]);
    const t = types[Math.floor(rand() * types.length)];
    put('car_' + t, x, 0, lane, 1, 1, 1, -1, t === 'taxi' ? '#ffffff' : paintC[Math.floor(rand() * paintC.length)], lane > 56 ? Math.PI : 0);
  }
  for (let i = 0; i < 26; i++) {
    const side = i % 2, x = side ? 62.8 : 57.2, z = -700 + rand() * 730;
    if (!free(z, x, 4.6)) continue; used.push([z, x, 4.6]);
    const t = types[Math.floor(rand() * types.length)];
    put('car_' + t, x, 0, z, 1, 1, 1, -1, t === 'taxi' ? '#ffffff' : paintC[Math.floor(rand() * paintC.length)], side ? -Math.PI / 2 : Math.PI / 2);
  }

  // orla: postes, coqueiros, quiosques, postos, guarda-sóis
  const lamp = (x, z, h = 5) => { put('mull', x, h / 2, z, 0.16, h, 0.16); put('lamp', x, h + 0.15, z, 0.42, 0.3, 0.42); put('glow', x, 0.09, z, 3.4, 0.02, 3.4); };
  for (let x = BEACH.x0 + 20; x <= BEACH.x1 - 20; x += 26) if (Math.abs(x - 60) > 12) { lamp(x, 49.5, 6); lamp(x + 13, 63.8, 6); }
  for (let z = -300; z <= 40; z += 24) { lamp(53.5, z); lamp(66.5, z + 12); }
  for (let x = BEACH.x0 + 8; x <= BEACH.x1 - 30; x += 15) put('palm', x + (rand() - 0.5) * 5, 0.05, 71.2 + (rand() - 0.5) * 0.6, 0.85 + rand() * 0.35, 0.85 + rand() * 0.35, 0.85 + rand() * 0.35, -1, null, rand() * 6.28);
  for (let x = BEACH.x0 + 40; x <= BEACH.x1 - 40; x += 92) {
    put('wood', x, 0.12, 69.5, 9, 0.12, 6); put('glass', x, 1.55, 69.5, 4.6, 2.9, 3.4); put('white', x, 3.15, 69.5, 7, 0.28, 5.6);
    for (const dx of [-3, 3]) for (const dz of [-1.6, 1.6]) put('white', x + dx, 0.5, 74.5 + dz, 0.9, 0.08, 0.9);
    put('cone', x - 3, 2.5, 74.5, 2.2, 0.5, 2.2, -1, '#f4f1e8'); put('cone', x + 3, 2.5, 74.5, 2.2, 0.5, 2.2, -1, '#f4f1e8');
    put('mull', x - 3, 1.25, 74.5, 0.06, 2.5, 0.06); put('mull', x + 3, 1.25, 74.5, 0.06, 2.5, 0.06);
  }
  for (let x = BEACH.x0 + 150; x <= BEACH.x1 - 60; x += 310) {
    for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) put('mull', x + dx, 1.4, 86 + dz, 0.18, 2.8, 0.18);
    put('white', x, 3.9, 86, 4.4, 2.2, 4.4); put('toy', x, 5.15, 86, 4.8, 0.3, 4.8, -1, '#d8553a');
  }
  const umb = ['#e94f37', '#f6c445', '#2e86ab', '#3bb273', '#f4f1e8', '#e86fa2', '#ff8c42', '#f6c445', '#f4f1e8'];
  for (let i = 0; i < 420; i++) {
    const x = BEACH.x0 + 40 + rand() * (BEACH.x1 - BEACH.x0 - 80), z = 80 + rand() * 40;
    if (rand() < Math.abs(x - 60) / 2600) continue;
    put('mull', x, 1.15, z, 0.05, 2.3, 0.05);
    put('cone', x, 2.35, z, 1.25, 0.42, 1.25, -1, umb[Math.floor(rand() * umb.length)], rand() * 3);
    if (rand() < 0.7) put('toy', x + 0.9, 0.18, z + 0.4, 0.6, 0.14, 1.6, -1, umb[Math.floor(rand() * umb.length)], rand());
  }
  for (const x of [-210, -120, 150, 260, 410]) {
    for (const dx of [-4.6, 4.6]) put('mull', x + dx, 1.2, 104, 0.1, 2.4, 0.1);
    put('rail', x, 2.0, 104, 9.2, 0.9, 0.04);
  }

  // cidade: linha de frente da orla e quarteirões
  const tones = ['#f4f2ed', '#efe7d8', '#ebdfd2', '#e0e4e7', '#f3e8cf', '#e9d9d0', '#dadfd8', '#f6f3ec', '#e6ddc9'];
  const tone = () => tones[Math.floor(rand() * tones.length)];
  const nearSite = (x, z, w, d) => x + w / 2 > -62 && x - w / 2 < 76 && z - d / 2 < 50 && z + d / 2 > -66;
  function bld(x, z, w, d, h, style) {
    if (nearSite(x, z, w, d) || inMount(x, z)) return;
    h = Math.round(h / 3) * 3 + 1.2;
    put(BK[style], x, h / 2, z, w, h, d, -1, tone());
    if (h > 18 && rand() > 0.3) put('massa', x + (rand() - 0.5) * w * 0.3, h + 1.3, z + (rand() - 0.5) * d * 0.3, Math.min(6, w * 0.35), 2.6, Math.min(5, d * 0.35), -1, '#d3d1cc');
  }
  const pick = (a) => a[Math.floor(rand() * a.length)];
  for (let x = BEACH.x0 + 20; x < 560;) {
    const w = 16 + rand() * 12, d = 20 + rand() * 6;
    if (rand() < 0.14) { x += 12; continue; }
    const far = Math.min(1, Math.abs(x) / 160);
    bld(x + w / 2, 45 - d / 2, w, d, (26 + rand() * 18) * (0.65 + 0.35 * far) + 6, pick([0, 0, 1, 3, 2]));
    x += w + 1.5 + rand() * 2;
  }
  for (let x = BEACH.x0 + 15; x < 600; x += 30) for (let z = 2; z > -780; z -= 30) {
    if (rand() < 0.06) continue;
    const dist = Math.hypot(x, z), k = Math.min(1, dist / 180);
    if (rand() < 0.4) {
      const w = 10 + rand() * 4, d = 18 + rand() * 4;
      bld(x - 5.5, z, w, d, (12 + rand() * 30) * (0.6 + 0.4 * k), pick([0, 1, 3, 3, 2]));
      bld(x + 6.5, z, w, d, (12 + rand() * 30) * (0.6 + 0.4 * k), pick([0, 1, 3, 3]));
    } else bld(x + (rand() - 0.5) * 3, z + (rand() - 0.5) * 3, 17 + rand() * 6, 17 + rand() * 6, (12 + rand() * 32) * (0.6 + 0.4 * k), pick([0, 1, 1, 2, 3, 3]));
  }
  buildOutskirts(bld, pick);
}

function buildSite() {
  buildRio();
  put('pave', 0, 0.05, 6, 96, 0.1, 80);
  put('lawn', -43, 0.14, -9, 10, 0.08, 46); put('lawn', 43, 0.14, -9, 10, 0.08, 46);
  put('lawn', -30, 0.14, 41, 36, 0.08, 9.6); put('lawn', 30, 0.14, 41, 36, 0.08, 9.6);
  put('lawn', -25, 0.14, 20.5, 14, 0.08, 7); put('lawn', 25, 0.14, 20.5, 14, 0.08, 7);
  put('wood', 0, 0.16, 24, 30, 0.12, 14);
  put('water', 0, 0.24, 23.5, 16, 0.1, 7);
  put('water', 11.6, 0.24, 23.5, 4.2, 0.1, 4.2);
  for (let i = 0; i < 6; i++) put('white', -7.5 + i * 3, 0.4, 29.2, 0.8, 0.3, 1.9);
  for (const x of [-9, 0, 9]) { put('trunk', x, 1.3, 30.3, 0.06, 2.6, 0.06); put('cone', x, 2.7, 30.3, 1.7, 0.7, 1.7, -1, '#f2ede4'); }
  for (const sx of [-1, 1]) {
    put('glass', sx * 32, 1.95, 31, 15, 3.6, 8.5);
    put('slab', sx * 32, 3.95, 31, 17.5, 0.4, 11);
    put('wood', sx * 32, 0.18, 36.4, 15, 0.12, 2.4);
    for (let k = 0; k < 5; k++) put('mull', sx * 32 - 7 + k * 3.5, 1.95, 35.3, 0.1, 3.6, 0.1);
  }
  put('toy', -16, 0.17, 40, 10, 0.06, 7, -1, '#d68d62');
  put('toy', -18.5, 1.3, 39.5, 2.2, 2.6, 2.2, -1, '#ebdcc3');
  put('toy', -18.5, 2.75, 39.5, 2.6, 0.3, 2.6, -1, '#c7774f');
  put('toy', -15.4, 0.9, 39.5, 3.6, 0.2, 1, -1, '#9aa3e0', 0);
  for (const dx of [-1.6, 1.6]) put('toy', -13 + dx, 1.3, 42.2, 0.14, 2.6, 0.14, -1, '#7d6455');
  put('toy', -13, 2.6, 42.2, 3.5, 0.14, 0.14, -1, '#7d6455');
  put('lawn', 17, 0.18, 40, 9, 0.06, 7);
  put('hedge', 17, 0.45, 36.6, 9, 0.6, 0.25); put('hedge', 12.6, 0.45, 40, 0.25, 0.6, 7); put('hedge', 21.4, 0.45, 40, 0.25, 0.6, 7);
  for (const [x, z] of [[15, 39], [18.5, 41.5]]) put('toy', x, 0.45, z, 1.6, 0.5, 0.5, -1, '#e3b55c');
  put('path', 0, 0.15, 38.5, 4, 0.1, 15);
  put('path', 0, 0.15, 7, 3, 0.1, 20);
  put('path', 0, 0.15, -22, 76, 0.1, 3);
  put('path', 0, 0.15, 14, 66, 0.1, 2.4);
  put('sand', 0, 0.16, -28.5, 17, 0.08, 9);
  for (const dz of [-4, 4]) put('mark', 0, 0.21, -28.5 + dz, 16, 0.02, 0.12);
  for (const dx of [-8, 8]) put('mark', dx, 0.21, -28.5, 0.12, 0.02, 8);
  put('mull', 0, 0.75, -28.5, 0.06, 1.0, 9.2);
  for (const dz of [-4.6, 4.6]) put('mull', 0, 0.75, -28.5 + dz, 0.12, 1.5, 0.12);
  put('disc', 0, 0.18, -10, 5.2, 0.1, 5.2);
  put('bowl', 0, 0.45, -10, 0.9, 0.5, 0.9);
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2 + 0.3;
    put('wood', Math.cos(ang) * 3.7, 0.45, -10 + Math.sin(ang) * 3.7, 2.2, 0.45, 0.6, -1, null, -ang + Math.PI / 2);
  }
  put('wall', -26, 0.7, 46, 44, 1.4, 0.3); put('wall', 26, 0.7, 46, 44, 1.4, 0.3);
  put('wall', -48, 0.7, 6, 0.3, 1.4, 80); put('wall', 48, 0.7, 6, 0.3, 1.4, 80);
  put('wall', 0, 0.7, -34, 96, 1.4, 0.3);
  put('fin', 0, 3.3, 46, 10, 0.25, 3.6);
  for (const dx of [-4.5, 4.5]) put('mull', dx, 1.65, 46, 0.3, 3.3, 0.3);

  const lamp = (x, z, h = 5) => { put('mull', x, h / 2, z, 0.16, h, 0.16); put('lamp', x, h + 0.15, z, 0.42, 0.3, 0.42); put('glow', x, 0.09, z, 3.4, 0.02, 3.4); };
  for (const [x, z] of [[-6, 14], [6, 14], [-20, 14], [20, 14], [-30, 14], [30, 14], [-2.6, 34], [2.6, 34], [-2.6, 44], [2.6, 44], [-12, -22], [12, -22], [-30, -22], [30, -22]]) lamp(x, z, 2.6);
  const ipe = ['#e6b84a', '#d98aa0'];
  for (let x = -600; x <= 48; x += 11) tree(x, 47.6, 0.9);
  for (let x = 74; x <= 560; x += 11) tree(x, 47.6, 0.9);
  for (let z = -300; z <= 44; z += 11) { tree(51.8, z, 0.9); tree(68.2, z + 4, 0.9); }
  for (let z = -30; z <= 10; z += 7.5) { tree(-43 + (rand() - 0.5) * 3, z, 1, 'cone'); tree(43 + (rand() - 0.5) * 3, z, 1, 'cone'); }
  [[-40, 40], [-31, 43], [-6.5, 41], [6.5, 43], [28, 41], [38, 43.5], [-24, 41.5], [32, 43]].forEach(([x, z], i) => tree(x, z, 1.05, 'round', i % 3 === 0 ? ipe[i % 2] : null));
  [[-18, 21.5], [18, 21.5], [-29, 20], [29, 20], [-17, 13.5], [17, 13.5]].forEach(([x, z], i) => tree(x, z, 0.95, 'round', i === 2 ? ipe[0] : i === 3 ? ipe[1] : null));
  [[-7, -4], [7, -4], [-7, -16], [7, -16]].forEach(([x, z]) => tree(x, z, 0.8));
  [[-40, -30], [40, -30], [-16, -31], [16, -31], [-28, -30], [28, -30]].forEach(([x, z]) => tree(x, z, 0.9, 'cone'));
}

const MESH = {};
const dummy = new THREE.Object3D();
const tmpC = new THREE.Color();
function buildMeshes() {
  for (const [k, r] of Object.entries(REG)) {
    if (!r.items.length) continue;
    const m = new THREE.InstancedMesh(r.geo, r.mat, r.items.length);
    m.castShadow = r.cast; m.receiveShadow = r.recv; m.frustumCulled = false;
    if (r.items.some(it => it.color) || k === 'unit') {
      r.items.forEach((it, i) => m.setColorAt(i, tmpC.set(it.color || '#ffffff')));
      m.instanceColor.needsUpdate = true;
    }
    r.mesh = m; r.dyn = r.items.some(it => it.level > 0); MESH[k] = m;
    scene.add(m);
  }
  layout(true);
}
function layout(all = false) {
  const g = GAP * state.explode;
  for (const r of Object.values(REG)) {
    if (!r.mesh || (!all && !r.dyn)) continue;
    r.items.forEach((it, i) => {
      dummy.position.set(it.x, it.y + (it.level > 0 ? it.level * g : 0), it.z);
      dummy.rotation.set(0, it.ry, 0);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      r.mesh.setMatrixAt(i, dummy.matrix);
    });
    r.mesh.instanceMatrix.needsUpdate = true;
    if (r.mesh.computeBoundingSphere) r.mesh.computeBoundingSphere();
  }
  syncHalo();
}
const INST_UNIT = [];
const haloMat = new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.3, depthWrite: false });
const edgeMat = new THREE.LineBasicMaterial({ color: '#ffd09a', transparent: true, opacity: 0.95 });
const edgeGeo = new THREE.EdgesGeometry(box);
const halos = [0, 1].map(() => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(box, haloMat), new THREE.LineSegments(edgeGeo, edgeMat));
  g.visible = false; scene.add(g);
  return g;
});
function syncHalo() {
  const u = state.sel;
  halos.forEach((h, k) => {
    const i = u ? u.inst[k] : undefined;
    if (i === undefined) { h.visible = false; return; }
    const it = REG.unit.items[i];
    h.position.set(it.x, it.y + it.level * GAP * state.explode, it.z);
    h.scale.set(it.sx + 0.6, it.sy + 0.5, it.sz + 0.6);
    h.visible = true;
  });
}

/* ---------- construção com progresso ---------- */
buildSite();
progress(60, 'Erguendo as torres');
await nextFrame();
TOWERS.forEach(buildTower);
UNITS.forEach(u => u.inst.forEach(i => (INST_UNIT[i] = u)));
progress(72, 'Plantando o jardim');
await nextFrame();
buildMeshes();
progress(82, 'Posicionando o sol');
await nextFrame();

/* ---------- sol ---------- */
const C = s => new THREE.Color(s);
const SKY = {
  noon: [C('#6c9dd6'), C('#b7d1ea'), C('#e9eef3')],
  morn: [C('#56679a'), C('#cfaab4'), C('#f7cda2')],
  eve: [C('#3f4879'), C('#c98f8d'), C('#f4a872')],
  night: [C('#070b18'), C('#121a33'), C('#25304a')],
};
const cMoon = C('#a9bcff'), cHemiNight = C('#3e4c78'), cHemiGndNight = C('#1a1c22'), cHemiGnd = C('#b8b1a5');
const moonDir = new THREE.Vector3(-0.45, 0.8, 0.35).normalize();
const cSunNoon = C('#fff4e6'), cSunWarm = C('#ffa25e');
const cHemiNoon = C('#dfe9f5'), cHemiWarm = C('#f4cfae');
const sunDot = $('#sunDot'), hourOut = $('#hourOut'), sunLbl = $('#sunLbl'), sunRange = $('#sunRange');
const tc = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
function fmtH(h) { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }
function hourName(h) { return h < 7 ? 'Nascente' : h < 11.5 ? 'Manhã' : h <= 12.5 ? 'Meio-dia' : h < 17 ? 'Tarde' : h < 18.7 ? 'Poente' : 'Noite'; }
function sunDirAt(h) { const t = ((Math.min(h, 18) - 6) / 12) * Math.PI, s = Math.sin(t); return new THREE.Vector3(Math.cos(t), Math.max(s, 0.07) * 0.95, -0.42 * s).normalize(); }
function setHour(h) {
  state.hour = h;
  const hd = Math.min(h, 18);
  const t = ((hd - 6) / 12) * Math.PI;
  const s = Math.sin(t);
  const night = THREE.MathUtils.smoothstep(h, 18.1, 19.4);
  const dir = sunDirAt(h).lerp(moonDir, night).normalize();
  sun.position.copy(dir).multiplyScalar(200);
  const warm = 1 - THREE.MathUtils.smoothstep(s, 0.05, 0.62);
  sun.color.copy(cSunNoon).lerp(cSunWarm, warm * 0.9).lerp(cMoon, night);
  sun.intensity = THREE.MathUtils.lerp(0.55 + 2.35 * Math.pow(Math.max(s, 0), 0.55), 0.32, night);
  hemi.color.copy(cHemiNoon).lerp(cHemiWarm, warm * 0.7).lerp(cHemiNight, night);
  hemi.groundColor.copy(cHemiGnd).lerp(cHemiGndNight, night);
  hemi.intensity = THREE.MathUtils.lerp(0.62 + 0.5 * s, 0.5, night);
  const side = h < 12 ? SKY.morn : SKY.eve;
  for (let i = 0; i < 3; i++) tc[i].copy(SKY.noon[i]).lerp(side[i], warm).lerp(SKY.night[i], night);
  skyU.top.value.copy(tc[0]); skyU.mid.value.copy(tc[1]); skyU.bot.value.copy(tc[2]);
  scene.fog.color.copy(tc[2]);
  unitMat.emissiveIntensity = warm * 0.16 * (1 - night) + night * 0.62;
  lampMat.emissiveIntensity = night * 3;
  facadeMats.forEach(m => (m.emissiveIntensity = night * 1.15 + warm * 0.1 * (1 - night)));
  cristoMat.emissiveIntensity = night * 0.9;
  if (seaMat) seaMat.envMapIntensity = 0.9 - night * 0.82;
  carMat.envMapIntensity = 0.8 - night * 0.65;
  facadeMats.forEach(m => { if (m.envMap) m.envMapIntensity = 0.7 - night * 0.6; });
  glowMat.opacity = night * 0.32;
  REG.water.mat.emissiveIntensity = 0.45 + night * 1.1;
  renderer.toneMappingExposure = 1.02 + night * 0.18;
  document.body.classList.toggle('is-night', night > 0.5);
  hourOut.textContent = fmtH(h);
  sunLbl.textContent = hourName(h);
  sunDot.setAttribute('cx', (32 + Math.cos(Math.PI - t) * 28).toFixed(2));
  sunDot.setAttribute('cy', (30 - s * 28 + night * 4).toFixed(2));
  sunDot.setAttribute('fill', night > 0.5 ? '#dfe6ff' : '#f2a65a');
  sunRange.setAttribute('aria-valuetext', `${fmtH(h)}, ${hourName(h).toLowerCase()}`);
  invalidate();
}
sunRange.addEventListener('input', () => { gsap.killTweensOf(state, 'hour'); setHour(+sunRange.value); });
function tweenHour(h, dur = 1.2) {
  const o = { h: state.hour };
  gsap.killTweensOf(state, 'hour');
  return gsap.to(o, { h, duration: D(dur), ease: 'power2.inOut', onUpdate: () => { sunRange.value = o.h; setHour(o.h); } });
}
setHour(state.hour);

/* ---------- câmera ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function fitDist(base) {
  const asp = innerWidth / innerHeight;
  return asp < 1.2 ? base * Math.min(2.05, 1.18 / asp + 0.12) : base;
}
function viewFrom(target, dir, dist) { return { target, pos: target.clone().addScaledVector(dir.clone().normalize(), dist) }; }
const homeView = () => viewFrom(V(0, 17, -4), V(0.6, 0.46, 0.8), fitDist(188));
const explodeView = () => viewFrom(V(0, 34, -6), V(0.62, 0.34, 0.8), fitDist(205));
const lazerView = () => viewFrom(V(0, 1, 14), V(0.3, 0.62, 0.74), fitDist(isMobile() ? 120 : 108));
function syncLimits() { controls.maxDistance = Math.max(440, fitDist(205) * 1.5); }
syncLimits();

const sph0 = new THREE.Spherical(), sph1 = new THREE.Spherical(), sphT = new THREE.Spherical();
let flyTween = null;
function fly(view, dur = 1.6) {
  if (flyTween) flyTween.kill();
  if (RM || !dur) {
    camera.position.copy(view.pos); controls.target.copy(view.target); controls.update(); invalidate();
    return;
  }
  const t0 = controls.target.clone(), t1 = view.target.clone();
  sph0.setFromVector3(camera.position.clone().sub(t0));
  sph1.setFromVector3(view.pos.clone().sub(t1));
  let dT = sph1.theta - sph0.theta;
  if (dT > Math.PI) dT -= Math.PI * 2; if (dT < -Math.PI) dT += Math.PI * 2;
  const o = { p: 0 };
  controls.enabled = false;
  flyTween = gsap.to(o, {
    p: 1, duration: dur, ease: 'power3.inOut',
    onUpdate: () => {
      const p = o.p;
      controls.target.lerpVectors(t0, t1, p);
      sphT.set(sph0.radius + (sph1.radius - sph0.radius) * p, sph0.phi + (sph1.phi - sph0.phi) * p, sph0.theta + dT * p);
      camera.position.setFromSpherical(sphT).add(controls.target);
      camera.lookAt(controls.target);
      invalidate();
    },
    onComplete: () => { controls.enabled = true; flyTween = null; },
  });
}
function unitCenter(u) { return V(u.c[0], u.c[1] + u.level * GAP * state.explode + (u.floor === 14 ? H / 2 : 0), u.c[2]); }
function frameUnit(u, dur = 1.4) {
  const t = unitCenter(u);
  const dir = V(u.sx * 0.62, 0.36, u.sz * 1);
  fly(viewFrom(t, dir, isMobile() ? 118 : 84), dur);
}

/* ---------- deslocamento de enquadramento ---------- */
const vo = { x: 0, y: 0 };
function applyOffset() {
  const w = innerWidth, h = innerHeight;
  if (Math.abs(vo.x) < 0.5 && Math.abs(vo.y) < 0.5) camera.clearViewOffset();
  else camera.setViewOffset(w, h, vo.x, vo.y, w, h);
  invalidate();
}
function targetOffset() {
  if (isMobile()) {
    const sh = openSheet && openSheet !== about && openSheet !== favs ? openSheet.getBoundingClientRect().height : 0;
    const dock = $('#dock').getBoundingClientRect().height;
    return { x: 0, y: sh ? sh * 0.5 : (dock - 60) * 0.5 };
  }
  const pw = $('#panel').getBoundingClientRect().width + 20;
  const fw = fichaOpen ? ficha.getBoundingClientRect().width + 20 : 0;
  return { x: -pw / 2 + fw / 2, y: 0 };
}
function syncOffset(dur = 0.9) {
  const t = targetOffset();
  gsap.to(vo, { x: t.x, y: t.y, duration: D(dur), ease: 'power3.inOut', onUpdate: applyOffset });
}

/* ---------- render ---------- */
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.75 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  syncLimits(); applyOffset(); invalidate();
}
const needle = $('#needle');
let lastNeedle = 999;
function updateCompass() {
  const a = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z) * 180 / Math.PI;
  if (Math.abs(a - lastNeedle) > 0.3) { needle.setAttribute('transform', `rotate(${a.toFixed(1)} 12 12)`); lastNeedle = a; }
}
function loop() {
  requestAnimationFrame(loop);
  const moved = controls.update();
  if (hoverQ) doHover();
  if (moved || need > 0) {
    renderer.render(scene, camera);
    need = Math.max(0, need - 1);
    if (spotsOn) placeSpots();
    updateCompass();
  }
}

/* ---------- unidades: cores e espelho ---------- */
const COL = { ...STC, v: '#59606e', dim: '#dddad4', hov: '#ffffff', sel: '#ffb35c' };
const matches = u => (state.typ.size === 0 || state.typ.has(u.typ)) && (!state.onlyFree || u.status === 'd');
function unitColor(u) {
  if (state.sel === u) return COL.sel;
  if (state.hover === u) return COL.hov;
  if (!matches(u)) return COL.dim;
  return COL[u.status];
}
function paint() {
  const m = MESH.unit;
  for (const u of UNITS) { tmpC.set(unitColor(u)); for (const i of u.inst) m.setColorAt(i, tmpC); }
  m.instanceColor.needsUpdate = true;
  syncHalo();
  for (const u of UNITS) {
    const c = u.cell; if (!c) continue;
    c.classList.toggle('off', !matches(u));
    c.classList.toggle('hl', state.hover === u);
    c.classList.toggle('sel', state.sel === u);
    c.classList.toggle('fav', state.favs.has(u.id));
  }
  invalidate();
}

const typList = $('#typList'), grid = $('#grid'), legend = $('#legend');
const freeCount = k => UNITS.filter(u => u.typ === k && u.status === 'd').length;
typList.innerHTML = TYP_ORDER.map(k => {
  const t = TYP[k];
  return `<button class="typ" type="button" data-typ="${k}" aria-pressed="false"><span class="typ-m2"><b>${t.area}</b><small>m²</small></span><span class="typ-tx"><b>${t.name}</b><small>${t.where}</small></span><span class="typ-n"><b>${freeCount(k)}</b>livres</span></button>`;
}).join('');
const cnt = s => UNITS.filter(u => u.status === s).length;
legend.innerHTML = ['d', 'r', 'v'].map(s => `<span style="--c:${STC[s]}"><i></i>${STATUS[s]} <b>${cnt(s)}</b></span>`).join('');

(function buildGrid() {
  const order = [TOWERS[0], TOWERS[1]];
  let html = `<span></span>`;
  html += `<span class="g-tw" style="grid-column:2/6">${order[0].name}</span><span></span><span class="g-tw" style="grid-column:7/11">${order[1].name}</span>`;
  html += `<span></span>` + [0, 1].map(k => [1, 2, 3, 4].map(f => `<span class="g-fin">0${f}</span>`).join('') + (k === 0 ? '<span></span>' : '')).join('');
  for (let fl = 14; fl >= 1; fl--) {
    html += `<span class="g-fl">${fl === 14 ? 'Cob' : fl === 1 ? 'T' : fl + 'º'}</span>`;
    order.forEach((T, k) => {
      for (let f = 1; f <= 4; f++) {
        const u = UMAP[`${T.id}-${fl}-${f}`];
        if (!u) html += `<span class="cell void" aria-hidden="true">hall</span>`;
        else html += `<button class="cell s-${u.status}" type="button" data-u="${u.i}" aria-label="${T.name}, apartamento ${u.num}, ${TYP[u.typ].name}, ${STATUS[u.status].toLowerCase()}">${u.num}</button>`;
      }
      if (k === 0) html += '<span></span>';
    });
  }
  grid.innerHTML = html;
  $$('.cell[data-u]', grid).forEach(c => (UNITS[+c.dataset.u].cell = c));
})();

grid.addEventListener('pointerover', e => { const c = e.target.closest('.cell[data-u]'); if (c && e.pointerType === 'mouse') setHover(UNITS[+c.dataset.u]); });
grid.addEventListener('pointerleave', () => setHover(null));
grid.addEventListener('click', e => { const c = e.target.closest('.cell[data-u]'); if (c) select(UNITS[+c.dataset.u]); });
typList.addEventListener('click', e => {
  const b = e.target.closest('.typ'); if (!b) return;
  const k = b.dataset.typ;
  state.typ.has(k) ? state.typ.delete(k) : state.typ.add(k);
  syncFilterUI();
});
$('#clearTyp').addEventListener('click', () => { state.typ.clear(); state.onlyFree = false; $('#onlyFree').checked = false; syncFilterUI(); });
$('#onlyFree').addEventListener('change', e => { state.onlyFree = e.target.checked; syncFilterUI(); });
const filterPill = $('#filterPill');
filterPill.addEventListener('click', () => { state.typ.clear(); state.onlyFree = false; $('#onlyFree').checked = false; syncFilterUI(); });
function syncFilterUI() {
  $$('.typ', typList).forEach(b => b.setAttribute('aria-pressed', state.typ.has(b.dataset.typ)));
  const active = state.typ.size > 0 || state.onlyFree;
  $('#clearTyp').hidden = !active;
  paint();
  updatePill();
}
function updatePill() {
  const active = state.typ.size > 0 || state.onlyFree;
  const show = active && isMobile() && openSheet !== panel;
  if (show) {
    const n = UNITS.filter(u => matches(u) && u.status === 'd').length;
    const lbl = state.typ.size === 1 ? TYP[[...state.typ][0]].short : state.typ.size > 1 ? `${state.typ.size} plantas` : 'Só disponíveis';
    filterPill.innerHTML = `${lbl} · ${n} livres <svg aria-hidden="true"><use href="#close"/></svg>`;
    filterPill.setAttribute('aria-label', `Filtro ativo: ${lbl}. Limpar filtro`);
  }
  filterPill.hidden = !show;
}

/* ---------- hover e clique na maquete ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let hoverQ = false, lastMouse = { x: 0, y: 0 };
const tip = $('#tip');
function pickAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(MESH.unit, false)[0];
  return hit ? INST_UNIT[hit.instanceId] : null;
}
function doHover() {
  hoverQ = false;
  const u = pickAt(lastMouse.x, lastMouse.y);
  setHover(u, true);
}
function setHover(u, from3d = false) {
  if (state.hover !== u) { state.hover = u; paint(); }
  canvas.classList.toggle('pointing', !!u && from3d);
  if (u && from3d) {
    const t = TYP[u.typ];
    tip.innerHTML = `<i style="--c:${STC[u.status]}"></i><b>Apto ${u.num}</b> · ${u.towerName}<br><span>${t.name} · ${t.area} m² · ${STATUS[u.status]}</span>`;
    const tw = tip.offsetWidth;
    const x = Math.min(lastMouse.x + 16, innerWidth - tw - 12);
    tip.style.transform = `translate(${x}px,${lastMouse.y + 18}px)`;
    tip.classList.add('on');
  } else tip.classList.remove('on');
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; tip.classList.remove('on'); });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || viewing) return;
  lastMouse = { x: e.clientX, y: e.clientY };
  if (e.buttons === 0) hoverQ = true; else tip.classList.remove('on');
});
canvas.addEventListener('pointerleave', () => { if (state.hover) setHover(null); tip.classList.remove('on'); });
canvas.addEventListener('pointerup', e => {
  if (!down) return;
  if (viewing) { down = null; return; }
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const quick = performance.now() - down.t < 600;
  down = null;
  if (moved > 7 || !quick) return;
  const u = pickAt(e.clientX, e.clientY);
  if (u) select(u);
  else {
    hideSpotCard();
    if (isMobile() && openSheet) closeSheet();
  }
});

/* ---------- folhas (painéis) ---------- */
const panel = $('#panel'), ficha = $('#ficha'), favs = $('#favs'), about = $('#about'), scrim = $('#scrim');
let openSheet = null, fichaOpen = false, popOpen = null;
function showScrim(on) { gsap.to(scrim, { autoAlpha: on ? 1 : 0, duration: D(0.4) }); }
function openSheetM(el) {
  if (openSheet && openSheet !== el) closeSheet(openSheet, true);
  openSheet = el;
  hideSpotCard();
  gsap.killTweensOf(el);
  gsap.set(el, { visibility: 'visible' });
  gsap.fromTo(el, { yPercent: 104 }, { yPercent: 0, duration: D(0.6), ease: 'expo.out' });
  showScrim(el === favs || el === about);
  if (el === ficha) fichaOpen = true;
  updatePill();
  requestAnimationFrame(() => syncOffset(0.7));
}
function closeSheet(el = openSheet, quick = false) {
  if (!el) return;
  if (isMobile()) {
    gsap.killTweensOf(el);
    gsap.to(el, { yPercent: 104, duration: D(quick ? 0.25 : 0.45), ease: 'power3.in', onComplete: () => gsap.set(el, { visibility: 'hidden' }) });
    if (openSheet === el) { openSheet = null; showScrim(false); }
  } else if (el === ficha) {
    gsap.to(el, { x: 40, autoAlpha: 0, duration: D(0.4), ease: 'power3.in' });
  } else {
    gsap.to(el, { y: -8, autoAlpha: 0, duration: D(0.25), ease: 'power2.in' });
    if (popOpen === el) popOpen = null;
  }
  if (el === ficha) {
    if (viewing) exitView(true, false);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    fichaOpen = false;
    if (state.sel) { state.sel = null; paint(); }
  }
  updatePill();
  if (!quick) syncOffset(0.7);
}
function openFicha() {
  if (isMobile()) { if (openSheet !== ficha) openSheetM(ficha); else syncOffset(0.5); return; }
  if (popOpen) closeSheet(popOpen, true);
  if (!fichaOpen) {
    gsap.killTweensOf(ficha);
    gsap.fromTo(ficha, { x: 48, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: D(0.7), ease: 'expo.out' });
    fichaOpen = true;
    syncOffset(0.9);
  } else {
    gsap.fromTo('#fichaBody', { autoAlpha: 0.2, y: 8 }, { autoAlpha: 1, y: 0, duration: D(0.45), ease: 'power3.out' });
  }
}
function openPop(el) {
  if (isMobile()) { openSheetM(el); return; }
  if (popOpen && popOpen !== el) closeSheet(popOpen, true);
  popOpen = el;
  gsap.killTweensOf(el);
  gsap.fromTo(el, { y: -8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: D(0.45), ease: 'expo.out' });
}
$$('[data-close]').forEach(b => b.addEventListener('click', () => closeSheet(b.closest('.sheet'))));
scrim.addEventListener('click', () => closeSheet());
document.addEventListener('pointerdown', e => {
  if (!popOpen || isMobile()) return;
  if (!popOpen.contains(e.target) && !e.target.closest('#favBtn,#brandBtn')) closeSheet(popOpen);
});
$('#unitsBtn').addEventListener('click', () => (openSheet === panel ? closeSheet(panel) : openSheetM(panel)));
$('#favBtn').addEventListener('click', () => (popOpen === favs || openSheet === favs ? closeSheet(favs) : (renderFavs(), openPop(favs))));
$('#brandBtn').addEventListener('click', () => (popOpen === about || openSheet === about ? closeSheet(about) : openPop(about)));

$$('.sheet-grab').forEach(g => {
  let y0 = null, el = null, dy = 0;
  g.addEventListener('pointerdown', e => { if (!isMobile()) return; el = g.closest('.sheet'); y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); gsap.set(el, { y: dy }); });
  const end = () => {
    if (y0 === null) return; y0 = null;
    if (dy > 70) { gsap.set(el, { y: 0, yPercent: (dy / el.offsetHeight) * 100 }); closeSheet(el); }
    else gsap.to(el, { y: 0, duration: D(0.35), ease: 'power3.out' });
  };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
});

/* ---------- ficha da unidade ---------- */
const fichaBody = $('#fichaBody');
function floorName(f) { return f === 1 ? 'Térreo' : f === 14 ? '14º e 15º' : f + 'º'; }
function select(u, fly = true) {
  if (viewing) exitView(false);
  state.sel = u; paint();
  try { history.replaceState(null, '', '#' + u.id); } catch (e) {}
  renderFicha(u);
  openFicha();
  if (fly) frameUnit(u);
  if (isMobile() && openSheet === panel) closeSheet(panel, true);
}
function waText(u) {
  const t = TYP[u.typ];
  return `Olá! Vi o tour 3D do Heliora e tenho interesse no apto ${u.num} da ${u.towerName} (${t.name}, ${t.area} m²). Pode me enviar valores e condições?`;
}
const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
function sunMini(f, h) {
  const q = { 1: [29, 29], 2: [15, 29], 3: [15, 15], 4: [29, 15] }[f];
  const t = ((h - 6) / 12) * Math.PI;
  const sx = 29 + Math.cos(t) * 24, sy = 29 - Math.sin(t) * 24;
  return `<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="2 3"/><rect x="15" y="15" width="28" height="28" rx="2" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)"/><rect x="${q[0]}" y="${q[1]}" width="14" height="14" rx="1.5" fill="#f2a65a"/><path d="M29 15v28M15 29h28" stroke="rgba(255,255,255,.35)"/><text x="29" y="10.5" text-anchor="middle" font-size="7" font-weight="600" fill="#eef1f6" font-family="Switzer,sans-serif">N</text><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4" fill="#ffd3a1"/></svg>`;
}
function renderFicha(u) {
  const t = TYP[u.typ], f = FACE[u.final];
  const fav = state.favs.has(u.id);
  const below = UMAP[`${u.tower}-${u.floor - 1}-${u.final}`], above = UMAP[`${u.tower}-${u.floor + 1}-${u.final}`];
  const northDown = u.final >= 3;
  fichaBody.innerHTML = `
    <p class="f-tw">${u.towerName} · final 0${u.final}</p>
    <div class="f-head"><h2>Apto ${u.num}</h2><span class="chip" style="--c:${STC[u.status]}"><i></i>${STATUS[u.status]}</span></div>
    <p class="f-typ">${t.name}<small>${t.desc}</small></p>
    ${galHTML(photoList(u.typ), t.name)}
    <div class="plan"><span class="plan-n" aria-label="Norte ${northDown ? 'para baixo' : 'para cima'}"><svg viewBox="0 0 20 20" style="transform:rotate(${northDown ? 180 : 0}deg)"><path d="M10 2l4 10h-8z" fill="#c7774f"/><path d="M10 18l-4-6h8z" fill="#9aa3b5"/></svg><b>N</b></span>${planSVG(u)}</div>
    <dl class="stats">
      <div><dt>Área privativa</dt><dd>${t.area} <small>m²</small></dd></div>
      <div><dt>${t.s > 1 ? 'Suítes' : 'Suíte'}</dt><dd>${t.s}</dd></div>
      <div><dt>Vagas</dt><dd>${t.vagas}</dd></div>
      <div><dt>Andar</dt><dd>${floorName(u.floor)}</dd></div>
      <div><dt>Face</dt><dd class="sm">${f.face}</dd></div>
      <div><dt>Sol</dt><dd class="sm">${f.sol}</dd></div>
    </dl>
    <div class="f-more">
      <button type="button" data-view><svg aria-hidden="true"><use href="#eye"/></svg>Ver a vista daqui</button>
      <button type="button" data-share><svg aria-hidden="true"><use href="#share"/></svg>Compartilhar</button>
    </div>
    <div class="sunrow">${sunMini(u.final, f.h)}<div><b>Sol da ${f.sol.toLowerCase()}</b><p>${f.txt}</p><button type="button" data-sunh="${f.h}">Ver a fachada às ${Math.floor(f.h)}h${f.h % 1 ? '30' : ''}<svg aria-hidden="true"><use href="#arrow"/></svg></button></div></div>
    <div class="sunbar" id="sunbar" aria-live="polite"><div class="sb-head"><b>Sol direto na fachada</b><span class="sb-tot">calculando…</span></div><div class="sb-track"></div><div class="sb-ticks"><span>6h</span><span>9h</span><span>12h</span><span>15h</span><span>18h</span></div><p>Simulado na maquete, contando a sombra dos prédios vizinhos e da outra torre.</p></div>
    <div class="f-act">
      <button class="fav-btn" type="button" data-fav aria-pressed="${fav}"><svg aria-hidden="true"><use href="#heart"/></svg><span>${fav ? 'Favoritada' : 'Favoritar'}</span></button>
      <a class="wa-btn" href="${waLink(waText(u))}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#wa"/></svg>Falar sobre o ${u.num}</a>
    </div>
    <div class="f-nav">
      <button class="prev" type="button" data-go="${below ? below.i : ''}" ${below ? '' : 'disabled'}><svg aria-hidden="true"><use href="#arrow"/></svg>${below ? 'Apto ' + below.num : 'Andar abaixo'}</button>
      <button class="next" type="button" data-go="${above ? above.i : ''}" ${above ? '' : 'disabled'}>${above ? 'Apto ' + above.num : 'Andar acima'}<svg aria-hidden="true"><use href="#arrow"/></svg></button>
    </div>
    <p class="f-note">Dados de demonstração. Áreas, status e plantas são fictícios.</p>`;
  fichaBody.scrollTop = 0;
  initGal(fichaBody.querySelector('.gal'), photoList(u.typ));
  setTimeout(() => fillSunbar(u), 60);
}
fichaBody.addEventListener('click', e => {
  if (e.target.closest('[data-view]') && state.sel) { enterView(state.sel); return; }
  if (e.target.closest('[data-share]') && state.sel) { shareUnit(state.sel); return; }
  const s = e.target.closest('[data-sunh]');
  if (s) { tweenHour(+s.dataset.sunh); if (state.sel) frameUnit(state.sel); return; }
  const fv = e.target.closest('[data-fav]');
  if (fv && state.sel) {
    toggleFav(state.sel);
    const on = state.favs.has(state.sel.id);
    fv.setAttribute('aria-pressed', on); fv.querySelector('span').textContent = on ? 'Favoritada' : 'Favoritar';
    if (on && !RM) { fv.classList.add('pop'); setTimeout(() => fv.classList.remove('pop'), 260); }
    return;
  }
  const g = e.target.closest('[data-go]');
  if (g && g.dataset.go !== '') select(UNITS[+g.dataset.go]);
});

/* ---------- galeria e lightbox ---------- */
function galHTML(list, name) {
  return `<div class="gal" role="region" aria-roledescription="carrossel" aria-label="Fotos: ${name}">
    <div class="gal-track" tabindex="0">${list.map((p, i) => `<figure class="gal-slide"><button class="gal-open" type="button" data-i="${i}" aria-label="Ampliar a foto ${i + 1} de ${list.length}: ${p.cap}"><img src="img/${p.f}-p.webp" srcset="img/${p.f}-p.webp 480w, img/${p.f}.webp 1600w" sizes="(max-width: 899px) 92vw, 360px" alt="${p.cap}" width="480" height="320" ${i ? 'loading="lazy"' : ''} decoding="async"></button></figure>`).join('')}</div>
    <button class="gal-nav prev" type="button" aria-label="Foto anterior"><svg aria-hidden="true"><use href="#arrow"/></svg></button>
    <button class="gal-nav next" type="button" aria-label="Próxima foto"><svg aria-hidden="true"><use href="#arrow"/></svg></button>
    <div class="gal-foot"><span class="gal-cap">${list[0].cap}</span><span class="gal-dots">${list.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span></div>
  </div>`;
}
function initGal(g, list) {
  if (!g) return;
  const tr = g.querySelector('.gal-track'), cap = g.querySelector('.gal-cap'), dots = [...g.querySelectorAll('.gal-dots i')];
  const prev = g.querySelector('.prev'), next = g.querySelector('.next');
  let idx = 0, drag = null, moved = false;
  const go = i => { i = Math.max(0, Math.min(list.length - 1, i)); tr.scrollTo({ left: i * tr.clientWidth, behavior: RM ? 'auto' : 'smooth' }); };
  const sync = () => {
    const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
    if (i === idx && cap.textContent) { prev.disabled = i === 0; next.disabled = i === list.length - 1; return; }
    idx = i; cap.textContent = list[i].cap;
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    prev.disabled = i === 0; next.disabled = i === list.length - 1;
  };
  sync();
  tr.addEventListener('scroll', sync, { passive: true });
  prev.addEventListener('click', () => go(idx - 1));
  next.addEventListener('click', () => go(idx + 1));
  tr.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); } });
  tr.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, l: tr.scrollLeft, id: e.pointerId }; moved = false;
  });
  tr.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) > 5) { moved = true; tr.classList.add('dragging'); tr.setPointerCapture(drag.id); }
    if (moved) tr.scrollLeft = drag.l - dx;
  });
  tr.addEventListener('pointerup', e => {
    if (!drag) return;
    if (!moved) { drag = null; return; }
    const dx = e.clientX - drag.x; drag = null;
    tr.classList.remove('dragging');
    const base = Math.round((tr.scrollLeft + dx) / tr.clientWidth);
    go(Math.abs(dx) > 40 ? base + (dx < 0 ? 1 : -1) : Math.round(tr.scrollLeft / tr.clientWidth));
  });
  tr.addEventListener('click', e => {
    const b = e.target.closest('.gal-open'); if (!b) return;
    if (moved) { moved = false; e.preventDefault(); return; }
    openLb(list, +b.dataset.i, b);
  });
}
const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbN = $('#lbN');
let lbList = [], lbI = 0, lbFrom = null;
function lbShow(i, dir = 0) {
  lbI = (i + lbList.length) % lbList.length;
  const p = lbList[lbI];
  lbCap.textContent = p.cap;
  lbN.textContent = lbList.length > 1 ? `${lbI + 1} / ${lbList.length}` : '';
  $$('.lb-nav', lb).forEach(b => (b.hidden = lbList.length < 2));
  const src = `img/${p.f}.webp`;
  if (lbImg.getAttribute('src') === src) return;
  gsap.killTweensOf(lbImg);
  gsap.set(lbImg, { autoAlpha: 0, x: RM ? 0 : dir * 24 });
  lbImg.onload = () => gsap.to(lbImg, { autoAlpha: 1, x: 0, duration: D(0.45), ease: 'power3.out' });
  lbImg.alt = p.cap;
  lbImg.src = src;
  if (lbImg.complete && lbImg.naturalWidth) lbImg.onload();
}
function openLb(list, i, from) {
  lbList = list; lbFrom = from || document.activeElement;
  lbImg.removeAttribute('src');
  lb.hidden = false;
  gsap.fromTo(lb, { autoAlpha: 0 }, { autoAlpha: 1, duration: D(0.35), ease: 'power2.out' });
  if (!RM) gsap.fromTo('.lb-fig', { scale: 0.96 }, { scale: 1, duration: 0.6, ease: 'expo.out' });
  lbShow(i);
  setTimeout(() => $('.lb-x', lb).focus({ preventScroll: true }), 30);
}
function closeLb() {
  gsap.to(lb, { autoAlpha: 0, duration: D(0.25), ease: 'power2.in', onComplete: () => { lb.hidden = true; lbFrom && lbFrom.focus && lbFrom.focus({ preventScroll: true }); } });
}
$('.lb-x', lb).addEventListener('click', closeLb);
$('.lb-nav.prev', lb).addEventListener('click', () => lbShow(lbI - 1, -1));
$('.lb-nav.next', lb).addEventListener('click', () => lbShow(lbI + 1, 1));
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) closeLb(); });
lb.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') lbShow(lbI - 1, -1);
  if (e.key === 'ArrowRight') lbShow(lbI + 1, 1);
  if (e.key === 'Tab') { const f = $$('button:not([hidden])', lb); const a = f.indexOf(document.activeElement); if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
let lbT = null;
lb.addEventListener('touchstart', e => { lbT = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
lb.addEventListener('touchend', e => {
  if (!lbT) return;
  const t = e.changedTouches[0], dx = t.clientX - lbT.x, dy = t.clientY - lbT.y; lbT = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && lbList.length > 1) lbShow(lbI + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeLb();
});

/* ---------- plantas em SVG ---------- */
const PL = {
  loft: { h: 84, rooms: [['Cozinha', 6, 6, 36, 22, 'w'], ['Banho', 42, 6, 20, 22, 'w'], ['Home office', 62, 6, 52, 22], ['Estar e jantar', 6, 28, 58, 34], ['Suíte', 64, 28, 50, 34]], bal: [6, 62, 58, 14, 'Varanda'] },
  d2: { h: 84, rooms: [['Cozinha', 6, 6, 30, 22, 'w'], ['Serviço', 36, 6, 16, 22, 'w'], ['Banho', 52, 6, 18, 22, 'w'], ['Banho', 70, 6, 18, 22, 'w'], ['Hall', 88, 6, 26, 22], ['Estar e jantar', 6, 28, 46, 34], ['Suíte', 52, 28, 31, 34], ['Suíte', 83, 28, 31, 34]], bal: [6, 62, 77, 14, 'Varanda'] },
  d3: { h: 84, rooms: [['Cozinha', 6, 6, 26, 20, 'w'], ['Serviço', 32, 6, 14, 20, 'w'], ['Banho', 46, 6, 16, 20, 'w'], ['Banho', 62, 6, 16, 20, 'w'], ['Banho', 78, 6, 16, 20, 'w'], ['Closet', 94, 6, 20, 20], ['Estar e jantar', 6, 26, 40, 36], ['Suíte', 46, 26, 22, 36], ['Suíte', 68, 26, 22, 36], ['Suíte master', 90, 26, 24, 36]], bal: [6, 62, 62, 14, 'Varanda gourmet'], grill: true },
  gar: { h: 108, rooms: [['Cozinha', 6, 6, 30, 22, 'w'], ['Serviço', 36, 6, 16, 22, 'w'], ['Banho', 52, 6, 18, 22, 'w'], ['Banho', 70, 6, 18, 22, 'w'], ['Lavabo', 88, 6, 26, 22, 'w'], ['Estar e jantar', 6, 28, 46, 34], ['Suíte', 52, 28, 31, 34], ['Suíte', 83, 28, 31, 34]], bal: [6, 62, 108, 12, 'Varanda coberta'], yard: true },
  c3: {
    h: 176, lv: [
      [['Cozinha', 6, 6, 30, 20, 'w'], ['Serviço', 36, 6, 14, 20, 'w'], ['Banho', 50, 6, 16, 20, 'w'], ['Banho', 66, 6, 16, 20, 'w'], ['Banho', 82, 6, 14, 20, 'w'], ['Escada', 96, 6, 18, 20], ['Estar e jantar', 6, 26, 46, 36], ['Suíte', 52, 26, 20, 36], ['Suíte', 72, 26, 20, 36], ['Suíte', 92, 26, 22, 36]],
      [['Terraço', 6, 6, 48, 56, 't'], ['Sala gourmet', 54, 6, 42, 34], ['Escada', 96, 6, 18, 20], ['Lavabo', 96, 26, 18, 14, 'w'], ['Terraço', 54, 40, 60, 22, 't']],
    ], bal: [6, 62, 66, 14, 'Varanda'],
  },
  c4: {
    h: 176, lv: [
      [['Cozinha', 6, 6, 28, 20, 'w'], ['Serviço', 34, 6, 12, 20, 'w'], ['Banho', 46, 6, 14, 20, 'w'], ['Banho', 60, 6, 14, 20, 'w'], ['Banho', 74, 6, 14, 20, 'w'], ['Closet', 88, 6, 10, 20], ['Escada', 98, 6, 16, 20], ['Estar e jantar', 6, 26, 36, 36], ['Suíte', 42, 26, 18, 36], ['Suíte', 60, 26, 18, 36], ['Suíte', 78, 26, 16, 36], ['Suíte master', 94, 26, 20, 36]],
      [['Terraço', 6, 6, 48, 56, 't'], ['Piscina', 12, 12, 20, 44, 'p'], ['Sala gourmet', 54, 6, 44, 34], ['Escada', 98, 6, 16, 20], ['Lavabo', 98, 26, 16, 14, 'w'], ['Terraço', 54, 40, 60, 22, 't']],
    ], bal: [6, 62, 72, 14, 'Varanda'],
  },
};
function rLabel(l, x, y, w, h, k) {
  let fs = w < 17 ? 3.1 : 3.8;
  const est = l.length * fs * 0.54;
  const col = k === 't' ? '#8a5530' : k === 'p' ? '#1d5f7e' : '#1b2230';
  if (est > w - 2 && l.includes(' ')) {
    const [a, ...b] = l.split(' ');
    const lines = [a, b.join(' ')];
    if (Math.max(...lines.map(s => s.length)) * fs * 0.54 > w - 2) fs *= 0.86;
    return `<text x="${x + w / 2}" y="${y + h / 2 - fs * 0.25}" font-size="${fs.toFixed(2)}" text-anchor="middle" fill="${col}"><tspan x="${x + w / 2}">${lines[0]}</tspan><tspan x="${x + w / 2}" dy="${(fs * 1.15).toFixed(2)}">${lines[1]}</tspan></text>`;
  }
  if (est > w - 2) fs = Math.max(2.4, (w - 2) / (l.length * 0.54));
  return `<text x="${x + w / 2}" y="${y + h / 2 + fs * 0.35}" font-size="${fs.toFixed(2)}" text-anchor="middle" fill="${col}">${l}</text>`;
}
function roomsSVG(list, oy, mir) {
  return list.map(([l, x, y, w, h, k]) => {
    if (mir) x = 120 - x - w;
    y += oy;
    const fill = k === 'w' ? '#e2e9f2' : k === 't' ? 'url(#hatch)' : k === 'p' ? '#9fd3ee' : '#ffffff';
    const stroke = k === 'p' ? '#5fa9cf' : '#1b2230';
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width=".6"/>${rLabel(l, x, y, w, h, k)}`;
  }).join('');
}
function balSVG(b, oy, mir, grill) {
  let [x, y, w, h, l] = b; if (mir) x = 120 - x - w; y += oy;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hatch)" stroke="#1b2230" stroke-width=".6"/><path d="M${x} ${y + h - 0.8}h${w}" stroke="#c7774f" stroke-width="1"/>`;
  if (grill) s += `<rect x="${mir ? x + 2 : x + w - 12}" y="${y + 2}" width="10" height="4" fill="#fff" stroke="#1b2230" stroke-width=".5"/>`;
  return s + rLabel(l, x, y, w, h, 't');
}
function shell(oy) { return `<rect x="6" y="${6 + oy}" width="108" height="56" fill="none" stroke="#1b2230" stroke-width="1.8"/><path d="M8 ${62 + oy}h104" stroke="#8bbbe0" stroke-width="1.3" stroke-dasharray="16 3"/>`; }
function planSVG(u) {
  const p = PL[u.typ];
  const mir = u.final === 2 || u.final === 4;
  const defs = `<defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#fbf1e6"/><path d="M0 0v3" stroke="#ecc8a4" stroke-width="1"/></pattern></defs>`;
  let body = '';
  if (p.lv) {
    const cap = (y, s) => `<text x="6" y="${y}" font-size="3.6" fill="#5b6474">${s}</text>`;
    body += cap(5.5, 'Pavimento inferior') + roomsSVG(p.lv[0], 6, mir) + balSVG(p.bal, 6, mir) + shell(6);
    body += cap(97, 'Pavimento superior') + roomsSVG(p.lv[1], 98, mir) + `<rect x="6" y="104" width="108" height="56" fill="none" stroke="#1b2230" stroke-width="1.8"/>`;
  } else {
    body += roomsSVG(p.rooms, 0, mir) + balSVG(p.bal, 0, mir, p.grill) + shell(0);
    if (p.yard) {
      body += `<rect x="3" y="75" width="114" height="30" rx="1" fill="#e4ecdf" stroke="#7d9a72" stroke-width=".6" stroke-dasharray="2 1.5"/>`;
      for (const [cx, cy, r] of [[14, 90, 6], [104, 88, 7], [88, 97, 4.5]]) body += `<circle cx="${mir ? 120 - cx : cx}" cy="${cy}" r="${r}" fill="#b9cfae" stroke="#7d9a72" stroke-width=".5"/>`;
      body += rLabel('Quintal privativo · 58 m²', 30, 80, 60, 20, 'g');
    }
  }
  return `<svg viewBox="0 0 120 ${p.h}" role="img" aria-label="Planta baixa: ${TYP[u.typ].name}" font-family="Switzer, system-ui, sans-serif">${defs}${body}</svg>`;
}

/* ---------- horas de sol por unidade ---------- */
const sunCache = {};
const BLOCK = () => ['massa', ...BK, 'casa', 'slab', 'wall', 'unit', 'fin', 'crown', 'lobby', 'glass'].map(k => MESH[k]).filter(Boolean);
const sray = new THREE.Raycaster();
function sunSamples(u) {
  if (sunCache[u.id]) return sunCache[u.id];
  if (state.explode > 0.01) return null;
  const T = TOWERS.find(t => t.id === u.tower);
  const y = u.c[1] + (u.floor === 14 ? 0 : 0);
  const faces = [
    { n: new THREE.Vector3(0, 0, u.sz), o: new THREE.Vector3(u.c[0], y, T.cz + u.sz * (Dp / 2 + 0.35)) },
    { n: new THREE.Vector3(u.sx, 0, 0), o: new THREE.Vector3(T.cx + u.sx * (W / 2 + 0.7), y, u.c[2]) },
  ];
  const objs = BLOCK(), out = [];
  for (let h = 6; h <= 18.001; h += 0.25) {
    const d = sunDirAt(h);
    let lit = false;
    if (h > 6.2 && h < 17.8) for (const f of faces) {
      if (f.n.dot(d) < 0.08) continue;
      sray.set(f.o, d); sray.far = 450;
      if (!sray.intersectObjects(objs, false).length) { lit = true; break; }
    }
    out.push(lit);
  }
  return (sunCache[u.id] = out);
}
function fillSunbar(u) {
  const el = $('#sunbar'); if (!el || state.sel !== u) return;
  const sm = sunSamples(u);
  if (!sm) { el.querySelector('.sb-tot').textContent = 'feche o modo explodir para calcular'; return; }
  const q = sm.filter(Boolean).length * 0.25;
  const hh = Math.floor(q), mm = Math.round((q - hh) * 60);
  el.querySelector('.sb-tot').textContent = q ? `≈ ${hh}h${mm ? String(mm).padStart(2, '0') : ''} por dia` : 'sem sol direto';
  el.querySelector('.sb-track').innerHTML = sm.slice(0, -1).map(v => `<i class="${v ? 'on' : ''}"></i>`).join('');
}

/* ---------- link e compartilhar ---------- */
const toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
let toastT = null;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); }
async function shareUnit(u) {
  const url = location.origin + location.pathname + '#' + u.id;
  const t = TYP[u.typ];
  const data = { title: `Heliora · apto ${u.num}`, text: `Apto ${u.num} da ${u.towerName}: ${t.name}, ${t.area} m². Veja no tour 3D:`, url };
  try { if (navigator.share && TOUCH) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Link da unidade copiado'); } catch (e) { prompt('Copie o link da unidade:', url); }
}

/* ---------- vista da janela ---------- */
let viewing = null, look = null, savedView = null;
const viewBar = document.createElement('div'); viewBar.className = 'viewbar'; viewBar.hidden = true;
viewBar.innerHTML = `<div class="vb-tx"><b></b><small>${TOUCH ? 'Arraste para olhar em volta' : 'Arraste para olhar em volta'}</small></div><button type="button" class="vb-x">Sair da vista</button>`;
document.body.appendChild(viewBar);
viewBar.querySelector('.vb-x').addEventListener('click', () => exitView(true));
function viewTarget() { const { pos, yaw, pitch } = look; return pos.clone().add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(40)); }
function applyLook() { controls.target.copy(viewTarget()); camera.position.copy(look.pos); camera.lookAt(controls.target); invalidate(); }
function enterView(u) {
  if (state.explode > 0.01 || state.mode !== 'maquete') setMode('maquete');
  const T = TOWERS.find(t => t.id === u.tower);
  savedView = { fov: camera.fov };
  const pos = new THREE.Vector3(u.c[0] + u.sx * 1.5, u.c[1] + 0.25, T.cz + u.sz * (Dp / 2 + 0.9));
  const yaw0 = Math.atan2(u.sx * 0.35, u.sz);
  viewing = u;
  look = { pos, yaw: yaw0, pitch: Math.max(-Math.asin(Math.min(0.6, Math.max(0.02, (pos.y - 0.6) / 40))), u.floor <= 2 ? -0.02 : -0.14), yaw0 };
  hideSpotCard(); tip.classList.remove('on');
  controls.enabled = false;
  Object.assign(controls, { minDistance: 1, minPolarAngle: 0.05, maxPolarAngle: Math.PI * 0.62 });
  halos.forEach(h => (h.visible = false));
  const from = { fov: camera.fov };
  const to = viewTarget();
  const t0 = controls.target.clone(), p0 = camera.position.clone();
  const o = { p: 0 };
  if (flyTween) flyTween.kill();
  flyTween = gsap.to(o, { p: 1, duration: D(1.8), ease: 'power3.inOut', onUpdate: () => {
    camera.position.lerpVectors(p0, pos, o.p); controls.target.lerpVectors(t0, to, o.p);
    camera.fov = from.fov + (58 - from.fov) * o.p; camera.updateProjectionMatrix();
    camera.lookAt(controls.target); invalidate();
  }, onComplete: () => { flyTween = null; applyLook(); } });
  viewBar.querySelector('b').textContent = `Vista do ${u.num} · ${floorName(u.floor)} andar`.replace('Térreo andar', 'térreo').replace('14º e 15º andar', 'cobertura');
  viewBar.hidden = false; gsap.fromTo(viewBar, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: D(0.5), delay: D(0.6) });
  document.body.classList.add('is-view');
  if (isMobile() && openSheet) gsap.to(openSheet, { yPercent: 104, duration: D(0.45), ease: 'power3.in' });
  gsap.to(vo, { x: 0, y: 0, duration: D(1.2), ease: 'power3.inOut', onUpdate: applyOffset });
}
function exitView(back = true, reopen = true) {
  if (!viewing) return;
  const u = viewing; viewing = null; look = null;
  document.body.classList.remove('is-view');
  gsap.to(viewBar, { autoAlpha: 0, duration: D(0.25), onComplete: () => (viewBar.hidden = true) });
  Object.assign(controls, { minDistance: 22, minPolarAngle: 0.12, maxPolarAngle: Math.PI * 0.468 });
  const o = { f: camera.fov };
  gsap.to(o, { f: savedView ? savedView.fov : 34, duration: D(1.2), ease: 'power2.inOut', onUpdate: () => { camera.fov = o.f; camera.updateProjectionMatrix(); invalidate(); } });
  syncHalo();
  if (isMobile() && openSheet && reopen) gsap.to(openSheet, { yPercent: 0, duration: D(0.6), ease: 'expo.out' });
  if (back) frameUnit(u, 1.6); else controls.enabled = true;
  if (reopen) syncOffset(0.9);
}
let lookDrag = null;
canvas.addEventListener('pointerdown', e => { if (!viewing || flyTween) return; lookDrag = { x: e.clientX, y: e.clientY, yaw: look.yaw, pitch: look.pitch }; canvas.setPointerCapture(e.pointerId); }, true);
canvas.addEventListener('pointermove', e => {
  if (!viewing || !lookDrag) return;
  const k = 0.0042 * (58 / 58);
  look.yaw = lookDrag.yaw - (e.clientX - lookDrag.x) * k;
  look.yaw = Math.max(look.yaw0 - 1.45, Math.min(look.yaw0 + 1.45, look.yaw));
  const minP = -Math.asin(Math.min(0.6, Math.max(0.02, (look.pos.y - 0.6) / 40)));
  look.pitch = Math.max(minP, Math.min(0.35, lookDrag.pitch + (e.clientY - lookDrag.y) * k));
  applyLook();
}, true);
const endLook = () => (lookDrag = null);
canvas.addEventListener('pointerup', endLook, true); canvas.addEventListener('pointercancel', endLook, true);

/* ---------- tour guiado ---------- */
let tourRun = 0;
const playBtn = $('#playBtn');
const wait = (ms, id) => new Promise(r => setTimeout(() => r(id === tourRun), ms));
function stopTour() { if (!tourRun) return; tourRun = 0; playBtn.classList.remove('on'); playBtn.setAttribute('aria-pressed', 'false'); document.body.classList.remove('is-tour'); }
async function runTour() {
  const id = ++tourRun;
  playBtn.classList.add('on'); playBtn.setAttribute('aria-pressed', 'true'); document.body.classList.add('is-tour');
  if (!onb.hidden) onbClose();
  if (viewing) exitView(false);
  if (fichaOpen) closeSheet(ficha);
  if (isMobile() && openSheet) closeSheet(openSheet, true);
  const orbit = (deg, dur) => {
    const off = camera.position.clone().sub(controls.target);
    const sp = new THREE.Spherical().setFromVector3(off); sp.theta += deg * Math.PI / 180;
    fly({ target: controls.target.clone(), pos: new THREE.Vector3().setFromSpherical(sp).add(controls.target) }, dur);
  };
  while (id === tourRun) {
    setMode('maquete'); tweenHour(8, 2);
    if (!await wait(2200, id)) return;
    orbit(-70, 7); if (!await wait(7200, id)) return;
    setMode('lazer'); if (!await wait(2600, id)) return;
    for (const i of [0, 5, 6]) { openSpot(i); if (!await wait(3600, id)) return; }
    hideSpotCard();
    setMode('explodir'); if (!await wait(4200, id)) return;
    setMode('maquete'); tweenHour(17.6, 3); if (!await wait(3600, id)) return;
    const u = UNITS.find(x => x.floor === 14 && x.status === 'd') || UNITS[UNITS.length - 1];
    select(u); if (!await wait(2600, id)) return;
    tweenHour(20.5, 3); if (!await wait(3200, id)) return;
    enterView(u); if (!await wait(2400, id)) return;
    const o = { y: look.yaw };
    gsap.to(o, { y: look.yaw0 + 1.1, duration: 6, ease: 'sine.inOut', onUpdate: () => { if (look) { look.yaw = o.y; applyLook(); } } });
    if (!await wait(6400, id)) return;
    exitView(false); closeSheet(ficha);
    tweenHour(9, 2.5); fly(homeView(), 2.4);
    if (!await wait(3000, id)) return;
  }
}
playBtn.addEventListener('click', () => (tourRun ? stopTour() : runTour()));
['pointerdown', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, e => { if (tourRun && !(e.target.closest && e.target.closest('#playBtn'))) stopTour(); }, { capture: true, passive: true }));

/* ---------- favoritos ---------- */
const favCount = $('#favCount'), favBtn = $('#favBtn'), favList = $('#favList');
function saveFavs() { try { localStorage.setItem('heliora:favs', JSON.stringify([...state.favs])); } catch (e) {} }
function toggleFav(u) {
  state.favs.has(u.id) ? state.favs.delete(u.id) : state.favs.add(u.id);
  saveFavs(); syncFavs(true); paint();
}
function tableText() {
  const list = UNITS.filter(u => state.favs.has(u.id));
  if (!list.length) return 'Olá! Vi o tour 3D do Heliora e quero receber a tabela de preços.';
  return 'Olá! Vi o tour 3D do Heliora e quero a tabela de preços destas unidades:\n' + list.map(u => `• ${u.towerName}, apto ${u.num}: ${TYP[u.typ].name} (${TYP[u.typ].area} m²)`).join('\n');
}
function syncFavs(bump = false) {
  const n = state.favs.size;
  favCount.textContent = n;
  favBtn.classList.toggle('has', n > 0);
  favBtn.setAttribute('aria-label', `Favoritas: ${n} ${n === 1 ? 'unidade' : 'unidades'}`);
  const href = waLink(tableText());
  $('#tableBtn').href = href; $('#tableBtn2').href = href;
  $('#tableBtn2 span').textContent = n ? `Quero a tabela das ${n}` : 'Quero a tabela';
  if (n === 1) $('#tableBtn2 span').textContent = 'Quero a tabela desta unidade';
  if (bump && !RM) gsap.fromTo(favCount, { scale: 1.5 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  if (popOpen === favs || openSheet === favs) renderFavs();
}
function renderFavs() {
  const list = UNITS.filter(u => state.favs.has(u.id));
  favList.innerHTML = list.length ? list.map(u => `<li><button class="fl-open" type="button" data-u="${u.i}"><b>Apto ${u.num} · ${u.towerName}</b><small>${TYP[u.typ].name} · ${TYP[u.typ].area} m² · ${STATUS[u.status]}</small></button><button class="fl-x" type="button" data-rm="${u.i}" aria-label="Tirar o apto ${u.num} das favoritas"><svg><use href="#close"/></svg></button></li>`).join('')
    : `<li class="fav-empty">Nenhuma ainda. Abra uma unidade e toque no coração para guardar aqui.</li>`;
}
favList.addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]');
  if (rm) { const u = UNITS[+rm.dataset.rm]; toggleFav(u); if (state.sel === u) renderFicha(u); return; }
  const op = e.target.closest('[data-u]');
  if (op) { closeSheet(favs, true); select(UNITS[+op.dataset.u]); }
});
syncFavs();

/* ---------- modos ---------- */
const modeBtns = $$('.mode'), ink = $('.mode-ink');
function moveInk(dur = 0.5) {
  const b = modeBtns.find(x => x.dataset.mode === state.mode);
  gsap.to(ink, { x: b.offsetLeft, width: b.offsetWidth, duration: D(dur), ease: 'expo.out' });
}
function explodeTo(v) {
  gsap.killTweensOf(state, 'explode');
  gsap.to(state, { explode: v, duration: D(1.5), ease: 'expo.inOut', onUpdate: () => { layout(); invalidate(); } });
}
function setMode(m) {
  if (m === state.mode && m === 'explodir') m = 'maquete';
  state.mode = m;
  modeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  moveInk();
  hideSpotCard();
  if (m === 'explodir') { explodeTo(1); showSpots(false); fly(explodeView(), 1.6); }
  else if (m === 'lazer') { explodeTo(0); if (fichaOpen) closeSheet(ficha); fly(lazerView(), 1.8); showSpots(true); }
  else { explodeTo(0); showSpots(false); fly(homeView(), 1.5); }
}
modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
const reset = () => { if (state.mode !== 'maquete') setMode('maquete'); else fly(homeView(), 1.4); };
$('#resetBtn').addEventListener('click', reset);
$('#resetBtnM').addEventListener('click', reset);
function zoomBy(k) {
  const off = camera.position.clone().sub(controls.target);
  const len = THREE.MathUtils.clamp(off.length() * k, controls.minDistance, controls.maxDistance);
  fly({ target: controls.target.clone(), pos: controls.target.clone().add(off.setLength(len)) }, 0.6);
}
$('#zoomIn').addEventListener('click', () => zoomBy(0.72));
$('#zoomOut').addEventListener('click', () => zoomBy(1.38));
$('#compass').addEventListener('click', () => {
  const off = camera.position.clone().sub(controls.target);
  const s = new THREE.Spherical().setFromVector3(off); s.theta = 0;
  fly({ target: controls.target.clone(), pos: new THREE.Vector3().setFromSpherical(s).add(controls.target) }, 1.1);
});

/* ---------- lazer ---------- */
const spotsEl = $('#hotspots'), spotCard = $('#spotCard');
let spotsOn = false, spotIdx = -1;
const spotEls = SPOTS.map((s, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'hs'; b.setAttribute('aria-label', s.t); b.tabIndex = -1;
  b.innerHTML = `<span class="hs-dot">${i + 1}</span><span class="hs-lbl">${s.t}</span>`;
  b.addEventListener('click', () => openSpot(i));
  spotsEl.appendChild(b);
  s.v = new THREE.Vector3(...s.p);
  return b;
});
const pv = new THREE.Vector3();
function placeSpots() {
  spotEls.forEach((el, i) => {
    pv.copy(SPOTS[i].v).project(camera);
    const vis = pv.z < 1 && Math.abs(pv.x) < 1.1 && Math.abs(pv.y) < 1.1;
    el.style.transform = `translate(${((pv.x + 1) / 2) * innerWidth}px,${((1 - pv.y) / 2) * innerHeight}px) translate(-50%,-50%)`;
    el.style.display = vis ? '' : 'none';
  });
}
function showSpots(on) {
  spotsOn = on || spotsOn;
  if (on) { placeSpots(); gsap.to(spotEls, { autoAlpha: 1, duration: D(0.5), delay: D(1.1), stagger: D(0.07), ease: 'power2.out' }); spotEls.forEach(b => (b.tabIndex = 0)); }
  else { gsap.killTweensOf(spotEls); gsap.to(spotEls, { autoAlpha: 0, duration: D(0.25), onComplete: () => (spotsOn = false) }); spotEls.forEach(b => (b.tabIndex = -1)); }
}
function openSpot(i) {
  spotIdx = i;
  const s = SPOTS[i];
  spotEls.forEach((b, k) => b.classList.toggle('on', k === i));
  spotCard.innerHTML = `<button class="sheet-x" type="button" aria-label="Fechar"><svg><use href="#close"/></svg></button><button class="spot-img" type="button" aria-label="Ampliar a foto: ${s.t}"><img src="img/${s.img}-p.webp" srcset="img/${s.img}-p.webp 480w, img/${s.img}.webp 1600w" sizes="290px" alt="${s.t}" width="480" height="320"></button><span class="n">${i + 1}</span><h3>${s.t}</h3><p>${s.d}</p><p class="m">${s.m}</p><div class="spot-nav"><button class="p" type="button"><svg aria-hidden="true"><use href="#arrow"/></svg>Anterior</button><button class="nx" type="button">Próximo<svg aria-hidden="true"><use href="#arrow"/></svg></button></div>`;
  spotCard.querySelector('.sheet-x').onclick = hideSpotCard;
  spotCard.querySelector('.spot-img').onclick = () => openLb([{ f: s.img, cap: s.t }], 0);
  spotCard.querySelector('.p').onclick = () => openSpot((i + SPOTS.length - 1) % SPOTS.length);
  spotCard.querySelector('.nx').onclick = () => openSpot((i + 1) % SPOTS.length);
  if (!isMobile()) { spotCard.style.left = ($('#panel').getBoundingClientRect().right + 16) + 'px'; spotCard.style.top = '96px'; }
  const wasHidden = spotCard.hidden;
  spotCard.hidden = false;
  if (wasHidden) gsap.fromTo(spotCard, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: D(0.5), ease: 'expo.out' });
  const cur = camera.position.clone().sub(controls.target);
  const dir = V(cur.x, 0, cur.z).normalize().multiplyScalar(0.8).add(V(0, 0.75, 0));
  fly(viewFrom(s.v.clone().setY(0), dir, isMobile() ? 135 : 96), 1.3);
}
function hideSpotCard() {
  if (spotCard.hidden) return;
  spotEls.forEach(b => b.classList.remove('on'));
  gsap.to(spotCard, { autoAlpha: 0, y: 8, duration: D(0.25), onComplete: () => { spotCard.hidden = true; } });
}

/* ---------- onboarding ---------- */
const ONB = [
  { t: 'Gire, aproxime, explore', p: TOUCH ? 'Arraste com um dedo para girar a maquete. Use dois dedos para aproximar ou mover.' : 'Arraste para girar a maquete. Use a roda do mouse para aproximar e o botão direito para mover.',
    a: `<svg viewBox="0 0 220 150"><g class="oa-rot"><path d="M92 112V52l18-10 18 10v60z" fill="#1e2532" stroke="#eef1f6" stroke-width="1.6"/><path d="M110 42v70M92 64l18 9 18-9M92 80l18 9 18-9M92 96l18 9 18-9" stroke="#eef1f6" stroke-opacity=".45" stroke-width="1.2" fill="none"/><path d="M110 42l-18 10M128 52l-18-10" stroke="#f2a65a" stroke-width="1.6"/></g><path d="M56 124c30 16 78 16 108 0" fill="none" stroke="#f2a65a" stroke-width="2" stroke-dasharray="3 4"/><path d="M160 118l6 6-8 3" fill="none" stroke="#f2a65a" stroke-width="2" stroke-linecap="round"/><g class="oa-hand"><circle cx="110" cy="132" r="8" fill="#eef1f6" fill-opacity=".14" stroke="#eef1f6" stroke-width="1.6"/><circle cx="110" cy="132" r="3" fill="#eef1f6"/></g></svg>` },
  { t: TOUCH ? 'Toque numa unidade' : 'Clique numa unidade', p: 'Na maquete ou no espelho de unidades. A ficha abre com planta, áreas, vagas e o sol que ela recebe.',
    a: `<svg viewBox="0 0 220 150">${Array.from({ length: 20 }, (_, i) => { const x = 58 + (i % 5) * 22, y = 26 + Math.floor(i / 5) * 24; const c = i === 12 ? '#f2a65a' : ['#9fcdf0', '#c6a6ee', '#5d6474', '#9fcdf0'][(i * 7) % 4]; return `<rect x="${x}" y="${y}" width="18" height="18" rx="4" fill="${c}" opacity="${i === 12 ? 1 : 0.55}"/>`; }).join('')}<circle class="oa-tap" cx="111" cy="83" r="12" fill="none" stroke="#fff" stroke-width="2"/><circle cx="111" cy="83" r="4" fill="#fff"/></svg>` },
  { t: 'Explodir e mover o sol', p: 'Separe os andares para ver cada pavimento e arraste a barra do sol: as sombras acompanham a hora do dia.',
    a: `<svg viewBox="0 0 220 150"><g fill="#1e2532" stroke="#eef1f6" stroke-width="1.4">${[0, 1, 2, 3].map(i => `<path class="oa-fl" style="--d:${(i - 1.5) * -9}" d="M70 ${104 - i * 22}l40-14 40 14-40 14z"/>`).join('')}</g><path d="M150 40a24 24 0 0 1 48 0" fill="none" stroke="#f2a65a" stroke-width="1.4" stroke-dasharray="2 3"/><circle cx="160" cy="24" r="7" fill="#f2a65a"/></svg>` },
];
const onb = $('#onb');
let onbI = 0;
function onbRender() {
  const s = ONB[onbI];
  $('#onbTitle').textContent = s.t; $('#onbText').textContent = s.p; $('#onbArt').innerHTML = s.a;
  $('#onbStep').textContent = `${onbI + 1} de ${ONB.length}`;
  $$('#onbDots i').forEach((d, k) => d.classList.toggle('on', k === onbI));
  $('#onbNext').textContent = onbI === ONB.length - 1 ? 'Começar' : 'Próximo';
  if (!RM) gsap.fromTo(['#onbArt svg', '.onb-tx'], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
}
function onbOpen() {
  onbI = 0; onb.hidden = false; onbRender();
  gsap.fromTo(onb, { autoAlpha: 0 }, { autoAlpha: 1, duration: D(0.4) });
  gsap.fromTo('.onb-card', { y: 30, scale: 0.97 }, { y: 0, scale: 1, duration: D(0.7), ease: 'expo.out' });
  setTimeout(() => $('#onbNext').focus({ preventScroll: true }), 50);
}
function onbClose() {
  try { localStorage.setItem('heliora:intro', '1'); } catch (e) {}
  gsap.to(onb, { autoAlpha: 0, duration: D(0.35), onComplete: () => { onb.hidden = true; } });
}
$('#onbNext').addEventListener('click', () => { if (onbI < ONB.length - 1) { onbI++; onbRender(); } else onbClose(); });
$('#onbSkip').addEventListener('click', onbClose);
$('#helpBtn').addEventListener('click', onbOpen);

/* ---------- teclado e redimensionamento ---------- */
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!lb.hidden) return closeLb();
  if (!onb.hidden) return onbClose();
  if (viewing) return exitView(true);
  if (popOpen) return closeSheet(popOpen);
  if (!spotCard.hidden) return hideSpotCard();
  if (openSheet) return closeSheet(openSheet);
  if (fichaOpen) return closeSheet(ficha);
});
let wasMobile = isMobile();
addEventListener('resize', () => {
  const m = isMobile();
  if (m !== wasMobile) {
    wasMobile = m;
    gsap.set([panel, ficha, favs, about], { clearProps: 'all' });
    openSheet = null; popOpen = null; fichaOpen = false; showScrim(false);
    if (state.sel) { state.sel = null; paint(); }
    updatePill();
  }
  resize(); syncOffset(0); moveInk(0);
});

/* ---------- abertura ---------- */
progress(90, 'Acendendo as luzes');
const hv = homeView();
const startDir = V(-0.25, 0.85, 1);
camera.position.copy(viewFrom(hv.target, startDir, fitDist(250)).pos);
controls.target.copy(hv.target);
paint();
renderer.compile(scene, camera);
Object.assign(vo, targetOffset()); applyOffset();
renderer.render(scene, camera);
progress(100, 'Pronto');
requestAnimationFrame(loop);
moveInk(0);

await sleep(RM ? 100 : 450);
const ld = $('#loader');
gsap.to(ld, { autoAlpha: 0, duration: D(0.8), ease: 'power2.inOut', onComplete: () => ld.remove() });
const uiEls = (isMobile() ? ['.top', '#dock', '.tools'] : ['.top', '#panel', '#dock', '.tools']).map(s => $(s));
if (!RM) gsap.fromTo(uiEls, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, delay: 0.35, ease: 'expo.out', clearProps: 'transform,opacity,visibility' });
if (isMobile()) gsap.set('#panel', { visibility: 'hidden', yPercent: 104 });
fly(hv, RM ? 0 : 2.4);
let introSeen = false;
try { introSeen = localStorage.getItem('heliora:intro') === '1'; } catch (e) {}
const deep = decodeURIComponent(location.hash.slice(1));
const deepU = UNITS.find(u => u.id === deep);
if (deepU) setTimeout(() => select(deepU), RM ? 100 : 2500);
else if (!introSeen) setTimeout(onbOpen, RM ? 200 : 2300);
addEventListener('hashchange', () => { const u = UNITS.find(x => x.id === decodeURIComponent(location.hash.slice(1))); if (u && u !== state.sel) select(u); });
