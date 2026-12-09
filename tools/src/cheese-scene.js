// La Dobrota — 3D bochník sýra (three.js). Čistá scéna bez ovládání:
// createCheeseScene(canvas) vrátí objekt s draw({yaw, pitch, wedge, zoom}), který vykreslí jeden snímek.
// Díry jsou opravdové prohlubně vyříznuté přímo v shaderu materiálu (viz withHoles níže).
import * as THREE from 'three';

export const REST = 0.2;    // vysunutí dílku v klidu
export const OPEN = 0.46;   // vysunutí po „ukrojení“
const DIST = 5.35;           // vzdálenost kamery (pevná)
export const WEDGE_AT = Math.PI / 2;
const TAU = Math.PI * 2;
const R = 1, H = 0.56, GAP = 0.86, BEVEL = 0.05;

// díry: t = úhel, r = vzdálenost od středu, y = výška na boku, s = poloměr
const TOP_HOLES = [
  { t: 3.4, r: 0.56, s: 0.13 }, { t: 4.5, r: 0.62, s: 0.095 }, { t: 5.45, r: 0.5, s: 0.12 },
  { t: 2.62, r: 0.68, s: 0.08 }, { t: 0.5, r: 0.64, s: 0.1 }, { t: 0.15, r: 0.26, s: 0.06 }, { t: 3.95, r: 0.2, s: 0.05 },
];
const WEDGE_TOP_HOLES = [{ t: WEDGE_AT + 0.15, r: 0.72, s: 0.07 }, { t: WEDGE_AT - 0.12, r: 0.42, s: 0.045 }];
const SIDE_HOLES = [
  { t: 2.5, y: 0.03, s: 0.085 }, { t: 3.15, y: -0.06, s: 0.06 }, { t: 3.7, y: 0.04, s: 0.11 }, { t: 4.4, y: -0.05, s: 0.075 },
  { t: 5.0, y: 0.05, s: 0.1 }, { t: 5.75, y: -0.04, s: 0.085 }, { t: 6.4, y: 0.04, s: 0.095 }, { t: 6.95, y: -0.05, s: 0.07 },
];
const WEDGE_SIDE_HOLES = [{ t: WEDGE_AT - 0.08, y: -0.02, s: 0.09 }];
const CUT_HOLES = [{ rr: 0.4, y: 0.04, s: 0.095 }, { rr: 0.72, y: -0.07, s: 0.065 }];

const TOP = new THREE.Color(0xf2b632), SIDE = new THREE.Color(0xd98a18);

// průřez bochníku se zaoblenými hranami: body [r, y] a jejich normály [nr, ny]
function profile() {
  const pts = [], K = 6;
  const push = (r, y, nr, ny) => pts.push([r, y, nr, ny]);
  push(0, H / 2, 0, 1); push(R - BEVEL, H / 2, 0, 1);
  for (let k = 1; k <= K; k++) { const a = Math.PI / 2 * (1 - k / K); push(R - BEVEL + BEVEL * Math.cos(a), H / 2 - BEVEL + BEVEL * Math.sin(a), Math.cos(a), Math.sin(a)); }
  push(R, -H / 2 + BEVEL, 1, 0);
  for (let k = 1; k <= K; k++) { const a = -Math.PI / 2 * (k / K); push(R - BEVEL + BEVEL * Math.cos(a), -H / 2 + BEVEL + BEVEL * Math.sin(a), Math.cos(a), Math.sin(a)); }
  push(0, -H / 2, 0, -1);
  return pts;
}

function orient(index, pos, nor) {
  // otočí trojúhelníky tak, aby mířily ven (podle normál vrcholů)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(pos, index[i] * 3); b.fromArray(pos, index[i + 1] * 3); c.fromArray(pos, index[i + 2] * 3);
    n.subVectors(b, a).cross(m.subVectors(c, a));
    m.fromArray(nor, index[i] * 3).add(a.fromArray(nor, index[i + 1] * 3)).add(b.fromArray(nor, index[i + 2] * 3));
    if (n.dot(m) < 0) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
  }
}

// kus sýra od úhlu a0 do a1: vnější plášť (kůra) a dvě řezné plochy (těsto)
function sector(a0, a1) {
  const prof = profile(), P = prof.length;
  const N = Math.max(8, Math.round(128 * (a1 - a0) / TAU));
  const pos = [], nor = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = a0 + (a1 - a0) * i / N, ca = Math.cos(a), sa = Math.sin(a);
    for (const [r, y, nr, ny] of prof) { pos.push(r * ca, y, r * sa); nor.push(nr * ca, ny, nr * sa); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < P - 1; j++) {
    const p = i * P + j, q = (i + 1) * P + j;
    idx.push(p, q, p + 1, q, q + 1, p + 1);
  }
  orient(idx, pos, nor);
  const col = [];
  for (let i = 0; i < nor.length; i += 3) {
    const k = Math.max(0, nor[i + 1]); const t = k * k * (3 - 2 * k);      // 0 = bok, 1 = horní plocha
    col.push(SIDE.r + (TOP.r - SIDE.r) * t, SIDE.g + (TOP.g - SIDE.g) * t, SIDE.b + (TOP.b - SIDE.b) * t);
  }
  const rind = new THREE.BufferGeometry();
  rind.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rind.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  rind.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  rind.setIndex(idx);

  const cpos = [], cnor = [], cidx = [];
  for (const [a, n] of [[a0, [Math.sin(a0), 0, -Math.cos(a0)]], [a1, [-Math.sin(a1), 0, Math.cos(a1)]]]) {
    const base = cpos.length / 3, ca = Math.cos(a), sa = Math.sin(a);
    cpos.push(0, 0, 0); cnor.push(...n);
    for (const [r, y] of prof) { cpos.push(r * ca, y, r * sa); cnor.push(...n); }
    for (let j = 1; j < P; j++) cidx.push(base, base + j, base + j + 1);
  }
  orient(cidx, cpos, cnor);
  const cut = new THREE.BufferGeometry();
  cut.setAttribute('position', new THREE.Float32BufferAttribute(cpos, 3));
  cut.setAttribute('normal', new THREE.Float32BufferAttribute(cnor, 3));
  cut.setIndex(cidx);
  return { rind, cut };
}

// Materiál, který ve fragment shaderu vyřízne díry: každá díra je koule (střed + poloměr) v souřadnicích kusu.
// Povrch uvnitř koule se nevykreslí a otvorem je vidět miska téže koule. Žádný stencil ani triky s hloubkou,
// takže to vypadá stejně na každé grafické kartě a díry nikdy „neprosvítají“ přes jiné části sýra.
const MAX_HOLES = 20;
function withHoles(mat, holes, rim) {
  const list = [];
  for (let k = 0; k < MAX_HOLES; k++) list.push(holes[k] ? holes[k].clone() : new THREE.Vector4(0, 0, 0, -1));
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uHoles = { value: list };
    sh.uniforms.uRim = { value: rim };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLocal;\nuniform vec4 uHoles[${MAX_HOLES}];\nuniform vec3 uRim;\nfloat holeDist() { float d = 1e3; for (int i = 0; i < ${MAX_HOLES}; i++) { if (uHoles[i].w > 0.0) d = min(d, length(vLocal - uHoles[i].xyz) - uHoles[i].w); } return d; }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat hd = holeDist();\nif (hd < 0.0) discard;')
      // okraj díry: poslední pixel povrchu plynule přejde do barvy misky, takže hrana není zubatá
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(uRim, gl_FragColor.rgb, smoothstep(0.0, 1.5 * fwidth(hd), hd));');
  };
  mat.customProgramCacheKey = () => 'cheese-holes';
  return mat;
}
// Miska díry: vnitřek koule. Části, které by trčely ven z bochníku, se zahodí.
function pitMaterial(color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, side: THREE.BackSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPiece;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiece = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPiece;\nuniform mat4 uPieceInv;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nvec3 pp = (uPieceInv * vec4(vPiece, 1.0)).xyz;\nif (length(pp.xz) > ${R.toFixed(3)} + 0.0005 || abs(pp.y) > ${(H / 2).toFixed(3)} + 0.0005) discard;`);
    sh.uniforms.uPieceInv = mat.userData.inv;
  };
  mat.customProgramCacheKey = () => 'cheese-pit';
  mat.userData.inv = { value: new THREE.Matrix4() };
  return mat;
}

export function createCheeseScene(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: Boolean(opts.preserve) });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 20);
  scene.add(new THREE.HemisphereLight(0xffe9b8, 0x2a1a04, 0.75));
  const key = new THREE.DirectionalLight(0xfff2d8, 3.3); key.position.set(-3.4, 5.2, 3.2); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -1.75, right: 1.75, top: 1.75, bottom: -1.75, near: 3, far: 11 });
  const fill = new THREE.DirectionalLight(0xffcf8a, 0.55); fill.position.set(4, 1.2, 2.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffc35a, 1.7); rim.position.set(2.5, 2.0, -4.5); scene.add(rim);

  const pasteColor = new THREE.Color(0xf7cf5e), pitColor = new THREE.Color(0xa86c10);
  const rimColor = new THREE.Color(0x8a5208);                 // barva hrany díry (už ve výstupním prostoru)
  const root = new THREE.Group(); scene.add(root);
  const up = new THREE.Vector3(0, 1, 0);
  const bowlGeo = new THREE.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2);   // polokoule mířící dovnitř (−Y)
  const pieces = [];

  function piece(a0, a1, topHoles, sideHoles) {
    const g = new THREE.Group();
    const { rind, cut } = sector(a0, a1);
    // seznam děr tohoto kusu: střed na povrchu, normála ven, poloměr
    const holes = [];
    for (const h of topHoles) holes.push({ c: new THREE.Vector3(Math.cos(h.t) * h.r, H / 2, Math.sin(h.t) * h.r), n: up.clone(), s: h.s });
    for (const h of sideHoles) { const n = new THREE.Vector3(Math.cos(h.t), 0, Math.sin(h.t)); holes.push({ c: n.clone().multiplyScalar(R).setY(h.y), n, s: h.s }); }
    for (const [a, n] of [[a0, new THREE.Vector3(Math.sin(a0), 0, -Math.cos(a0))], [a1, new THREE.Vector3(-Math.sin(a1), 0, Math.cos(a1))]]) {
      for (const h of CUT_HOLES) holes.push({ c: new THREE.Vector3(Math.cos(a) * h.rr, h.y, Math.sin(a) * h.rr), n: n.clone(), s: h.s });
    }
    const spheres = holes.map((h) => new THREE.Vector4(h.c.x, h.c.y, h.c.z, h.s));
    const matRind = withHoles(new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0, vertexColors: true }), spheres, rimColor);
    const matPaste = withHoles(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: pasteColor }), spheres, rimColor);
    for (const [geo, mat] of [[rind, matRind], [cut, matPaste]]) {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    const matPit = pitMaterial(pitColor);
    for (const h of holes) {
      const bowl = new THREE.Mesh(bowlGeo, matPit);
      bowl.position.copy(h.c);
      bowl.quaternion.setFromUnitVectors(up, h.n);
      bowl.scale.setScalar(h.s);
      g.add(bowl);
    }
    pieces.push({ g, inv: matPit.userData.inv });
    return g;
  }

  const wheel = piece(WEDGE_AT + GAP / 2, WEDGE_AT + TAU - GAP / 2, TOP_HOLES, SIDE_HOLES);
  const wedge = piece(WEDGE_AT - GAP / 2, WEDGE_AT + GAP / 2, WEDGE_TOP_HOLES, WEDGE_SIDE_HOLES);
  root.add(wheel, wedge);

  const state = { yaw: 0.55, pitch: 0.5, wedge: REST, zoom: 1 };
  const dir = new THREE.Vector3(Math.cos(WEDGE_AT), 0, Math.sin(WEDGE_AT));

  function resize(width, height, dpr = 1) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function draw(s = {}) {
    Object.assign(state, s);
    root.rotation.y = state.yaw;
    wedge.position.copy(dir).multiplyScalar(state.wedge);
    // kamera stojí na místě: bochník se jen otáčí kolem svislé osy. Vzdálenost je zvolená tak,
    // aby se do záběru vešel i vysunutý dílek, a přizpůsobí se jen užšímu plátnu.
    const fit = Math.max(1, 1.36 / camera.aspect);
    const dist = DIST * fit / state.zoom;
    camera.position.set(0, Math.sin(state.pitch) * dist, Math.cos(state.pitch) * dist);
    camera.lookAt(0, -0.09, 0);
    root.updateMatrixWorld(true);
    for (const p of pieces) p.inv.value.copy(p.g.matrixWorld).invert();
    renderer.render(scene, camera);
  }

  // pomocné výpočty pro značky a klikání
  const v = new THREE.Vector3();
  function anchor(where, a, b) {
    // místo na sýru ve světových souřadnicích + normála
    const local = where === 'side' ? new THREE.Vector3(Math.cos(a) * R, b, Math.sin(a) * R)
      : where === 'wedge' ? new THREE.Vector3(Math.cos(WEDGE_AT) * (b + state.wedge), H / 2, Math.sin(WEDGE_AT) * (b + state.wedge))
        : new THREE.Vector3(Math.cos(a) * b, H / 2, Math.sin(a) * b);
    const normal = where === 'side' ? new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) : new THREE.Vector3(0, 1, 0);
    root.updateMatrixWorld();
    const world = local.applyMatrix4(root.matrixWorld);
    normal.transformDirection(root.matrixWorld);
    const facing = normal.dot(v.copy(camera.position).sub(world).normalize());
    const ndc = world.clone().project(camera);
    return { x: (ndc.x + 1) / 2, y: (1 - ndc.y) / 2, facing };
  }

  return { draw, resize, anchor, state, renderer, dispose: () => renderer.dispose() };
}
