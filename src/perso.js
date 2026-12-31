// Valentin et Alfred. Origine aux pieds, ils regardent vers +x ; y monte, z vient vers la caméra.
// Formes pleines et peu nombreuses, membres souples d'un seul tenant, visages posés sur la courbe de la tête.
import { T, make, MAT, toon, starShape, PI, lerp, clamp, ease } from './kit.js';

const SKIN = '#ffd2b0', JOUE = '#ff9f8c', NUIT = '#2a2140';
const V = {
  tee: '#e4572e', raie: '#fff3df', salopette: '#f6b73c', ourlet: '#ffd577', cheveux: '#d9622b', reflet: '#ea7a3c',
  toile: '#e4572e', creme: '#fff3df', semelle: '#fff8ec', iris: '#3f9d6b',
};
const A = {
  habit: '#37315a', gilet: '#6c5b8f', chemise: '#fffaf0', noeud: '#c8364a', pantalon: '#4b4668', cheveux: '#3a3250', tempe: '#a9a3bd',
  soulier: '#2a2442', gant: '#fffaf0', or: '#f3c04b', iris: '#4a6fb0', peau: '#f8c8a4', nez: '#f0ad8b',
};
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const put = (parent, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); parent.add(m); return m; };
const UP = v3(0, 1, 0), REF = v3(0.08, 0.12, 1).normalize();

/** Membre souple : un tube courbe dont l'épaisseur et la couleur suivent `stops` : [position 0..1, rayon, couleur]. */
class Membre {
  constructor(parent, len, stops, bout) {
    this.len = len; this.seg = 12;
    this.rings = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const [u0, r0, c0] = stops[i], [u1, r1, c1] = stops[i + 1], n = Math.max(1, Math.round((u1 - u0) / 0.1));
      for (let k = 0; k < n; k++) this.rings.push([lerp(u0, u1, k / n), lerp(r0, r1, k / n), k ? c1 : c0]);
    }
    this.rings.push(stops[stops.length - 1]);
    const n = this.rings.length, w = this.seg + 1, g = new T.BufferGeometry(), col = new T.Color();
    this.pos = new T.BufferAttribute(new Float32Array(n * w * 3), 3); this.nor = new T.BufferAttribute(new Float32Array(n * w * 3), 3);
    const c = new Float32Array(n * w * 3), idx = [];
    this.rings.forEach(([, , h], i) => { col.set(h); for (let j = 0; j < w; j++) c.set([col.r, col.g, col.b], (i * w + j) * 3); });
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < this.seg; j++) { const q = i * w + j; idx.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(idx);
    this.mesh = new T.Mesh(g, MAT); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    parent.add(this.mesh);
    this.bout = bout; if (bout) parent.add(bout);
    this.a = v3(); this.b = v3(); this.e = v3(); this.d = v3(); this.t = v3(); this.n1 = v3(); this.n2 = v3(); this.p = v3();
  }
  /** Relie a à b ; sens : côté du coude ou du genou. angle : orientation du pied, sinon la main suit l'avant-bras. */
  set(ax, ay, az, bx, by, bz, sens, angle = null) {
    const { a, b, e, d, t, n1, n2, p } = this;
    a.set(ax, ay, az); b.set(bx, by, bz); d.copy(b).sub(a);
    let l = d.length() || 0.01; const max = this.len * 1.96;
    if (l > max) { d.multiplyScalar(max / l); l = max; b.copy(a).add(d); }
    const h = Math.sqrt(Math.max(0, this.len ** 2 - (l * l) / 4)), k = Math.hypot(d.x, d.y) || 1;
    e.copy(a).addScaledVector(d, 0.5); e.x += (-d.y / k) * h * 1.5 * sens; e.y += (d.x / k) * h * 1.5 * sens;
    const w = this.seg + 1;
    this.rings.forEach(([u, r], i) => {
      const q = 1 - u;
      p.set(0, 0, 0).addScaledVector(a, q * q).addScaledVector(e, 2 * q * u).addScaledVector(b, u * u);
      t.set(0, 0, 0).addScaledVector(a, -2 * q).addScaledVector(e, 2 * (q - u)).addScaledVector(b, 2 * u).normalize();
      n1.crossVectors(REF, t).normalize(); n2.crossVectors(t, n1);
      for (let j = 0; j < w; j++) {
        const f = (j / this.seg) * PI * 2, c = Math.cos(f), s = Math.sin(f), o = i * w + j;
        const x = n1.x * c + n2.x * s, y = n1.y * c + n2.y * s, z = n1.z * c + n2.z * s;
        this.pos.setXYZ(o, p.x + x * r, p.y + y * r, p.z + z * r); this.nor.setXYZ(o, x, y, z);
      }
    });
    this.pos.needsUpdate = this.nor.needsUpdate = true;
    if (!this.bout) return;
    this.bout.position.copy(b);
    if (angle != null) this.bout.rotation.set(0, 0, angle);
    else this.bout.quaternion.setFromUnitVectors(UP, t.copy(b).sub(e).normalize());
  }
}

/** Tête : ellipsoïde dont la largeur varie avec la hauteur. x(y, z) donne la surface, pour y poser les traits. */
class Tete {
  constructor(a, b, c, g) { Object.assign(this, { a, b, c, g }); }
  x(y, z, k = 0) { const g = this.g(y); return this.a * g * Math.sqrt(Math.max(0.02, 1 - (y * y) / (this.b * this.b) - (z * z) / ((this.c * g) ** 2))) + k; }
  geo() {
    const s = new T.SphereGeometry(1, 32, 24), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) * this.b, g = this.g(y); p.setXYZ(i, p.getX(i) * this.a * g, y, p.getZ(i) * this.c * g); }
    s.computeVertexNormals();
    return s;
  }
  /** Surface souple collée au visage, entre deux courbes haut(u) et bas(u), u de -1 à 1. */
  trait(y0, w, haut, bas, k, o = {}) {
    const nu = 16, nv = 6, pos = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu) * 2 - 1, z = (o.z || 0) + u * w, y = y0 + lerp(haut(u), bas(u), j / nv); pos.push(this.x(y, z, k), y, z); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; idx.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
}
const arc = (h) => (u) => h * (1 - u * u);
const bouche = (tete, layers) => make((b) => layers.forEach(([y, w, up, lo, k, c]) => b.add(tete.trait(y, w, up, lo, k), c, { plat: true })), { ombre: false, mat: VISAGE });
const VISAGE = toon({ vertexColors: true, side: T.DoubleSide, rim: 0 });

/** Oeil : globe, iris, pupille, reflet et vraies paupières. */
class Oeil {
  constructor(parent, x, y, z, r, sy, iris, peau, yaw) {
    const g = this.g = group(parent, x, y, z); g.rotation.y = yaw; g.scale.set(0.62, sy, 1);
    const cap = (k, th, c) => make((b) => b.sph(r * k, c, { t1: th, rz: -PI / 2, seg: 20, seg2: 6, plat: true }), { ombre: false });
    put(g, make((b) => b.sph(r, '#fffdf8', { seg: 20, seg2: 16, plat: true }), { ombre: false }));
    this.b = group(g); put(this.b, cap(1.012, 0.74, iris)); put(this.b, cap(1.024, 0.46, '#1d1630'));
    put(g, make((b) => { b.sph(r * 0.17, '#fff', { x: r * 0.94, y: r * 0.36, z: r * 0.3, plat: true, seg: 8, seg2: 6 }); }, { ombre: false }));
    const lid = (t0) => put(g, make((b) => b.sph(r * 1.07, '#fff', { t0, t1: PI / 2, seg: 20, seg2: 9, plat: true }), { ombre: false, mat: peau }));
    this.up = lid(0); this.lo = lid(PI / 2);
  }
  /** ouvert 0..1, incl : inclinaison de la paupière, gz / gy : regard, bas : paupière du bas relevée 0..1 */
  set(ouvert, incl = 0, gz = 0, gy = 0, bas = 0) {
    this.b.rotation.set(0, -gz, gy);
    this.up.rotation.set(incl, 0, lerp(-0.35, 1.25, ouvert)); this.lo.rotation.set(0, 0, lerp(-1.25, -0.35, Math.max(bas, 1 - ouvert)));
  }
}

const soulier = (c, semelle, l, h, w) => make((b) => {
  b.sph(h, c, { x: l * 0.16, y: 0.3, sx: l / h / 1.7, sy: 0.92, sz: w / h, seg: 18, seg2: 12 });
  b.sph(h * 0.86, c, { x: -l * 0.18, y: 1, sz: (w / h) * 0.95 });
  if (semelle) b.box(l * 1.12, 2.4, w * 1.9, semelle, { x: l * 0.11, y: -h * 0.72, r: 1.2 });
});

export class Valentin {
  constructor() {
    this.root = new T.Group();
    this.body = group(this.root);
    const torso = this.torso = group(this.body);
    put(torso, make((b) => {
      // tee-shirt rayé, salopette et bretelles : une seule silhouette de poire
      const prof = [[0, 13.4], [5, 13.6], [8.2, 15.2], [9.8, 18.6], [10, 22], [9.2, 26], [7.8, 29.6], [6, 32.4], [4, 34], [0, 34.4]];
      const at = (y) => { let i = 1; while (i < prof.length - 2 && prof[i + 1][1] < y) i++; const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; return lerp(r0, r1, clamp((y - y0) / (y1 - y0), 0, 1)); };
      const anneau = (y0, y1, c, k = 0) => { const p = []; for (let i = 0; i <= 5; i++) { const y = lerp(y0, y1, i / 5); p.push([at(y) + k, y]); } b.lathe(p, c, { seg: 28, plat: true }); };
      b.lathe(prof, V.tee, { seg: 28, plat: true });
      for (const y of [27, 30.6]) anneau(y, y + 1.7, V.raie, 0.14);
      const s = prof.slice(0, 5).map(([r, y]) => [r ? r + 0.7 : 0, y - 0.3]); b.lathe([...s, [at(24) + 0.8, 24.2], [at(24), 24.8]], V.salopette, { seg: 28 });
      // bavette arrondie, posée sur la poitrine
      const bib = new T.CylinderGeometry(7.7, 9.9, 8.4, 14, 3, true, PI / 2 - 0.72, 1.44); b.add(bib, V.salopette, { y: 27.2, plat: true, sx: 1.07, sz: 1.04 });
      const poche = new T.CylinderGeometry(8.5, 9.4, 4, 10, 1, true, PI / 2 - 0.36, 0.72); b.add(poche, V.ourlet, { y: 26.6, plat: true, sx: 1.1, sz: 1.06 });
      for (const z of [-1, 1]) { b.meche([[7.4, 30.8, z * 5, 1.2], [4.6, 34, z * 5.2, 1.2], [-1, 35, z * 5, 1.2], [-6.6, 30, z * 3.6, 1.1], [-8.8, 24, z * 2.4, 0.9]], V.salopette, { n: 14 }); b.sph(1.25, V.creme, { x: 8.1, y: 30.4, z: z * 5 }); }
    }));
    const pied = () => { const g = soulier(V.toile, V.semelle, 11, 4.3, 4.3); return g; };
    const jambe = [[0, 4.6, V.salopette], [0.7, 4.3, V.salopette], [0.7, 4.9, V.ourlet], [0.86, 4.9, V.ourlet], [0.86, 3, SKIN], [1, 2.8, SKIN]];
    this.legs = [0, 1].map(() => new Membre(this.body, 7.4, jambe, pied()));
    const main = () => make((b) => { b.sph(3.5, SKIN, { y: 2, sy: 1.12, sz: 0.86, seg: 16, seg2: 12 }); b.cap(1.2, 2, SKIN, { x: 2.6, y: 2.6, z: 0.8, rz: -0.75 }); });
    const bras = [[0, 3.6, V.tee], [0.36, 4, V.tee], [0.36, 4.15, V.raie], [0.46, 4.1, V.raie], [0.46, 2.7, SKIN], [1, 2.2, SKIN]];
    this.arms = [0, 1].map(() => new Membre(torso, 8.4, bras, main()));

    const tete = new Tete(14, 13.6, 14.8, (y) => 1 + 0.07 * Math.exp(-(((y + 5) / 5.5) ** 2)) - 0.03 * Math.max(0, y / 14));
    this.peau = toon({ color: SKIN });
    const h = this.head = group(torso, 0.6, 33.4), f = this.face = group(h, 0, 12.6);
    put(f, make((b) => { b.add(tete.geo(), '#fff', { plat: true }); for (const z of [-1, 1]) b.sph(3.6, '#fff', { x: -1.2, y: -1.4, z: z * 15, sx: 0.75, sz: 0.55, plat: true }); b.sph(2.5, '#fff', { x: 15, y: -2.6, sy: 0.86, plat: true }); b.post(4.6, 5, 5, '#fff', { y: -15, plat: true }); }, { mat: this.peau }));
    put(f, make((b) => {
      for (const z of [-1, 1]) { // joues et taches de rousseur
        b.add(tete.trait(-5, 2.7, (u) => 1.7 * Math.sqrt(1 - u * u), (u) => -1.7 * Math.sqrt(1 - u * u), 0.12, { z: z * 9.2 }), JOUE, { plat: true });
        for (const [y, d] of [[-3.2, 5.4], [-4, 7.2], [-2.7, 8.4]]) b.add(tete.trait(y, 0.42, arc(0.42), arc(-0.42), 0.2, { z: z * d }), '#e08a62', { plat: true });
      }
    }, { ombre: false, mat: VISAGE }));
    // chevelure : un volume simple en retrait, et une frange de mèches souples
    put(f, make((b) => {
      b.sph(1, V.cheveux, { x: -2.6, y: 3, sx: 14.6, sy: 14, sz: 16.2, seg: 28, seg2: 20 });
      const m = [[[4, 12.6, -3, 4], [11.4, 11.4, -5.4, 3.4], [14, 7.4, -9.4, 0.4]], [[4, 13, 1, 4.2], [12.4, 11.8, -0.6, 3.6], [15, 7.6, -4.6, 0.4]], [[4, 13, 5, 4.2], [12.2, 11.8, 5.4, 3.7], [14.8, 8, 1.2, 0.4]], [[3, 12, 9, 4], [10, 10.4, 10.4, 3.4], [12.4, 6.4, 8, 0.4]], [[0, 9, -11, 4.2], [5, 6, -14, 3], [6.4, 1, -14.4, 0.4]], [[0, 9, 11, 4.2], [4.6, 6, 14, 3], [6, 1, 14.4, 0.4]]];
      m.forEach((p, i) => b.meche(p, i % 2 ? V.cheveux : V.reflet, { n: 10 }));
      for (const [y, z, r] of [[-7, 0, 5], [-6, 8, 4.6], [-6, -8, 4.6]]) b.sph(r, V.cheveux, { x: -11.6, y, z, sy: 1.1 });
    }));
    // casquette à hélice, un peu de travers
    const cap = this.cap = group(f, -1.4, 10.4); cap.rotation.set(0.1, 0, 0.12);
    put(cap, make((b) => { for (let i = 0; i < 6; i++) b.sph(13.4, i % 2 ? V.creme : V.toile, { p0: (i * PI) / 3, p1: PI / 3, t1: PI / 2, sy: 0.74, seg: 6, seg2: 10, plat: true }); b.tor(13.1, 1.5, V.toile, { rx: PI / 2, seg: 10, seg2: 32 }); b.sph(1.9, A.or, { y: 10 }); b.post(0.7, 0.7, 3.4, NUIT, { y: 10.8 }); }));
    this.prop = put(cap, make((b) => { for (const s of [-1, 1]) b.sph(5.6, s > 0 ? '#5cc3e8' : A.or, { x: s * 5.4, sy: 0.16, sz: 0.36, rx: s * 0.3, plat: true }); b.sph(1.3, V.creme); }), 0, 14.4, 0);
    this.eyes = [-1, 1].map((z) => new Oeil(f, tete.x(1, z * 5.4) - 1.7, 1, z * 5.4, 4.5, 1.22, V.iris, this.peau, -z * 0.3));
    this.brows = [-1, 1].map((z) => put(f, make((b) => b.meche([[0, 0, z * -2.8, 0.75], [0.7, 0.9, 0, 1.05], [0, 0.2, z * 3.2, 0.4]], '#b34a1c', { n: 8 }), { ombre: false }), tete.x(7.6, 5.4) + 0.4, 7.8, z * 5.6));
    this.rire = put(f, bouche(tete, [[-7.4, 5.4, (u) => 1 * u * u, (u) => u * u - 4.6 * (1 - u * u), 0.25, '#7a2438'], [-7.5, 4.5, (u) => 0.9 * u * u, (u) => 0.9 * u * u - 1.5 * (1 - u * u), 0.42, '#fffdf8'], [-10.4, 2.6, arc(1), arc(-1.1), 0.42, '#f0707c']]));
    this.oh = put(f, bouche(tete, [[-8.4, 2.4, (u) => 2.7 * Math.sqrt(1 - u * u), (u) => -2.7 * Math.sqrt(1 - u * u), 0.25, '#7a2438'], [-9.8, 1.5, arc(0.8), arc(-0.8), 0.42, '#f0707c']]));
    this.spir = etourdi(f, tete, 5.4, 1);
  }

  /** o : { pose: idle|run|jump|stun|hang|carry|climb, p, t, scared, look, gy } */
  update(o) {
    const { pose = 'idle', p = 0, t = 0 } = o;
    const run = pose === 'run', air = pose === 'jump', hang = pose === 'hang', stun = pose === 'stun';
    const s = Math.sin(p), k = Math.cos(p), souffle = Math.sin(t * 2.6);
    const bob = run ? Math.abs(k) * 2.8 : 0;
    this.torso.position.y = bob;
    this.torso.rotation.set(run ? s * 0.06 : 0, run ? s * 0.16 : stun ? Math.sin(t * 9) * 0.15 : 0, run ? -0.18 : stun ? Math.sin(t * 9) * 0.06 : 0);
    const q = air ? 1.05 : 1 + souffle * 0.008; this.body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    for (const i of [0, 1]) {
      const c = i ? -1 : 1, z = c * 4.6;
      let fx = 0.6, fy = 3.6, r = 0;
      if (run) { fx = c * s * 12; fy = 3.6 + Math.max(0, c * k) * 9; r = -c * s * 0.55; }
      if (air) { fx = c * 7 + 1; fy = 6 + (c > 0 ? 5 : 0); r = -0.25; }
      if (hang) { fx = c * 2; fy = 3; r = -1.1; }
      this.legs[i].set(0, 16.4 + bob, z, fx, fy, c * 5.2, 1, r);
      let hx = 1.6, hy = 16.6 + souffle * 0.4, hz = c * 13.4;
      if (run) { hx = -c * s * 12 + 2; hy = 22 + Math.abs(s) * 4; hz = c * 11.6; }
      if (air) { hx = 4; hy = 39; hz = c * 16; }
      if (hang) { hx = 2 + Math.sin(t * 24 + c) * 3; hy = 44; hz = c * 15; }
      if (stun) { hx = 4; hy = 24 + Math.sin(t * 12 + c) * 3; hz = c * 16; }
      if (pose === 'carry') { hx = c > 0 ? 9 : 5; hy = c > 0 ? 22 : 38; hz = c > 0 ? 13 : -17; }
      if (pose === 'climb') { hx = 8; hy = 25 + c * s * 5; hz = c * 8; }
      this.arms[i].set(0, 30.4, c * 6.4, hx, hy, hz, -1);
    }
    const look = o.look || 0;
    this.head.rotation.set(stun ? Math.sin(t * 9) * 0.16 : Math.sin(t * 1.3) * 0.02, look * 0.6, stun ? Math.cos(t * 9) * 0.1 : run ? 0.12 : souffle * 0.012);
    this.prop.rotation.y += run || air || hang ? 0.6 : 0.05;
    const blink = t % 3.6 < 0.13, scared = o.scared || hang;
    this.eyes.forEach((e, i) => { const c = i ? 1 : -1; e.g.visible = !stun; e.set(blink ? 0 : scared ? 1 : 0.86, scared ? 0 : c * 0.14, clamp(-look, -0.4, 0.4) - c * 0.06, o.gy || 0, scared ? 0 : 0.34); });
    this.spir.forEach((g) => { g.visible = stun; g.rotation.x = t * 5; });
    this.brows.forEach((g, i) => { const c = i ? 1 : -1; g.rotation.x = c * (scared ? 0.32 : -0.2); g.position.y = scared ? 9.4 : 8; });
    this.rire.visible = !stun && !scared; this.oh.visible = !this.rire.visible;
  }
}

/** Yeux en spirale, communs aux deux personnages. */
const etourdi = (parent, tete, dz, y0) => [-1, 1].map((z) => {
  const g = put(parent, make((b) => { b.sph(4.6, '#fffdf8', { sx: 0.4, sy: 1.1, plat: true }); const q = []; for (let i = 0; i < 16; i++) q.push([1.95 - (i / 16) * 0.5, Math.sin(i * 0.8) * i * 0.23, Math.cos(i * 0.8) * i * 0.23]); b.tube(q, 0.42, NUIT, { n: 36, seg: 5 }); }, { ombre: false }), tete.x(y0, z * dz) - 0.8, y0, z * dz);
  g.visible = false; return g;
});

export class Alfred {
  constructor() {
    this.root = new T.Group();
    this.pivot = group(this.root, 0, 46); // bascule autour du bassin
    const body = this.body = group(this.pivot, 0, -46);
    const prof = [[0, 39.6], [6, 39.8], [9.6, 41.4], [11.6, 45], [12.5, 50], [12.3, 55], [11.3, 60.4], [9.9, 65.6], [8, 70], [5.4, 72.8], [0, 73.6]];
    const buste = new Tete(1, 1, 1, () => 1);
    buste.x = (y, z, k = 0) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][1] < y) i++; const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], r = lerp(r0, r1, clamp((y - y0) / (y1 - y0), 0, 1)); return Math.sqrt(Math.max(0.1, r * r - z * z)) + k; };
    put(body, make((b) => {
      b.lathe(prof, A.gilet, { seg: 32, plat: true });
      // plastron en V, boutons dorés
      b.add(buste.trait(64, 5.4, () => 7.4, (u) => -9 + 15 * Math.abs(u), 0.35), A.chemise, { plat: true });
      for (const y of [52.6, 48.2, 43.8]) b.sph(0.95, A.or, { x: buste.x(y, 0, 0.3), y });
      // habit : même silhouette, ouvert devant, avec sa queue-de-pie
      const g = new T.LatheGeometry(prof.slice(1, -1).map(([x, y]) => new T.Vector2(x + 1.1, y)), 28, PI / 2 + 0.62, PI * 2 - 1.24); b.add(g, A.habit, { plat: true });
      for (const z of [-1, 1]) { b.meche([[8.6, 43, z * 7.2, 0.7], [10.6, 53, z * 7.8, 1.3], [8.8, 64, z * 6, 1.5], [4, 71.4, z * 4.6, 1.2]], '#463e70', { n: 12 }); b.box(4.6, 3.6, 1.4, A.chemise, { x: 6.2, y: 72.4, z: z * 3.4, rz: 0.5, ry: z * 0.7, r: 0.6 }); }
      b.sph(4.6, A.noeud, { x: 9, y: 70.4, z: -3.8, sx: 0.5, sy: 0.72 }); b.sph(4.6, A.noeud, { x: 9, y: 70.4, z: 3.8, sx: 0.5, sy: 0.72 }); b.sph(1.7, '#a92a3c', { x: 10.4, y: 70.4 });
    }));
    this.tails = [-1, 1].map((z) => { const g = group(body, -9.6, 46, z * 4.6); put(g, make((b) => b.meche([[0, 2, 0, 5.4], [-2, -8, 0, 5], [-3, -18, z * 0.6, 3.6], [-3, -26, z, 0.6]], A.habit, { sx: 0.5, n: 12 }))); return g; });
    this.legs = [0, 1].map(() => new Membre(body, 19.6, [[0, 5.6, A.pantalon], [0.5, 4.4, A.pantalon], [0.93, 3.7, A.pantalon], [0.93, 3, A.soulier], [1, 3, A.soulier]], soulier(A.soulier, null, 15, 3.9, 3.9)));
    const gant = () => make((b) => { b.sph(3.9, A.gant, { y: 2.4, sy: 1.1, sz: 0.8, seg: 16, seg2: 12 }); for (const z of [-2, 0, 2]) b.cap(1.15, 3.4, A.gant, { x: 0.8, y: 7, z, rz: -0.22 }); b.cap(1.15, 2.6, A.gant, { x: 3, y: 3.6, z: 1, rz: -0.8 }); b.tor(3, 0.9, A.gant, { y: -1, rx: PI / 2, seg: 8, seg2: 18 }); });
    this.arms = [0, 1].map(() => new Membre(body, 16.4, [[0, 4.4, A.habit], [0.5, 3.8, A.habit], [0.86, 3.5, A.habit], [0.86, 3.1, A.chemise], [1, 3, A.chemise]], gant()));

    const tete = new Tete(10.6, 15.4, 10.8, (y) => 1 + 0.15 * Math.exp(-(((y + 7.6) / 5.4) ** 2)) - 0.1 * Math.max(0, y / 15));
    this.peau = toon({ color: A.peau }); this.nez = toon({ color: A.nez });
    const h = this.head = group(body, 1, 72), f = this.face = group(h, 0.6, 15.4);
    put(f, make((b) => { b.add(tete.geo(), '#fff', { plat: true }); for (const z of [-1, 1]) b.sph(3.5, '#fff', { x: -1, y: -1, z: z * 11.2, sx: 0.8, sy: 1.25, sz: 0.5, plat: true }); b.post(4.2, 4.6, 7, '#fff', { y: -19, plat: true }); }, { mat: this.peau }));
    put(f, make((b) => b.meche([[9.4, 3.6, 0, 1.5], [13, 0.4, 0, 2.3], [15.4, -3.2, 0, 3.3], [15, -4.4, 0, 3.1]], '#fff', { plat: true, n: 10, seg: 14 }).sph(3.2, '#fff', { x: 15, y: -4.2, plat: true }), { mat: this.nez }));
    // cheveux lissés en arrière, tempes grises, et deux épis qui se dressent
    put(f, make((b) => {
      b.sph(1, A.cheveux, { x: -2.6, y: 4.6, sx: 10.4, sy: 12, sz: 11.4, seg: 28, seg2: 20 });
      for (const z of [-1, 1]) { b.meche([[4.6, 12, z * 1.2, 3.2], [3, 13.4, z * 5.6, 3.4], [-3, 11.6, z * 8.4, 3.4], [-8, 5, z * 7.4, 2]], A.cheveux, { n: 12 }); b.meche([[2.4, 6.6, z * 10, 1.9], [0.6, 2.4, z * 11, 1.9], [0.4, -2.6, z * 11.2, 0.5]], A.tempe, { n: 8 }); }
    }));
    this.epis = [-1, 1].map((z) => put(f, make((b) => b.meche([[0, 0, 0, 2.7], [0.8, 4, z * 1.4, 2.2], [-0.6, 8.6, z * 1.6, 0.2]], A.cheveux, { n: 9 })), 1.6, 13, z * 5));
    this.eyes = [-1, 1].map((z) => new Oeil(f, tete.x(2.4, z * 4.1) - 1.2, 2.4, z * 4.1, 3.3, 1.18, A.iris, this.peau, -z * 0.26));
    this.brows = [-1, 1].map((z) => put(f, make((b) => b.meche([[0, 0, z * -2.8, 1.2], [0.9, 0.9, 0, 1.35], [-0.6, 0, z * 3.8, 0.4]], A.cheveux, { n: 8 }), { ombre: false }), tete.x(8, 4) + 0.6, 7.8, z * 4.2));
    this.stache = [-1, 1].map((z) => put(f, make((b) => b.meche([[0, 0, 0, 1.9], [-0.4, -1.4, z * 3.6, 1.8], [-2.6, -1, z * 7.4, 1.2], [-3.4, 2, z * 9.6, 0.65], [-2.6, 3.4, z * 8.6, 0.25]], A.cheveux, { n: 14 })), 12.6, -6.4, z * 0.6));
    const B = (l) => put(f, bouche(tete, l));
    this.moue = B([[-10.6, 2.7, (u) => 0.5 - 0.7 * u * u, (u) => -0.35 - 0.7 * u * u, 0.25, '#8a3a44']]);
    this.dents = B([[-10.8, 5, (u) => 2 - 0.7 * u * u, (u) => -2.2 + 1.2 * u * u, 0.25, '#5c1a2c'], [-10.8, 4.3, (u) => 1.4 - 0.6 * u * u, (u) => 0.12, 0.42, '#fffdf8'], [-10.8, 4.3, () => -0.22, (u) => -1.6 + 1 * u * u, 0.42, '#fffdf8']]);
    this.oh = B([[-11, 2.4, (u) => 2.6 * Math.sqrt(1 - u * u), (u) => -2.6 * Math.sqrt(1 - u * u), 0.25, '#5c1a2c'], [-12.4, 1.4, arc(0.8), arc(-0.8), 0.42, '#f0707c']]);
    this.spir = etourdi(f, tete, 4.2, 2.4); this.spir.forEach((g) => g.scale.setScalar(0.8));
    this.joues = put(f, make((b) => { for (const z of [-1, 1]) b.add(tete.trait(-4.4, 1.9, (u) => 1.4 * Math.sqrt(1 - u * u), (u) => -1.4 * Math.sqrt(1 - u * u), 0.12, { z: z * 7.6 }), '#f2a48c', { plat: true }); }, { ombre: false, mat: VISAGE }));
    // accessoires
    this.cream = put(f, make((b) => { for (const [y, z, r] of [[0, 0, 8.4], [7, 4.4, 5], [7, -4.6, 5.2], [-6, 5, 5], [-7, -4.6, 5.2], [0, 8, 4.4], [1, -8, 4.4], [11, 0, 4.2]]) b.sph(r, '#fff8ea', { x: 9, y, z, sx: 0.72 }); b.sph(3, '#d92b3c', { x: 16.4, y: 2.4 }); b.cap(1.7, 6, '#fff8ea', { x: 9, y: -14, z: 3.6 }); }));
    this.bucket = put(f, make((b) => { b.lathe([[0, 22], [10.6, 21], [14.6, 0.4], [16, 0.4], [16, 2], [15.2, 2.6], [11.4, 23], [0, 23]], '#b4c3dc', { seg: 28 }); b.tor(15.4, 0.7, '#7f8fb0', { arc: PI, y: 1.6, rx: PI, ry: 0.5, seg2: 18 }); })); this.bucket.rotation.set(0.08, 0, 0.1);
    this.stars = group(f, 0, 21); for (let i = 0; i < 4; i++) put(this.stars, make((b) => b.ext(starShape(4), 1.8, '#ffd45c', { plat: true, b: 0.6 }), { ombre: false }), Math.cos((i * PI) / 2) * 15, 0, Math.sin((i * PI) / 2) * 15);
    const R = this.arms[0].bout;
    this.phone = put(R, make((b) => b.meche([[2, -4, 0, 3.4], [5, 0, 0, 2], [5, 7, 0, 2], [2, 12, 0, 3.4]], '#c8364a', { n: 12 }).sph(3.4, '#c8364a', { x: 2, y: 12 })));
    this.duster = put(R, make((b) => { b.rod([3, 0, 0], [3, 16, 0], 0.9, '#a8693a'); for (let i = 0; i < 6; i++) b.sph(3.8, i % 2 ? '#ffc4d6' : '#f79bb8', { x: 3 + Math.cos(i * 1.05) * 3, y: 18 + (i % 3) * 3.2, z: Math.sin(i * 1.05) * 3 }); }));
    this.paper = put(body, make((b) => { for (const s of [-1, 1]) { b.box(0.8, 24, 15, '#fbf5e4', { z: s * 7.2, ry: s * 0.25, r: 0.3, seg: 1 }); for (const y of [7, 3, -1, -5]) b.box(0.3, 1, 10, '#b5aebf', { x: 0.9, y, z: s * 7.2, ry: s * 0.25, r: 0.1, seg: 1 }); } }), 27, 60, 0);
    this.lamp = put(this.arms[1].bout, make((b) => { b.cyl(2, 2, 10, '#c8364a', { y: 7, x: 2 }); b.cyl(4, 2.2, 4.4, A.or, { y: 13.6, x: 2 }); b.cyl(3.4, 3.4, 0.8, '#fffbd0', { y: 16, x: 2, plat: true }); })); this.lamp.visible = false;
    this.c0 = new T.Color(A.peau); this.c1 = new T.Color('#ee2c2c'); this.n0 = new T.Color(A.nez); this.n1 = new T.Color('#c4141f');
    this.k = {}; // valeurs lissées
  }

  /** Mêmes poses que les règles : walk run idle phone dust sit slide lie bonk trip dance soaked stuck blind gene grab. */
  update(o, dt = 1) {
    const { pose = 'idle', p = 0, t = 0, red = 0, k = 0, mood = 'calme' } = o;
    const s = Math.sin(p), q = Math.cos(p);
    let rot = 0, lift = 0, dx = 0, twist = 0, hr = 0, tail = 0;
    let f = [[1.4, 0], [-1.4, 0]], m = [[-11, 46, 3], [-11, 45, -3]]; // pieds [x, y], mains [x, y, z]
    switch (pose) {
      case 'walk': f = [[s * 14, Math.max(0, q) * 5], [-s * 14, Math.max(0, -q) * 5]]; lift = Math.abs(q) * 1.6 - 0.8; twist = s * 0.07; hr = 0.05; tail = s * 0.08; break;
      case 'run': f = [[s * 25, Math.max(0, q) * 16], [-s * 25, Math.max(0, -q) * 16]]; lift = Math.abs(q) * 5; rot = 0.22; twist = s * 0.14; m = [[37, 80 - s * 5, 8], [35, 75 + s * 5, -8]]; hr = 0.2; tail = -0.9 + s * 0.15; break;
      case 'blind': f = [[s * 11, Math.max(0, q) * 5], [-s * 11, Math.max(0, -q) * 5]]; m = [[36, 74 + Math.sin(t * 7) * 7, 11], [34, 70 + Math.cos(t * 6) * 7, -11]]; twist = Math.sin(t * 5) * 0.2; break;
      case 'phone': m = [[7, 82, 14], [-9, 46, -4]]; hr = Math.sin(t * 4) * 0.06; break;
      case 'dust': m = [[25 + Math.sin(t * 9) * 5, 74, 8], [-9, 46, -4]]; twist = Math.sin(t * 9) * 0.1; break;
      case 'sit': f = [[26, 0], [26, 0]]; lift = -17; m = [[23, 62, 12], [23, 62, -12]]; hr = -0.12; tail = -0.5; break;
      case 'gene': f = [[26, 0], [26, 0]]; lift = -15 + Math.abs(Math.sin(k * PI)) * 9; m = [[9, 84, 10], [9, 84, -10]]; break;
      case 'slide': rot = -Math.min(1, k * 5) * 1.3; lift = 14 + Math.sin(Math.min(1, k * 2.4) * PI) * 28; f = [[16, 16 + Math.sin(t * 24) * 8], [8, 6 - Math.sin(t * 24) * 8]]; m = [[18, 86, 20], [-16, 84, -22]]; tail = 0.5; break;
      case 'lie': rot = -PI / 2; lift = -34; dx = 8; f = [[3 + Math.sin(t * 5) * 3, 1], [-3, 1]]; m = [[4, 92, 22], [0, 90, -24]]; break;
      case 'trip': { const u = Math.min(1, k * 3.4); rot = u * 1.5; lift = -u * 33 + Math.sin(u * PI) * 16; m = [[10, 98, 17], [8, 98, -17]]; f = [[4, 6], [-6, 0]]; tail = -0.5 * u; break; }
      case 'bonk': rot = -0.34 * Math.sin(Math.min(1, k * 2) * PI) - 0.05; m = [[11, 88, 10], [9, 86, -11]]; hr = Math.sin(t * 14) * 0.12; f = [[7, 0], [-6, 0]]; break;
      case 'dance': f = [[Math.sin(t * 22) * 19, Math.abs(Math.cos(t * 22)) * 8], [-Math.sin(t * 22) * 19, Math.abs(Math.sin(t * 22)) * 8]]; rot = Math.sin(t * 11) * 0.24; twist = Math.sin(t * 9) * 0.3; m = [[7, 80 + Math.sin(t * 19) * 14, 30], [5, 80 + Math.cos(t * 17) * 14, -30]]; tail = Math.sin(t * 15) * 0.4; break;
      case 'soaked': m = [[7, 50 + Math.sin(t * 16) * 2, 24], [7, 50 - Math.sin(t * 16) * 2, -24]]; dx = Math.sin(t * 40) * 0.6; f = [[3, 0], [-3, 0]]; break;
      case 'stuck': rot = Math.sin(t * 10) * 0.24; m = [[16, 78 + Math.sin(t * 13) * 10, 19], [4, 76 + Math.cos(t * 13) * 10, -22]]; f = [[4, 0], [-4, 0]]; break;
      case 'grab': m = [[33, 95 + Math.sin(t * 18) * 5, 4], [31, 90 + Math.sin(t * 18) * 5, -4]]; f = [[9, 0], [-8, 0]]; break;
      default: twist = Math.sin(t * 1.4) * 0.03;
    }
    const e = ease(dt, 22), K = this.k;
    const sm = (n, v) => (K[n] = K[n] === undefined ? v : lerp(K[n], v, e));
    rot = sm('rot', rot); lift = sm('lift', lift);
    this.pivot.position.set(dx, 46 + lift, 0); this.pivot.rotation.z = -rot; this.body.rotation.y = twist;
    const droit = Math.abs(rot) < 0.4, tq = sm('tail', tail); this.tails.forEach((g, i) => { g.rotation.z = tq + (i ? 1 : -1) * s * 0.04; });
    for (const i of [0, 1]) {
      const c = i ? -1 : 1, pas = pose === 'run' || pose === 'walk' ? -(f[i][0] / 27) * 0.5 : 0;
      this.legs[i].set(0, 43, c * 5, sm(`fx${i}`, f[i][0]), sm(`fy${i}`, f[i][1]) + 3.8 - (droit ? lift : 0), c * 5.6, 1, pas + (droit ? rot : 0));
      this.arms[i].set(-0.4, 66.6, c * 9.2, sm(`mx${i}`, m[i][0]), sm(`my${i}`, m[i][1]), sm(`mz${i}`, m[i][2]), pose === 'run' || pose === 'grab' || pose === 'blind' ? 1 : -1);
    }
    const angry = mood === 'colere', shock = mood === 'choc', dizzy = mood === 'sonne', cream = o.cream > 0.05, r = sm('red', red);
    this.head.rotation.set(angry ? Math.sin(t * 60) * red * 0.02 : 0, (o.look || 0) * 0.6, hr); this.head.scale.setScalar(1 + r * 0.05);
    this.peau.color.copy(this.c0).lerp(this.c1, r); this.nez.color.copy(this.n0).lerp(this.n1, r);
    this.epis.forEach((g, i) => { g.scale.set(1, 0.25 + r * 1.15, 1); g.rotation.set((i ? 1 : -1) * (0.9 - r * 0.7), 0, 0.3 - r * 0.3); });
    this.eyes.forEach((g, i) => { const c = i ? 1 : -1; g.g.visible = !dizzy && !cream; if (shock) g.set(1, 0, 0, 0); else if (o.blink) g.set(0); else if (angry) g.set(0.72, c * -0.42, -(o.look || 0), 0, 0.5); else g.set(0.5, 0, -(o.look || 0), 0, 0.2); });
    this.spir.forEach((g) => { g.visible = dizzy && !cream; g.rotation.x = t * 6; });
    this.brows.forEach((g, i) => { const c = i ? 1 : -1; g.visible = !cream; g.rotation.x = c * (angry ? -0.5 : shock ? 0.3 : 0.08); g.position.y = angry ? 6.9 : shock ? 11 : 8.4; });
    this.moue.visible = !angry && !shock && !dizzy; this.dents.visible = angry; this.oh.visible = shock || dizzy; this.joues.visible = r < 0.3;
    if (cream) this.moue.visible = this.dents.visible = this.oh.visible = false;
    this.stache.forEach((g, i) => { g.rotation.x = (i ? -1 : 1) * (angry ? 0.12 + Math.sin(t * 30) * 0.04 : 0); });
    this.cream.visible = cream; this.cream.scale.setScalar(cream ? clamp(o.cream, 0.3, 1) : 1);
    this.bucket.visible = !!o.bucket; this.stars.visible = dizzy; this.stars.rotation.y = t * 5;
    this.phone.visible = pose === 'phone'; this.duster.visible = pose === 'dust'; this.paper.visible = pose === 'sit';
  }
}
