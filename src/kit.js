// Atelier 3D : matières « jouet en vinyle » et assemblage de formes simples.
// Un modèle = plusieurs formes fusionnées en un seul maillage à couleurs de sommets (peu d'appels de dessin).
import * as T from '../vendor/three.min.js';

export { T };
export const INK = '#1b1140';
export const PI = Math.PI;
const col = new T.Color();

// Éclairage doux façon jouet en vinyle : l'ombre reste claire et le passage à la lumière est progressif.
const ramp = (() => {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1), t = Math.min(1, Math.max(0, (x - 0.3) / 0.62)), v = 0.46 + 0.54 * t * t * (3 - 2 * t);
    d.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const t = new T.DataTexture(d, n, 1);
  t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
  return t;
})();

/** Matière toon, avec un liseré de lumière sur les bords. */
export function toon(o = {}) {
  const { rim = 0.22, ...rest } = o;
  const m = new T.MeshToonMaterial({ gradientMap: ramp, ...rest });
  if (rim) {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        float bord = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
        outgoingLight += diffuseColor.rgb * smoothstep(0.45, 1.0, bord) * ${rim.toFixed(2)};
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `rim${rim}`;
  }
  return m;
}
export const MAT = toon({ vertexColors: true });
/** Boîte aux arêtes arrondies. */
function roundBox(w, h, d, r, seg = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new T.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1);
  const p = g.attributes.position, nn = g.attributes.normal;
  const v = new T.Vector3(), c = new T.Vector3();
  const snap = (x, half) => { // répartit les subdivisions dans l'arrondi, le plat au milieu
    const k = Math.round(((x / (half * 2)) + 0.5) * (seg * 2 + 1));
    return k <= seg ? -half + (r * k) / seg : half - (r * (seg * 2 + 1 - k)) / seg;
  };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2), snap(p.getY(i), h / 2), snap(p.getZ(i), d / 2));
    c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
    v.sub(c);
    if (v.lengthSq() < 1e-8) v.fromBufferAttribute(nn, i);
    v.normalize();
    nn.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();

/** Finesse selon la taille : inutile de lisser ce qui fait trois pixels. */
const fin = (r, a, b, c) => (r < 3 ? a : r < 8 ? b : c);

export class Builder {
  constructor() { this.parts = []; this.stack = []; }
  /** Applique une transformation à tout ce qui est ajouté dans fn. */
  at(o, fn) { this.stack.push(this.matrix(o)); fn(this); this.stack.pop(); return this; }
  matrix({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s }) {
    return new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz));
  }
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (o.pre) g.applyMatrix4(o.pre);
    M.copy(this.matrix(o));
    for (let i = this.stack.length - 1; i >= 0; i--) M.premultiply(this.stack[i]);
    g.applyMatrix4(M);
    const pos = g.attributes.position.array, nor = g.attributes.normal.array;
    const n = pos.length / 3, c = new Float32Array(n * 3);
    // o.sol : léger dégradé vers le bas, comme une occlusion peinte
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); }
    col.set(color);
    const k0 = o.plat ? 1 : 0.8;
    for (let i = 0; i < n; i++) {
      const k = hi > lo ? k0 + (1 - k0) * Math.min(1, (pos[i * 3 + 1] - lo) / (hi - lo) * 1.5) : 1;
      c.set([col.r * k, col.g * k, col.b * k], i * 3);
    }
    this.parts.push({ pos, nor, c });
    return this;
  }
  // --- formes. x, y, z : centre, sauf mention contraire.
  box(w, h, d, color, o = {}) { return this.add(roundBox(w, h, d, o.r ?? 1.6, o.seg ?? (Math.min(w, h, d) < 7 ? 1 : 2)), color, o); }
  /** Boîte posée : y est la base. */
  block(w, h, d, color, o = {}) { return this.box(w, h, d, color, { ...o, y: (o.y || 0) + h / 2 }); }
  sph(r, color, o = {}) { return this.add(new T.SphereGeometry(r, o.seg ?? fin(r, 8, 12, 18), o.seg2 ?? fin(r, 6, 9, 12), o.p0 ?? 0, o.p1 ?? PI * 2, o.t0 ?? 0, o.t1 ?? PI), color, o); }
  cyl(r0, r1, h, color, o = {}) { return this.add(new T.CylinderGeometry(r0, r1, h, o.seg ?? fin(Math.max(r0, r1), 8, 14, 20), 1, o.open ?? false), color, o); }
  /** Cylindre posé : y est la base. */
  post(r0, r1, h, color, o = {}) { return this.cyl(r0, r1, h, color, { ...o, y: (o.y || 0) + h / 2 }); }
  cap(r, len, color, o = {}) { return this.add(new T.CapsuleGeometry(r, len, 3, o.seg ?? 9), color, o); }
  tor(r, t, color, o = {}) { return this.add(new T.TorusGeometry(r, t, o.seg ?? 8, o.seg2 ?? 22, o.arc ?? PI * 2), color, o); }
  lathe(pts, color, o = {}) { return this.add(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), o.seg ?? 20), color, o); }
  /** Contour plat extrudé, arêtes biseautées. pts : [[x, y], ...] ou une T.Shape. */
  ext(pts, d, color, o = {}) {
    const sh = Array.isArray(pts) ? new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))) : pts;
    const b = o.b ?? Math.min(1, d / 4);
    const g = new T.ExtrudeGeometry(sh, { depth: Math.max(0.01, d - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: o.seg ?? 8 });
    g.translate(0, 0, -(d - b * 2) / 2);
    return this.add(g, color, o);
  }
  tube(pts, r, color, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)));
    return this.add(new T.TubeGeometry(c, o.n ?? 14, r, o.seg ?? 8), color, o);
  }
  /** Tige droite entre deux points. */
  rod(a, b, r, color, o = {}) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const pre = new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1));
    return this.add(new T.CylinderGeometry(o.r1 ?? r, r, l, o.seg ?? 10), color, { ...o, pre });
  }
  /** Mèche : tube souple qui s'affine. pts : [[x, y, z, rayon], ...] ; plat : écrasement en z local. */
  meche(pts, color, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), n = o.n ?? 12, seg = o.seg ?? 10;
    const g = new T.TubeGeometry(c, n, 1, seg), p = g.attributes.position, nn = g.attributes.normal, P = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), r = Math.max(0.02, pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (u - k));
      c.getPointAt(i / n, P);
      for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; p.setXYZ(q, P.x + nn.getX(q) * r, P.y + nn.getY(q) * r, P.z + nn.getZ(q) * r); }
    }
    this.add(g, color, o);
    const a = pts[0]; if (o.bout !== false) this.sph(a[3], color, { ...o, x: a[0], y: a[1], z: a[2], seg: 10, seg2: 7 });
    return this;
  }
  geometry() {
    const n = this.parts.reduce((s, p) => s + p.pos.length, 0) / 3;
    // formats compacts : 22 octets par sommet au lieu de 36
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col16 = new Uint16Array(n * 3);
    let o = 0;
    for (const p of this.parts) {
      pos.set(p.pos, o * 3);
      for (let i = 0; i < p.pos.length / 3; i++, o++) for (let k = 0; k < 3; k++) { nor[o * 4 + k] = p.nor[i * 3 + k] * 127; col16[o * 3 + k] = Math.min(65535, p.c[i * 3 + k] * 65535); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('color', new T.BufferAttribute(col16, 3, true));
    return g;
  }
  /** Objet 3D prêt à poser. o : { mat, ombre, recoit } */
  build(o = {}) {
    const m = new T.Mesh(this.geometry(), o.mat || MAT);
    m.castShadow = o.ombre !== false; m.receiveShadow = o.recoit !== false;
    return new T.Group().add(m);
  }
}
export const make = (fn, o) => { const b = new Builder(); fn(b); return b.build(o); };

/** Halo de lumière, toujours face à la caméra. */
let haloTex = null;
export function halo(color, size, opacity = 0.7) {
  if (!haloTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    haloTex = new T.CanvasTexture(cv);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

export function starShape(r, k = 0.5) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 + PI / 2, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  return s;
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (dt, k) => 1 - Math.exp(-dt * k);

/** Libère les géométries d'une branche de la scène (les matières sont partagées). */
export function dispose(o) {
  o.traverse((m) => { if (m.isMesh || m.isPoints) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); if (m.userData.tex) { m.userData.tex.dispose(); m.material.dispose(); } });
  o.removeFromParent();
}
