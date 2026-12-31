// La partie en 3D : caméra, maison, personnages, pièges, effets, nuit, mode « 1986 » et infos par-dessus l'image.
import { T, make, toon, starShape, dispose, lerp, clamp, ease, INK, PI } from './kit.js';
import { W, H, SLAB, roomAt } from './house.js';
import { moteur, taille, lumieres, visage } from './studio.js';
import { objet } from './objets.js';
import { Valentin, Alfred } from './perso.js';
import { piece, dehors, tache, Z0 } from './maison.js';
import { ciel } from './papier.js';

const TAU = PI * 2, YAW = 0.72;
const WORDS = {
  banane: 'ZWIIIP !', flaque: 'SPLITCH !', rateau: 'BONK !', tabouret: 'PATATRAS !', seau: 'SPLASH !', tarte: 'SPLAF !',
  ballon: 'BOING !', caillou: 'TOC !', billes: 'OUH LA LA !', colle: 'SCHLOUCK !', coussin: 'PROUUUT !',
};
const CHUTE = { banane: ['slide', 'lie'], flaque: ['slide', 'lie'], billes: ['dance', 'lie'], ballon: ['bonk'], rateau: ['bonk'], caillou: ['bonk'], tarte: ['bonk'], tabouret: ['trip'], seau: ['soaked'], colle: ['stuck'], coussin: ['gene'] };
const DISPLAY = '"Spicy Rice", "Chango", system-ui', TEXT = 'Grandstander, system-ui';
const TAN = Math.tan((14 * PI) / 180);
const P = new T.Vector3(), M4 = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), S3 = new T.Vector3(), C = new T.Color();

/** Petites formes en série (gouttes, étoiles) dessinées d'un coup. */
class Nuee {
  constructor(scene, geo, max) { this.m = new T.InstancedMesh(geo, toon({ rim: 0 }), max); this.m.frustumCulled = false; this.m.setColorAt(0, C.set('#fff')); scene.add(this.m); this.max = max; this.n = 0; }
  put(x, y, z, r, col, rot = 0) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, M4.compose(P.set(x, y, z), Q.setFromEuler(EU.set(0, 0, rot)), S3.setScalar(Math.max(0.01, r)))); this.m.setColorAt(this.n++, C.set(col)); }
  flush() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.n = 0; }
}

export class Vue {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d');
    this.r = moteur();
    this.low = document.createElement('canvas');
    this.retro = false; this.ratio = 2; this.auto = true; this.slow = 0;
    const now = new Date();
    this.xmas = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.camera = new T.PerspectiveCamera(28, 1, 60, 5000);
    this.cam = { x: 0, y: 0, s: 1 };
    this.fx = []; this.doors = new Map(); this.shake = 0; this.pip = null;
  }

  // --- décor d'un niveau ----------------------------------------------------
  reset(game) {
    if (this.scene) { this.scene.background?.dispose(); this.lum.soleil.dispose(); dispose(this.scene); }
    const { level, house } = game, s = this.scene = new T.Scene();
    this.game = game; this.fx = []; this.pip = null; this.shake = 0; this.cam.set = false; this.doors.clear(); this.hides = new Map(); this.vantaux = new Map();
    const nuit = level.night || level.id === 'ven' || level.id === 'libre', soir = level.id === 'soir';
    s.background = nuit ? ciel('#14104f', '#5146b8', true) : soir ? ciel('#5b48b8', '#ffa27a') : ciel('#4db4f2', '#c8effa');
    s.background.wrapS = T.MirroredRepeatWrapping;
    const L = this.lum = lumieres(s, { ombre: 1024 });
    if (level.night) {
      L.ciel.intensity = 0.62; L.ciel.color.set('#8f9bff'); L.ciel.groundColor.set('#3b2f86'); L.soleil.intensity = 0.28; L.soleil.color.set('#a9b4ff');
      this.lueur = new T.PointLight('#ffe2ae', 15000, 230, 2); s.add(this.lueur);
      this.torche = new T.SpotLight('#fff0c4', 60000, 420, 0.42, 0.7, 2); s.add(this.torche, this.torche.target);
      const cone = new T.ConeGeometry(74, 190, 28, 1, true); cone.translate(0, -95, 0); cone.rotateZ(PI / 2);
      const cp = cone.attributes.position, cc = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) cc.fill(cp.getX(i) > 100 ? 0 : 1, i * 3, i * 3 + 3); cone.setAttribute('color', new T.BufferAttribute(cc, 3)); // le faisceau se perd au loin
      this.faisceau = new T.Mesh(cone, new T.MeshBasicMaterial({ color: '#ffefae', vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); s.add(this.faisceau);
    } else this.lueur = this.torche = this.faisceau = null;
    s.add(dehors(house, this.xmas, nuit));
    // les pièces : celles qu'on voit d'abord, les autres une par image
    this.file = house.rooms.flat().sort((a, b) => this.loin(a) - this.loin(b)); this.pieces = [];
    for (let i = 0; i < 4 && this.file.length; i++) this.batir();
    this.v = new Valentin(); this.a = new Alfred(); this.a.lamp.visible = !!level.night;
    this.ov = tache(34, 24); this.oa = tache(52, 34);
    s.add(this.v.root, this.a.root, this.ov, this.oa);
    this.va = -YAW; this.aa = -(PI - YAW); this.az = 0; this.va2 = 1;
    this.yeux = make((b) => { for (const x of [-4.4, 4.4]) { b.sph(4, '#fffdf8', { x, sy: 1.25, sz: 0.5, plat: true }); b.sph(2, '#1d1630', { x: x + 0.6, z: 1.6, sy: 1.2, sz: 0.4, plat: true }); } }, { ombre: false }); s.add(this.yeux);
    this.rateau = objet('rateau'); this.colle = make((b) => b.cyl(30, 32, 1.4, '#eaf7b4', { y: 0.7, sz: 0.6, plat: true }), { ombre: false }); s.add(this.rateau, this.colle);
    this.pieges = new Map();
    this.gouttes = new Nuee(s, new T.SphereGeometry(1, 9, 7), 160); this.etoiles = new Nuee(s, new T.ExtrudeGeometry(starShape(1), { depth: 0.35, bevelEnabled: false }), 90);
    if (this.xmas) {
      const n = 260, p = new Float32Array(n * 3); this.neigeH = house.nf * H + 500;
      for (let i = 0; i < n; i++) p.set([-500 + ((i * 197.3) % (house.width + 1000)), ((i * 71.7) % this.neigeH) - 40, -120 - ((i * 37) % 260)], i * 3);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      this.neige = new T.Points(g, new T.PointsMaterial({ color: '#fff', size: 5, transparent: true, opacity: 0.9 })); this.neige.frustumCulled = false; s.add(this.neige);
    } else this.neige = null;
  }
  loin(r) { const { v } = this.game; return Math.abs((r.c + 0.5) * W - v.x) + Math.abs(r.f - v.f) * H * 1.2; }
  /** Construit la pièce i de la file (par défaut la plus proche). */
  batir(i = 0) {
    const r = this.file.splice(i, 1)[0], h = this.game.house;
    const g = piece(r, h.links.filter((l) => l.c === r.c && (l.f === r.f || l.f === r.f - 1)), { noel: this.xmas, premier: r.c === 0, dernier: r.c === h.nc - 1 });
    g.position.set(r.c * W, r.f * H, 0); this.scene.add(g); this.pieces.push(g);
    for (const d of g.userData.doors) this.vantaux.set(`${d.f}:${d.x}`, d.v);
    for (const q of g.userData.hides) this.hides.set(q.id, q.pair);
  }

  // --- effets -----------------------------------------------------------------
  on(e) {
    const y = (e.f ?? 0) * H;
    const add = (o) => this.fx.push({ t: 0, d: 0.7, x: e.x, y: y + 40, z: 12, vx: 0, vy: 0, vz: 0, g: 0, ...o });
    const burst = (n, o) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 50 + Math.random() * 120; add({ k: 'dot', vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, vz: Math.random() * 90, g: -420, d: 0.5 + Math.random() * 0.4, r: 2 + Math.random() * 3, ...o }); } };
    if (e.type === 'hit') {
      for (const p of this.fx) if (p.text) p.y += 48; // les farces en série s'empilent
      add({ k: 'word', text: WORDS[e.item], d: 1.3, y: y + 164, vy: 10 });
      add({ k: 'pts', text: `+${e.pts}${e.mult > 1 ? `  x${e.mult}` : ''}`, d: 1.7, y: y + 134, vy: 14 });
      if (e.item === 'seau' || e.item === 'flaque') burst(26, { col: '#5ccbf0', y: y + (e.item === 'seau' ? 100 : 8) });
      else if (e.item === 'tarte') burst(18, { col: '#fff8ea', y: y + 95 });
      else if (e.item === 'coussin') for (let i = 0; i < 6; i++) add({ k: 'puff', x: e.x + 10, y: y + 26, vx: 30 + i * 16, vy: 10 + i * 7, d: 1, col: '#c6e88a', r: 7 });
      else burst(10, { k: 'star', col: '#ffd45c', y: y + 70, r: 6 });
      if (!this.calm) this.shake = 0.3;
      if (!this.visible(e.x, y + 50)) { this.pip = { t: 2.4, room: e.room }; for (const p of this.fx) if (p.text && !p.t) p.pip = p.k === 'word' ? 42 : 74; }
    }
    if (e.type === 'self') { burst(e.item === 'seau' ? 18 : 7, e.item === 'seau' ? { col: '#5ccbf0' } : { k: 'star', col: '#ffd45c', r: 5 }); add({ k: 'word', text: 'OUPS !', y: y + 82, vy: 14, d: 1 }); }
    if (e.type === 'pickup') { add({ k: 'fly', item: e.item, y: y + 16, vy: 80, d: 0.4 }); burst(5, { k: 'star', col: '#fff6d0', y: y + 20, r: 3.4 }); }
    if (e.type === 'place') for (let i = 0; i < 5; i++) add({ k: 'puff', y: y + 4, vx: (i - 2) * 30, vy: 14, vz: 20, d: 0.4, col: '#ffffff', r: 5 });
    if (e.type === 'splat') burst(9, { col: '#fff8ea', y: y + 4 });
    if (e.type === 'noise') add({ k: 'word', text: 'toc toc', y: y + 26, vy: 12, d: 0.9, small: true });
    if (e.type === 'spill') add({ k: 'fly', item: e.item, y: y + 20, vx: (Math.random() - 0.5) * 220, vy: 160, vz: 40, g: -380, d: 0.9 });
    if (e.type === 'door') this.doors.set(`${e.f}:${Math.round(e.x)}`, 0.7);
    if (e.type === 'caught' && !this.calm) this.shake = 0.4;
  }

  // --- caméra -------------------------------------------------------------------
  resize() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (this.w !== r.width || this.h !== r.height || this.cv.width !== Math.round(r.width * this.dpr)) {
      this.w = r.width; this.h = r.height; this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
      this.cam.s = Math.min(this.w / 330, this.h / 236, 1.9);
    }
    const k = Math.min(window.devicePixelRatio || 1, this.ratio);
    taille(Math.round(this.w * k), Math.round(this.h * k));
  }
  /** Place la caméra pour voir `vh` unités de haut autour de (x, y). */
  viser(cam, x, y, vh, aspect) {
    const d = vh / 2 / TAN;
    cam.position.set(x, y + d * 0.13, d); cam.lookAt(x, y, 0);
    if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
  }
  ecran(x, y, z = 0) { P.set(x, y, z).project(this.camera); return [(P.x * 0.5 + 0.5) * this.w, (0.5 - P.y * 0.5) * this.h]; }
  visible(x, y) { if (!this.w) return true; const [px, py] = this.ecran(x, y); return px > -24 && px < this.w + 24 && py > -12 && py < this.h + 12; }
  /** Ce que désigne le doigt : un objet, une porte, une armoire, ou un point du sol. */
  pick(px, py) {
    const { traps, house } = this.game;
    let best = null, d = 34;
    const test = (x, f, y, z, rx, ry) => { const [a, b] = this.ecran(x, f * H + y, z), s = this.cam.s, q = Math.hypot(Math.max(0, Math.abs(a - px) - rx * s), Math.max(0, Math.abs(b - py) - ry * s)); if (q < d) { d = q; best = { x, f }; } };
    for (const t of traps) if (t.st === 'loose') test(t.x, t.f, 14, 0, 6, 6);
    if (best) return best;
    d = 4;
    for (const l of house.links) for (const f of [l.f, l.f + 1]) test(l.x, f, 60, Z0, 22, 56);
    for (const m of house.furniture) if (m.hide) test(m.x, m.f, 54, Z0 + 38, 26, 50);
    if (best) return best;
    P.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    const k = -this.camera.position.z / P.z;
    return { x: this.camera.position.x + P.x * k, f: Math.floor((this.camera.position.y + P.y * k + SLAB) / H) };
  }

  // --- une image ------------------------------------------------------------------
  frame(dt, paused) {
    this.resize();
    const g = this.game;
    if (!g || !this.w) return;
    this.mesure(dt, paused);
    const { v } = g, { cam } = this;
    if (!paused) {
      for (const p of this.fx) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t >= p.d && p.o) p.o.removeFromParent(); }
      this.fx = this.fx.filter((p) => p.t < p.d);
      for (const [k, t] of this.doors) { this.porte(k, t); t - dt <= 0 ? (this.porte(k, 0), this.doors.delete(k)) : this.doors.set(k, t - dt); }
      this.shake = Math.max(0, this.shake - dt);
      if (this.pip && (this.pip.t -= dt) <= 0) this.pip = null;
    }
    // caméra : Valentin un peu sous le centre, on montre surtout l'étage du dessus
    const half = this.w / 2 / cam.s, hh = this.h / 2 / cam.s, width = g.house.width, top = g.house.nf * H + 84, bottom = -SLAB - 26;
    const tx = width + 40 < half * 2 ? width / 2 : clamp(v.x + v.dir * 34, half - 20, width + 20 - half);
    const base = v.f * H + 74 + (hh > 170 ? 44 : 0), ty = top - bottom < hh * 2 ? bottom + hh : clamp(base, bottom + hh, top - hh);
    const k = cam.set ? ease(dt, 5) : 1;
    cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, k); cam.set = true;
    const sh = this.shake, sx = sh ? Math.sin(g.t * 90) * sh * 9 : 0, sy = sh ? Math.cos(g.t * 70) * sh * 6 : 0;
    this.viser(this.camera, cam.x + sx, cam.y + sy, hh * 2, this.w / this.h);

    this.scene.background.repeat.x = (this.w / this.h) * 2; // le ciel garde ses proportions
    this.construire(g, half, hh);

    this.acteurs(g, dt);
    if (this.neige && !this.calm && !paused) { const p = this.neige.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (22 + (i % 5) * 9); if (y < -40) y += this.neigeH; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(g.t + i) * dt * 8); } p.needsUpdate = true; }
    this.rendu(g);
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
    if (this.retro) {
      const pw = 3, ph = 1.5, l = this.low, w = Math.ceil(this.w / pw), h = Math.ceil(this.h / ph);
      if (l.width !== w || l.height !== h) { l.width = w; l.height = h; }
      const q = l.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(1 / pw, 0, 0, 1 / ph, 0, 0); this.dessus(q, g);
      c.imageSmoothingEnabled = false; c.drawImage(l, 0, 0, this.w / pw, this.h / ph, 0, 0, this.cv.width, this.cv.height);
    } else { c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.dessus(c, g); }
  }

  /** Les pièces visibles tout de suite, puis une autre par image, la plus proche d'abord. */
  construire(g, half, hh) {
    const { cam, file } = this, marge = 40;
    const dedans = (r, x, y, w, h) => r.c * W < x + w && (r.c + 1) * W > x - w && r.f * H < y + h && (r.f + 1) * H > y - h;
    for (let i = file.length - 1; i >= 0; i--) if (dedans(file[i], cam.x, cam.y, half + marge, hh + marge) || (this.pip && dedans(file[i], g.a.x, g.a.f * H + 72, 130, 90))) this.batir(i);
    if (file.length) { let k = 0; for (let i = 1; i < file.length; i++) if (this.loin(file[i]) < this.loin(file[k])) k = i; this.batir(k); }
  }

  /** Sur un téléphone lent, on baisse la finesse de l'image plutôt que la fluidité. */
  mesure(dt, paused) {
    if (!this.auto || paused || this.file.length) return;
    this.slow = lerp(this.slow, dt > 0.024 ? 1 : 0, 0.02);
    if (this.slow < 0.6) return;
    this.slow = 0;
    if (this.ratio > 1) this.ratio = Math.max(1, this.ratio - 0.4); else if (this.lum.soleil.castShadow) this.lum.soleil.castShadow = false;
  }

  porte(k, t) { const v = this.vantaux.get(k); if (v) v.rotation.y = -1.75 * (t ? Math.min(1, Math.sin((1 - t / 0.7) * PI) * 1.3) : 0); }

  acteurs(g, dt) {
    const { v, a, t } = g;
    const vers = (dir, yaw = YAW) => (dir > 0 ? -yaw : -(PI - yaw)); // le demi-tour passe face à la caméra
    // --- Valentin
    const V = this.v.root; let vx = v.x, vy = v.f * H, vz = 0, ry = vers(v.dir), rz = 0, show = true, sc = 1;
    let pose = v.vx ? 'run' : 'idle';
    if (v.z > 0) { pose = 'jump'; vy += v.z; }
    if (v.st === 'stun') pose = 'stun';
    if (v.st === 'door') { const k = clamp(Math.abs(v.t - 0.22) / 0.22, 0, 1), dedans = v.t < 0.22; vz = (Z0 + 8) * (1 - k); ry = dedans ? PI / 2 : -PI / 2; show = k > 0.16; sc = 0.88 + 0.12 * k; pose = 'run'; }
    if (v.st === 'hidden') show = false;
    if (v.st === 'caught') {
      const k = clamp(a.t / 0.35, 0, 1), w = Math.sin(a.t * 18);
      vx = lerp(v.x, a.x + a.dir * 28, k); vy = a.f * H + lerp(0, 99, k) + w * 4 * k; vz = 24 * k; ry = lerp(ry, PI / 2, k); rz = PI * k + w * 0.16 * k; pose = 'hang';
    }
    if (v.safe > 0 && v.st === 'free' && !this.calm) show &&= Math.sin(t * 26) > -0.45;
    this.va = v.st === 'free' || v.st === 'stun' ? lerp(this.va, ry, ease(dt, 16)) : ry;
    V.position.set(vx, vy, vz); V.rotation.set(0, this.va, rz); V.scale.setScalar(sc); V.visible = show;
    const pres = a.anger > 0 && a.f === v.f && Math.abs(a.x - v.x) < 170;
    this.v.update({ pose, p: v.phase, t, scared: pres, look: a.f === v.f && Math.abs(a.x - v.x) < 200 && Math.sign(a.x - v.x) !== v.dir ? 0.5 * v.dir : 0 });
    this.ov.visible = show && v.st !== 'caught'; this.ov.position.set(v.x, v.f * H + 0.5, vz); this.ov.scale.set(34 - v.z * 0.2, 24 - v.z * 0.14, 1);
    this.yeux.visible = v.st === 'hidden';
    if (v.st === 'hidden') { this.yeux.position.set(v.hide.x + Math.sign(a.x - v.x) * 0.8, v.f * H + 56, Z0 + 45); this.yeux.scale.set(1.3, t % 3 < 0.12 ? 0.13 : 1.3, 1.3); }
    for (const [id, pair] of this.hides) { const o = v.st === 'hidden' && v.hide.id === id ? 0.85 : 0; pair.forEach((q, i) => { q.rotation.y = lerp(q.rotation.y, (i ? 1 : -1) * o, ease(dt, 14)); }); }

    // --- Alfred
    const red = clamp(a.anger / 11, 0, 1), A = this.a.root;
    const o = { t, p: a.phase, red, mood: a.anger > 0 ? 'colere' : 'calme', cream: a.blind > 0 ? a.blind / 0.6 : 0, blink: t % 3.7 < 0.13, pose: 'idle' };
    let ax = a.x, az = 0, ary = vers(a.dir), ashow = true, asc = 1;
    this.rateau.visible = this.colle.visible = false;
    if (a.st === 'hit') {
      const h = a.hit, k = h.t / h.d, seq = CHUTE[h.type];
      o.k = k; o.mood = k < 0.35 ? 'choc' : 'sonne'; o.red = red * k; o.pose = seq[(h.type === 'billes' ? k < 0.7 : h.t < h.slide) ? 0 : seq.length - 1];
      if (h.type === 'colle' || h.type === 'coussin') o.mood = 'choc';
      if (h.type === 'coussin') { o.red = 0.75; az = -44; ary = -0.9; }
      if (h.type === 'seau') o.bucket = k < 0.72;
      if (h.type === 'tarte') o.cream = 1;
      if (o.pose === 'slide' || o.pose === 'lie' || o.pose === 'trip') ary = vers(a.dir, 0.42);
      if (h.type === 'rateau' && k < 0.45) { this.rateau.visible = true; this.rateau.position.set(a.x + a.dir * 24, a.f * H, 14); this.rateau.rotation.set(0, a.dir > 0 ? PI - 0.3 : 0.3, -1.3 + k, 'YXZ'); }
      if (h.type === 'colle') { this.colle.visible = true; this.colle.position.set(a.x, a.f * H, 0); }
    } else if (a.st === 'catch') o.pose = 'grab';
    else if (a.st === 'task') { o.pose = a.task; if (a.task === 'sit') { az = -44; ary = -0.9; } else if (a.task === 'phone') az = -8; }
    else if (a.st === 'walk' && a.vx) o.pose = a.blind > 0 ? 'blind' : a.anger > 0 ? 'run' : 'walk';
    if (a.st === 'door') { const d = (a.anger > 0 ? 0.34 : 0.6) / 2, k = clamp(Math.abs(a.t - d) / d, 0, 1); az = (Z0 + 8) * (1 - k); ary = a.t < d ? PI / 2 : -PI / 2; ashow = k > 0.16; asc = 0.9 + 0.1 * k; o.pose = a.anger > 0 ? 'run' : 'walk'; }
    this.aa = a.st === 'door' ? ary : lerp(this.aa, ary, ease(dt, 12)); this.az = a.st === 'door' ? az : lerp(this.az, az, ease(dt, 9));
    A.position.set(ax, a.f * H, this.az); A.rotation.y = this.aa; A.scale.setScalar(asc); A.visible = ashow;
    this.a.update(o, dt);
    this.oa.visible = ashow; this.oa.position.set(ax, a.f * H + 0.5, this.az);
    if (a.wet > 0 && ashow) for (let i = 0; i < 6; i++) { const k = (t * 1.7 + i / 6) % 1; this.gouttes.put(ax - 15 + i * 6, a.f * H + 78 - k * 70, 14, 1.9, '#5ccbf0'); }
    if (red > 0.35 && ashow && a.st !== 'hit' && !this.calm) for (let i = 0; i < 6; i++) { const k = (t * 1.5 + i / 6) % 1, s = i % 2 ? 1 : -1; this.gouttes.put(ax + s * (13 + k * 15), a.f * H + 94 + k * 20, this.az, 4.4 * (1 - k) * red, '#ffffff'); }
    if (this.torche) {
      const on = a.st !== 'hit' && ashow, y = a.f * H + 62;
      this.lueur.position.set(v.x, v.f * H + 66, 74); this.torche.visible = this.faisceau.visible = on;
      this.torche.position.set(ax + a.dir * 14, y, 22); this.torche.target.position.set(ax + a.dir * 190, y - 34, -14);
      this.faisceau.position.copy(this.torche.position); this.faisceau.rotation.set(0, a.dir > 0 ? 0 : PI, -0.12);
    }

    // --- objets et pièges
    const vus = new Set();
    for (const q of g.traps) {
      vus.add(q.id);
      let m = this.pieges.get(q.id);
      if (!m) { m = new T.Group().add(objet(q.type)); m.scale.setScalar(1.18); if (q.type !== 'flaque') { m.sol = tache(34, 22); this.scene.add(m.sol); } this.scene.add(m); this.pieges.set(q.id, m); }
      const y = q.f * H, r = m.children[0];
      if (m.sol) { m.sol.visible = !q.high && q.seat == null; m.sol.position.set(q.x, y + 0.5, 0); }
      r.rotation.set(0, 0, 0);
      if (q.high) { m.position.set(q.x, y + 119, Z0 + 16); r.rotation.z = Math.sin(t * 3) * 0.05 + 0.12; }
      else if (q.seat != null) { m.position.set(q.x + 4, y + 33, Z0 + 32); r.rotation.y = -0.9; }
      else if (q.st === 'loose') { const b = Math.abs(Math.sin(t * 3 + q.id)) * 6; m.position.set(q.x, y + 4 + b, 0); r.rotation.y = -0.5 + Math.sin(t * 1.4 + q.id) * 0.5; const k = (t * 1.2 + q.id * 0.37) % 1; this.etoiles.put(q.x - 15 + ((q.id * 7) % 30), y + 20 + k * 14, 16, Math.sin(k * PI) * 4.4, '#fff6c8', k * 2); }
      else if (q.st === 'fly') { m.position.set(q.x, y + q.z + 4, 0); r.rotation.z = q.type === 'tarte' ? -Math.sign(q.vx) * 1.1 : -t * 9 * Math.sign(q.vx); }
      else { m.position.set(q.x, y, 2); r.rotation.y = -0.4; }
      m.scale.setScalar(q.fresh > 0 ? 0.9 : 1.18);
    }
    for (const [id, m] of this.pieges) if (!vus.has(id)) { m.removeFromParent(); m.sol?.removeFromParent(); this.pieges.delete(id); }

    for (const p of this.fx) {
      const k = p.t / p.d;
      if (p.k === 'dot') this.gouttes.put(p.x, p.y, p.z, p.r * (1 - k * 0.7), p.col);
      else if (p.k === 'puff') this.gouttes.put(p.x, p.y, p.z, p.r * (1 + k) * (1 - k * k), p.col);
      else if (p.k === 'star') this.etoiles.put(p.x, p.y, p.z, p.r * (1 - k), p.col, p.t * 6);
      else if (p.k === 'fly') { if (!p.o) { p.o = new T.Group().add(objet(p.item)); this.scene.add(p.o); } p.o.position.set(p.x, p.y, p.z); p.o.rotation.z = p.g ? p.t * 8 : 0; p.o.scale.setScalar(1.18 * (1 - k * 0.6)); }
    }
    this.gouttes.flush(); this.etoiles.flush();
  }

  rendu(g) {
    const { r, camera, lum } = this, cw = r.domElement.width, ch = r.domElement.height;
    const cible = (x, y) => { lum.soleil.target.position.set(x, y, 0); lum.soleil.position.set(x - 190, y + 330, 420); };
    let w = cw, h = ch, rt = null;
    if (this.retro) {
      w = Math.ceil(this.w / 3); h = Math.ceil(this.h / 1.5);
      if (!this.rt) {
        this.rt = new T.WebGLRenderTarget(w, h, { magFilter: T.NearestFilter, minFilter: T.NearestFilter });
        // 27 couleurs de l'Amstrad CPC : trois niveaux par canal
        this.crt = new T.Scene(); this.crt.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
          uniforms: { t: { value: this.rt.texture } }, depthTest: false, depthWrite: false,
          vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
          fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ vec3 c = pow(texture2D(t, u).rgb, vec3(0.4545)); gl_FragColor = vec4(step(0.3, c) * 0.5 + step(0.74, c) * 0.5, 1.0); }',
        })));
      }
      if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
      rt = this.rt;
    }
    const passe = (cam, x, y, pw, ph) => {
      if (rt) { rt.viewport.set(x, y, pw, ph); rt.scissor.set(x, y, pw, ph); rt.scissorTest = true; r.setRenderTarget(rt); } else { r.setRenderTarget(null); r.setViewport(x, y, pw, ph); r.setScissor(x, y, pw, ph); r.setScissorTest(true); }
      r.render(this.scene, cam);
    };
    cible(this.cam.x, this.cam.y); passe(camera, 0, 0, w, h);
    if (this.pip) {
      const b = this.cadre(), sx = w / this.w, sy = h / this.h;
      this.camPip ??= new T.PerspectiveCamera(28, 1, 60, 5000);
      this.viser(this.camPip, g.a.x, g.a.f * H + 72, 160, b.w / b.h); cible(g.a.x, g.a.f * H + 72);
      passe(this.camPip, Math.round(b.x * sx), Math.round((this.h - b.y - b.h) * sy), Math.round(b.w * sx), Math.round(b.h * sy));
    }
    if (rt) { r.setRenderTarget(null); r.setViewport(0, 0, cw, ch); r.setScissorTest(false); this.plat ??= new T.Camera(); r.render(this.crt, this.plat); }
    r.setScissorTest(false);
  }
  cadre() { const w = Math.min(190, this.w * 0.48); return { x: this.w - w - 10, y: 12, w, h: w * 0.68 }; }

  // --- par-dessus l'image : mots, bulles, plan, repère d'Alfred -------------------
  text(c, s, x, y, size, fill, font = DISPLAY, lw = 5) {
    c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
  }
  dessus(c, g) {
    const { a, v, house } = g, s = Math.max(0.9, Math.min(1.4, this.cam.s));
    for (const p of this.fx) {
      if (!p.text) continue;
      const k = p.t / p.d, size = (p.small ? 16 : p.k === 'word' ? 34 : 25) * s;
      c.font = `${size}px ${DISPLAY}`;
      const half = c.measureText(p.text).width / 2 + 12; let [x, y] = this.ecran(p.x, p.y, 20);
      if (p.pip) { const b = this.cadre(); x = b.x + b.w / 2; y = b.y + b.h + p.pip * s; } // farce hors champ : on écrit sous la vignette
      x = this.w > half * 2 ? clamp(x, half, this.w - half) : this.w / 2; y = clamp(y, 24, this.h - 20);
      const z = Math.min(1, p.t / 0.12) * (1 + Math.max(0, 0.25 - p.t) * 1.2);
      c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, (1 - k) * 4); c.scale(z, z); if (p.k === 'word' && !p.small) c.rotate(-0.09);
      this.text(c, p.text, 0, 0, size, p.k === 'word' ? '#ffd91f' : '#fff', DISPLAY, 6); c.restore();
    }
    if (a.say && a.st !== 'door' && this.visible(a.x, a.f * H + 80)) { const [x, y] = this.ecran(a.x, a.f * H + (a.st === 'task' && a.task === 'sit' ? 104 : 122), this.az); this.bulle(c, x, Math.max(36, y), a.say.text); }

    // plan de la maison
    const cw = 13, ch = 9, m = 10, mw = house.nc * cw, mh = house.nf * ch;
    const rond = (x, y, r, col, lw = 1.6) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
    c.save(); c.translate(m, m); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-4, 6); c.lineTo(mw / 2, -5); c.lineTo(mw + 4, 6); c.closePath(); c.fillStyle = '#c23a2a'; c.fill(); c.stroke(); c.translate(0, 7);
    c.beginPath(); c.roundRect(-2, -1, mw + 4, mh + 3, 2); c.fillStyle = INK; c.fill(); c.stroke();
    for (const row of house.rooms) for (const r of row) { c.fillStyle = r === roomAt(house, v.x, v.f) ? '#fff' : r.theme.a; c.fillRect(r.c * cw + 0.7, (house.nf - 1 - r.f) * ch + 0.7, cw - 1.4, ch - 1.4); }
    const dot = (o, col, r) => rond((o.x / W) * cw, (house.nf - o.f - 0.5) * ch, r, col);
    dot(v, '#ffb92b', 3); dot(a, `#${C.set('#ffffff').lerp(new T.Color('#f0101c'), clamp(a.anger / 6, 0, 1)).getHexString()}`, a.anger > 0 ? 3.4 + Math.sin(g.t * 14) * 0.7 : 3);
    c.restore();

    const red = clamp(a.anger / 11, 0, 1);
    if (this.pip) {
      const b = this.cadre();
      c.save(); c.translate(b.x, b.y); c.beginPath(); c.roundRect(-1, -1, b.w + 2, b.h + 2, 6); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#ffd91f'; c.stroke();
      this.text(c, this.pip.room, b.w / 2, b.h + 3, 16, '#fff'); c.restore();
    } else if (!this.visible(a.x, a.f * H + 60)) {
      const [qx, qy] = this.ecran(a.x, a.f * H + 50), px = clamp(qx, 32, this.w - 32), py = clamp(qy, 78, this.h - 36), ang = Math.atan2(qy - py, qx - px);
      c.save(); c.translate(px, py);
      c.save(); c.rotate(ang); c.beginPath(); c.moveTo(18, -9); c.lineTo(30, 0); c.lineTo(18, 9); c.closePath(); c.fillStyle = red > 0 ? '#f0101c' : '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.restore();
      rond(0, 0, 21, red > 0 ? '#ffd91f' : '#cfe8ff', 2.6); c.drawImage(this.tete(a, red), -18, -21, 36, 40); c.restore();
    }
  }
  tete(a, red) { return visage(a.st === 'hit' ? 'sonne' : a.anger > 0 ? 'colere' : 'calme', red, a.blind > 0); }
  bulle(c, x, y, text) {
    c.font = `700 15px ${TEXT}`;
    const w = c.measureText(text).width + 22, bx = clamp(x - w / 2, 6, Math.max(6, this.w - w - 6)), px = clamp(x, bx + 14, bx + w - 14);
    c.lineWidth = 2.6; c.strokeStyle = INK; c.lineJoin = 'round'; c.fillStyle = '#fff';
    c.beginPath(); c.roundRect(bx, y - 28, w, 28, 12); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(px - 6, y - 1); c.lineTo(px + 2, y + 10); c.lineTo(px + 7, y - 1); c.fill(); c.stroke(); c.fillRect(px - 6, y - 4, 13, 3.6);
    c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, bx + 11, y - 13);
  }
}
