// Les objets en 3D, posés sur y = 0, environ 30 unités de haut au plus.
import { make, starShape, PI } from './kit.js';

const WOOD = '#c9783a', WOOD2 = '#93501f';

const ART = {
  banane(b) {
    const peel = (ry) => b.at({ ry }, () => {
      b.tube([[0, 13, 0], [5, 11.5, 0], [10, 6, 0], [16, 1.6, 0]], 2.7, '#ffd91f', { n: 10, sz: 1.25 });
      b.sph(2.4, '#8a5a1c', { x: 16.4, y: 1.7, seg: 8, seg2: 6 });
    });
    for (let i = 0; i < 4; i++) peel(i * PI / 2 + 0.5);
    b.cyl(2.2, 4.2, 7, '#ffe35a', { y: 15 }); b.cyl(1.5, 2, 4, '#8a5a1c', { y: 20 });
  },
  rateau(b) {
    b.rod([-26, 2, 0], [14, 2, 0], 1.7, WOOD);
    b.box(4, 4, 26, '#e5352c', { x: 15, y: 2.4 });
    for (let i = -3; i <= 3; i++) b.rod([15.5, 3, i * 3.7], [17.5, 11, i * 3.9], 1, '#b9c2d6', { seg: 6 });
  },
  tabouret(b) {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.rod([x * 11, 0, z * 9], [x * 7, 20, z * 6], 1.9, WOOD2);
    b.rod([-9, 8, 7.6], [9, 8, 7.6], 1.2, WOOD); b.rod([-9, 8, -7.6], [9, 8, -7.6], 1.2, WOOD);
    b.cyl(13, 12, 5, '#ee9f4c', { y: 21.5 });
  },
  seau(b) {
    b.lathe([[0, 0], [8.4, 0], [12, 20], [13, 20.6], [13, 22], [11, 22], [10.6, 19]], '#a9b8d6');
    b.cyl(10.8, 10.8, 1, '#38c6f4', { y: 18.6, plat: true });
    b.tor(12.2, 0.9, '#6c7a9c', { arc: PI, y: 21, seg2: 16 });
    b.cap(1.7, 6, '#e5352c', { y: 33.2, rz: PI / 2 });
  },
  tarte(b) {
    b.lathe([[0, 0], [10, 0], [14.5, 7.5], [0, 7.5]], '#dc9244');
    for (let i = 0; i < 9; i++) b.sph(4.6, '#fff6e2', { x: Math.cos(i * PI / 4.5) * 10.6, z: Math.sin(i * PI / 4.5) * 10.6, y: 8.6, seg: 10, seg2: 8 });
    b.sph(10.5, '#fff8ea', { y: 8.5, sy: 0.72 }); b.sph(5, '#fff8ea', { y: 16 }); b.sph(3.8, '#e8142c', { y: 21.4 });
    b.tube([[0, 24, 0], [1, 28, 0], [4, 30, 0]], 0.7, '#2f8a3f', { n: 6 });
  },
  ballon(b) {
    const c = ['#e8142c', '#ffffff', '#2a5bf0', '#ffffff', '#ffd91f', '#ffffff'];
    for (let i = 0; i < 6; i++) b.sph(11, c[i], { y: 11, p0: i * PI / 3, p1: PI / 3, seg: 5, seg2: 14, plat: true, rz: 0.35 });
    b.cyl(3, 3, 1.4, '#fff', { x: -3.7, y: 21, rz: 0.35 });
  },
  caillou(b) { b.sph(11, '#9aa0b4', { y: 6.5, sy: 0.68, sz: 0.85, seg: 7, seg2: 5, ry: 0.4 }); b.sph(5, '#b8bdce', { x: 7, y: 3, z: 5, sy: 0.8, seg: 6, seg2: 5 }); },
  billes(b) {
    [[-9, 4, 3, '#ff3e8a'], [9, 4, 2, '#2a5bf0'], [0, 4, 6, '#28c76f'], [-4, 4, -6, '#ffd91f'], [6, 4, -7, '#ff7a1f'], [-13, 3.4, -5, '#38c6f4'], [0, 10.6, 0, '#38c6f4'], [15, 3.4, 8, '#ff3e8a']]
      .forEach(([x, y, z, f]) => { b.sph(4.4, f, { x, y, z, seg: 12, seg2: 9, plat: true }); b.sph(1.2, '#fff', { x: x - 1.6, y: y + 2.8, z: z + 2.8, seg: 6, seg2: 5 }); });
  },
  colle(b) {
    b.cyl(18, 19, 1.6, '#f4ffc4', { y: 0.8 }); b.sph(6, '#f4ffc4', { x: 14, y: 1, z: 7, sy: 0.25 });
    b.cyl(8.4, 9, 17, '#28b06a', { y: 9.8 }); b.cyl(9.2, 9.2, 6, '#fff', { y: 9, plat: true }); b.cyl(6.4, 7.4, 4, '#ff7a1f', { y: 20 }); b.cyl(1.4, 5, 7, '#ff7a1f', { y: 25 });
  },
  coussin(b) { b.sph(13, '#ff5f98', { y: 5.4, sy: 0.42 }); b.tor(12.6, 1.1, '#d92a6a', { y: 5.4, rx: PI / 2, sz: 1 }); b.cyl(4.4, 2, 7, '#d92a6a', { x: 16, y: 5.4, rz: -PI / 2 }); },
  flaque(b) { b.cyl(25, 26, 1, '#38c6f4', { y: 0.6, sz: 0.5, plat: true }); b.cyl(9, 9, 0.6, '#c9f4ff', { x: -7, y: 1.1, z: -2, sz: 0.35, plat: true }); b.cyl(8, 8, 1, '#38c6f4', { x: 27, y: 0.6, z: 4, sz: 0.5, plat: true }); },
};

const cache = {};
/** Modèle d'un objet (géométries partagées entre toutes les copies). */
export function objet(type) {
  cache[type] ??= make(ART[type], { ombre: type !== 'flaque' });
  return cache[type].clone();
}
export const etoile = (r, c) => make((b) => b.ext(starShape(r), 2.6, c, { plat: true }), { ombre: false });
