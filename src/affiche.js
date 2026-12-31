// L'écran-titre en 3D : le couloir rayé, Valentin et son seau, Alfred hors de lui dans l'encadrement de la porte.
import { T, make, toon, lerp, PI } from './kit.js';
import { moteur, taille, lumieres } from './studio.js';
import { objet } from './objets.js';
import { Valentin, Alfred } from './perso.js';
import { tache } from './maison.js';

let S = null;
function decor(noel) {
  const s = new T.Scene(); lumieres(s, { ombre: 1024 });
  s.background = new T.Color('#2a1a5e');
  const plan = (w, h, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), toon({ color: c, rim: 0 })); m.receiveShadow = true; s.add(m); return m; };
  plan(1600, 700, '#fff3e4').position.set(0, 350, -120);
  const sol = plan(1600, 520, '#2f9c94'); sol.rotation.x = -PI / 2; sol.position.z = 140;
  s.add(make((b) => {
    for (let x = -790; x < 800; x += 46) if (Math.abs(x - 72) > 60) b.box(20, 700, 1, '#e2504a', { x, y: 350, z: -119.4, r: 0.3, seg: 1, plat: true });
    b.block(560, 16, 5, '#fff8ea', { x: -258, z: -118, r: 1.6 }); b.block(660, 16, 5, '#fff8ea', { x: 452, z: -118, r: 1.6 });
    // tapis
    b.cyl(150, 150, 2, '#c8364a', { y: 1, z: 40, sz: 0.55, seg: 44, plat: true }); b.cyl(132, 132, 2.4, '#ffd577', { y: 1.2, z: 40, sz: 0.53, seg: 44, plat: true }); b.cyl(124, 124, 2.8, '#c8364a', { y: 1.4, z: 40, sz: 0.52, seg: 44, plat: true });
    // porte ouverte
    for (const x of [-48, 48]) b.block(12, 190, 14, '#a8693a', { x: 72 + x, z: -114, r: 3 }); b.block(118, 14, 18, '#a8693a', { x: 72, y: 184, z: -114, r: 4 });
    b.block(86, 186, 1, '#241545', { x: 72, z: -118.6, r: 0.2, seg: 1, plat: true });
    b.at({ x: 116, z: -108, ry: 1.0 }, () => { b.block(82, 182, 6, '#b8341f', { x: 41, r: 1.6 }); for (const y of [50, 132]) b.box(58, 62, 2.4, '#dd5a3d', { x: 41, y, z: 3, r: 2 }); b.sph(5, '#ffc933', { x: 12, y: 92, z: 7 }); });
    // console, vase, tableau
    b.at({ x: -118, z: -88 }, () => { for (const x of [-24, 24]) b.rod([x, 0, 0], [x * 0.9, 62, 0], 3, '#8c4a1d'); b.block(70, 7, 30, '#c06f33', { y: 60, r: 3 }); b.lathe([[0, 67], [7, 67], [12, 80], [7, 94], [10, 99], [0, 99]], '#5cc3e8'); for (const [x, y, c] of [[-10, 118, '#ff8aa6'], [9, 122, '#ffd45c'], [0, 132, '#fff8ea']]) { b.rod([0, 96, 0], [x, y, 0], 1, '#2f8a55'); b.sph(7.4, c, { x, y }); } });
    b.box(74, 58, 5, '#f3c04b', { x: -118, y: 196, z: -117, r: 2.4 }); b.box(62, 46, 3, '#9fd6e6', { x: -118, y: 196, z: -114.6, plat: true }); b.ext([[-29, 0], [-12, 20], [2, 6], [12, 14], [29, 0]], 1.4, '#5fb86a', { x: -118, y: 174, z: -112, b: 0 });
  }, { ombre: false }));
  const v = new Valentin(), a = new Alfred(), seau = new T.Group().add(objet('seau')), ban = objet('banane');
  v.root.position.set(-46, 2, 92); v.root.scale.setScalar(1.75); a.root.position.set(62, 0, -44); a.root.scale.setScalar(1.55);
  seau.scale.setScalar(1.4); ban.position.set(66, 3, 118); ban.scale.setScalar(1.35); ban.rotation.y = 0.4;
  const o1 = tache(84, 60), o2 = tache(100, 70), o3 = tache(50, 36); o1.position.set(-46, 3.2, 92); o2.position.set(62, 3.2, -44); o3.position.set(66, 3.2, 118);
  s.add(v.root, a.root, seau, ban, o1, o2, o3);
  const gouttes = [0, 1, 2, 3].map(() => { const g = make((b) => b.sph(2.2, '#5ccbf0', { sy: 1.3, plat: true })); s.add(g); return g; });
  const lampes = [];
  if (noel) {
    const n = 26, c = ['#ffd45c', '#5cc3e8', '#ff8aa6', '#7fd069', '#e2504a'], y = (x) => 262 - 26 * Math.abs(Math.sin((x / 88) * PI));
    s.add(make((b) => b.tube(Array.from({ length: 81 }, (_, i) => { const x = -220 + i * 5.5; return [x, y(x), -98]; }), 1.8, '#2f8a55', { n: 160, seg: 6 }), { ombre: false }));
    for (let i = 0; i < n; i++) { const x = -218 + i * 17.4, m = new T.Mesh(new T.SphereGeometry(5, 12, 9), new T.MeshBasicMaterial({ color: c[i % 5] })); m.scale.y = 1.25; m.position.set(x, y(x) - 7, -96); m.base = new T.Color(c[i % 5]); s.add(m); lampes.push(m); }
  }
  return { s, v, a, seau, gouttes, lampes, cam: new T.PerspectiveCamera(28, 1, 40, 3000) };
}

/** Dessine l'affiche dans son cadre. logoBottom : bas du titre, pour ne pas cacher les héros. */
export function affiche(boite, t, noel, logoBottom) {
  const r = boite.getBoundingClientRect();
  if (!r.width || !r.height) return;
  S ??= decor(noel);
  const R = moteur(), k = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * k), h = Math.round(r.height * k);
  taille(w, h); R.setRenderTarget(null); R.setViewport(0, 0, w, h); R.setScissorTest(false);
  const cote = r.width < innerWidth - 10; // en paysage, le logo est à côté
  const libre = Math.max(120, cote ? r.height * 0.94 : r.height - logoBottom + r.top), haut = 246; // hauteur utile, en unités
  const u = Math.min(libre / haut, r.width / 236), vh = r.height / u, d = vh / 2 / Math.tan((14 * PI) / 180);
  const cy = vh / 2 - 46 - Math.max(0, libre / u - haut) * 0.35;
  S.cam.aspect = r.width / r.height; S.cam.updateProjectionMatrix(); S.cam.position.set(0, cy + d * 0.16, d); S.cam.lookAt(0, cy, 0);

  const { v, a, seau } = S;
  v.root.rotation.y = -(PI - 1.0) + Math.sin(t * 0.8) * 0.05; v.root.position.y = 3 + Math.abs(Math.sin(t * 2.6)) * 1.6;
  v.update({ pose: 'carry', p: t * 5, t, look: 0.25 });
  v.root.updateMatrixWorld(true); v.arms[1].bout.getWorldPosition(seau.position); seau.position.y -= 44; seau.position.x += 2; seau.rotation.z = Math.sin(t * 5) * 0.12;
  a.root.rotation.y = lerp(-1.25, -1.15, Math.sin(t * 2)); a.update({ pose: 'run', p: t * 9, t, red: 0.86 + Math.sin(t * 2) * 0.14, mood: 'colere' });
  S.gouttes.forEach((g, i) => { const q = (t * 1.1 + i / 4) % 1; g.position.set(seau.position.x + (i % 2 ? 1 : -1) * (13 + q * 12), seau.position.y + 26 + Math.sin(q * PI) * 14 - q * 34, seau.position.z + 8); g.scale.setScalar(1 - q * 0.6); });
  S.lampes.forEach((m, i) => m.material.color.copy(m.base).multiplyScalar(Math.sin(t * 3 + i * 2) > -0.3 ? 1 : 0.45));
  R.render(S.s, S.cam);
}
