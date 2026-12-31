// La maison en 3D, façon maison de poupée : pièces ouvertes sur le devant, meubles, portes, toit et jardin.
import { T, Builder, make, toon, halo, starShape, INK, PI } from './kit.js';
import { mur, sol, tuiles, HI } from './papier.js';
import { W, H, SLAB } from './house.js';

export const DEPTH = 104; // profondeur d'une pièce
export const Z0 = -78; // mur du fond ; les personnages marchent sur z = 0
export const Z1 = Z0 + DEPTH;
const WOOD = '#c06f33', WOOD2 = '#8c4a1d', PALE = '#e39a57', GOLD = '#ffc933', RED = '#e2202c', BLUE = '#2f5bf0', STEEL = '#a9b8d6';

const bed = (b, w, c1, c2) => {
  b.block(6, 48, 40, WOOD, { x: -w / 2, r: 3 }); b.block(6, 32, 40, WOOD, { x: w / 2, r: 3 }); b.sph(3.4, GOLD, { x: -w / 2, y: 50, z: 16 }); b.sph(3.4, GOLD, { x: -w / 2, y: 50, z: -16 });
  b.block(w - 6, 12, 36, WOOD2, { y: 6 }); b.block(w - 6, 10, 35, '#fff', { y: 17, r: 4 });
  b.block(w - 28, 13, 39, c1, { x: 10, y: 16, r: 5 }); b.block(8, 14.4, 40, c2, { x: -w / 2 + 30, y: 15.6, r: 4 });
  b.block(18, 9, 28, '#fff', { x: -w / 2 + 14, y: 25, r: 4.4, rz: -0.12 });
};
const books = (b, w, y, h, z, s) => {
  const c = ['#e8252c', '#2a5bf0', '#ffc933', '#28b06a', '#ff7ab0', '#fff3d6', '#7a4fd0'];
  for (let x = -w / 2 + 1, i = s; x < w / 2 - 6; i++) { const t = 4.6 + (i % 3) * 1.4, k = h - 3 - (i % 4) * 2.2; b.block(t, k, 13, c[(i * 5) % 7], { x: x + t / 2, y, z, r: 0.7, seg: 1, rz: i % 9 === 8 ? 0.16 : 0 }); x += t + 0.4; }
};
const crate = (b, x, y, z, s, c = '#d9a05b', ry = 0) => b.at({ x, y, z, ry }, () => {
  b.block(s - 2, s - 2, s - 2, '#b27636', { y: 1, r: 0.6 });
  for (const k of [-1, 1]) { for (const j of [-1, 1]) { b.block(4, s, 4, c, { x: (k * (s - 4)) / 2, z: (j * (s - 4)) / 2, r: 0.8, seg: 1 }); } for (const q of [2, s - 2]) { b.box(s, 4, 3, c, { y: q, z: (k * (s - 2)) / 2, r: 0.8, seg: 1 }); b.box(3, 4, s, c, { y: q, x: (k * (s - 2)) / 2, r: 0.8, seg: 1 }); } }
  b.box(s * 1.15, 3.6, 2, c, { y: s / 2, z: s / 2 - 0.6, rz: 0.78, r: 0.6, seg: 1 });
});
const barrel = (b, x, y, z, ry = 0) => b.at({ x, y, z, ry }, () => { b.lathe([[0, 0], [10, 0], [13, 9], [13.6, 14], [13, 19], [10, 28], [0, 28]], '#c67a38', { rx: PI / 2, z: -14 }); for (const q of [-9, 9]) b.tor(12.5, 1.2, '#4c5570', { z: q, seg: 6 }); b.cyl(1.5, 1.5, 4, GOLD, { rx: PI / 2, z: 15, y: -5 }); });
const pot = (b, x, z, h, c) => b.at({ x, z }, () => b.lathe([[0, 0], [8, 0], [11.6, h - 4], [13.4, h - 4], [13.4, h], [10, h], [0, h - 2]], c));

/** Meubles. Origine : au sol, le devant vers +z. d : recul depuis le mur (moitié de l'épaisseur). */
const ART = {
  armoire: [20, (b) => {
    b.block(54, 90, 32, WOOD, { y: 5, r: 2.4 }); b.box(44, 82, 4, '#3a1c10', { y: 50, z: 15, r: 0.5 });
    for (const x of [-22, 22]) for (const z of [-11, 11]) b.sph(4.4, WOOD2, { x, y: 3, z });
    b.block(60, 6, 36, WOOD2, { y: 93, r: 2.4 }); b.ext([[-27, 0], [27, 0], [16, 9], [0, 13], [-16, 9]], 30, PALE, { y: 99, b: 1.4 }); b.sph(4, GOLD, { y: 113 });
  }],
  fauteuil: [24, (b) => {
    b.at({ ry: -0.9 }, () => {
      b.block(15, 54, 40, '#2546c9', { x: -14, y: 5, r: 7, rz: 0.1 }); b.block(40, 16, 40, '#3f66f0', { x: 4, y: 5, r: 4 }); b.block(33, 11, 27, '#6d92ff', { x: 6, y: 20, r: 5 });
      for (const z of [-19, 19]) { b.block(36, 27, 10, '#2f55dd', { x: 4, y: 5, z, r: 4.8 }); b.cyl(6, 6, 34, '#3f66f0', { x: 5, y: 33, z, rz: PI / 2 }); }
      for (const x of [-12, 18]) for (const z of [-15, 15]) b.post(2.6, 2, 6, WOOD2, { x, z });
    });
  }],
  telephone: [18, (b) => {
    for (const x of [-16, 16]) for (const z of [-9, 9]) b.rod([x * 1.15, 0, z * 1.15], [x, 36, z], 2, '#c8491f');
    b.block(44, 6, 28, '#ee6a33', { y: 35, r: 2 }); b.block(24, 10, 1.6, '#c8491f', { y: 25, z: 12 });
    b.at({ y: 41 }, () => { b.lathe([[0, 0], [12, 0], [11, 5], [6, 11], [0, 11]], '#3a2f8a'); b.cyl(5, 5, 1.6, '#fff', { y: 6, z: 9, rx: 1.0 }); b.tube([[-13, 13, 0], [-6, 17, 0], [6, 17, 0], [13, 13, 0]], 2.6, '#5a4bd4'); for (const x of [-13, 13]) b.sph(4.6, '#5a4bd4', { x, y: 11.5 }); });
  }],
  biblio: [12, (b) => {
    b.block(54, 116, 4, '#5a2c12', { z: -7, seg: 1 }); for (const x of [-26, 26]) b.block(5, 118, 20, WOOD2, { x, r: 1 });
    for (let i = 0; i <= 5; i++) b.box(54, 4, 20, WOOD2, { y: 3 + i * 22.4, r: 1 });
    for (let i = 0; i < 5; i++) books(b, 48, 5 + i * 22.4, 19, 1, i * 3 + 1);
    b.ext([[-29, 0], [29, 0], [22, 7], [-22, 7]], 22, PALE, { y: 117 });
  }],
  etagere: [14, (b) => {
    for (const x of [-40, 40]) b.block(5, 98, 22, WOOD2, { x, r: 1 });
    for (let i = 0; i < 4; i++) b.box(84, 4, 22, WOOD2, { y: 4 + i * 30, r: 1 });
    const c = ['#e8252c', '#ffc933', '#7fc241', '#ff8a3d', '#b04ae0'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) b.at({ x: -29 + i * 14.6, y: 6 + r * 30 }, () => { b.post(5.6, 5.6, 13, c[(i + r * 2) % 5], { seg: 12 }); b.post(6, 6, 3.6, '#fff', { y: 13, seg: 12 }); });
  }],
  plante: [18, (b) => {
    pot(b, 0, 0, 26, '#ee6a33');
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.3 + (i % 3) * 0.32, l = 34 + ((i * 7) % 16); b.at({ y: 22, ry: a }, () => b.at({ rz: -q }, () => { b.rod([0, 0, 0], [0, l * 0.7, 0], 1.1, '#1f7a45', { seg: 6 }); b.sph(8.4, i % 2 ? '#34c06a' : '#259a52', { y: l, sy: 1.9, sz: 0.3, sx: 0.9, seg: 10, seg2: 8 }); })); }
  }],
  tonneaux: [18, (b) => { barrel(b, -14, 13.6, 0); barrel(b, 14, 13.6, 0); barrel(b, 0, 37.5, 0); }],
  casier: [13, (b) => {
    b.block(90, 96, 20, WOOD2, { r: 2 });
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { b.box(19, 20, 2, '#3a1c10', { x: -31.5 + x * 21, y: 14 + y * 23, z: 10, r: 0.6 }); if ((x + y * 3) % 5) { const f = ['#2c7a4b', '#9a1f3d', '#2f5e9e'][(x + y) % 3]; b.cyl(7, 7, 8, f, { x: -31.5 + x * 21, y: 12 + y * 23, z: 11, rx: PI / 2, seg: 12 }); b.cyl(2.6, 2.6, 8, '#f0dfae', { x: -31.5 + x * 21, y: 12 + y * 23, z: 16, rx: PI / 2, seg: 10 }); } }
  }],
  caisses: [20, (b) => { crate(b, -13, 0, 0, 31); crate(b, 16, 0, 4, 22, '#e8b46c', 0.2); crate(b, -12, 31, 0, 22, '#e8b46c', -0.25); }],
  machine: [19, (b) => { b.block(44, 50, 34, '#f4f7ff', { r: 4 }); b.box(38, 9, 2, '#c3d0ee', { y: 43, z: 17 }); b.tor(13, 2.6, '#8a9bc4', { y: 21, z: 17.4 }); b.sph(11.6, '#4cc9f0', { y: 21, z: 15.6, sz: 0.5 }); b.sph(2.6, '#fff', { x: -4, y: 25, z: 21 }); b.sph(2.4, RED, { x: 13, y: 43, z: 18 }); b.sph(2.4, GOLD, { x: 6, y: 43, z: 18 }); b.block(20, 14, 12, '#ff8145', { x: -8, y: 50, r: 2 }); }],
  etendoir: [22, (b) => {
    for (const x of [-46, 46]) { b.rod([x, 0, -12], [x * 0.94, 82, 0], 2, WOOD); b.rod([x, 0, 12], [x * 0.94, 82, 0], 2, WOOD); }
    b.rod([-44, 81, 0], [44, 81, 0], 0.9, '#fff');
    b.box(22, 38, 2.4, '#fff', { x: -27, y: 62, rz: 0.03 }); b.ext([[-9, 0], [9, 0], [16, -9], [11, -13], [8, -10], [8, -32], [-8, -32], [-8, -10], [-11, -13], [-16, -9]], 3, RED, { x: 3, y: 81 }); b.ext([[-9, 0], [9, 0], [10, -32], [2.4, -32], [0, -13], [-2.4, -32], [-10, -32]], 3, '#ffb92b', { x: 32, y: 81 });
    for (const x of [-34, -20, -3, 9, 26, 38]) b.box(1.8, 6, 4, PALE, { x, y: 81, r: 0.5, seg: 1 });
  }],
  chaudiere: [26, (b) => { b.post(8, 8, 82, '#8a94ab', { x: 20, y: 84 }); b.block(64, 82, 42, '#67738f', { x: -4, y: 5, r: 9 }); for (const x of [-28, 20]) b.block(8, 8, 34, '#3d4560', { x }); b.box(36, 26, 3, '#241a38', { x: -8, y: 28, z: 21, r: 4 }); for (const [x, h, c] of [[-16, 15, '#ff5a1f'], [-7, 20, '#ff8a1f'], [2, 14, '#ff5a1f'], [-10, 10, GOLD]]) b.cyl(0.4, 5.4, h, c, { x, y: 17 + h / 2, z: 22.4, sz: 0.4, plat: true }); b.cyl(10, 10, 4, '#fff', { x: -8, y: 64, z: 21, rx: PI / 2 }); b.box(1.6, 8, 1, RED, { x: -6, y: 67, z: 23.4, rz: -0.6, r: 0.4 }); for (const x of [-32, 24]) for (const y of [14, 78]) b.sph(2.4, '#c8d0e4', { x, y, z: 20.4 }); }],
  etabli: [22, (b) => { b.block(94, 8, 38, PALE, { y: 40 }); for (const x of [-40, 40]) for (const z of [-13, 13]) b.block(8, 40, 8, WOOD, { x, z }); b.block(76, 4, 30, WOOD2, { y: 12 }); b.block(24, 13, 14, RED, { x: 25, y: 48 }); b.box(12, 2.4, 3, INK, { x: 25, y: 63.5 }); b.block(30, 6, 12, STEEL, { x: -24, y: 48 }); b.block(8, 13, 10, '#7a88aa', { x: -34, y: 48 }); crate(b, -18, 16, 0, 18); }],
  voiture: [30, (b) => {
    b.block(100, 21, 46, '#ffb92b', { y: 9, r: 9 }); b.sph(30, '#ffb92b', { x: -4, y: 29, sx: 1.05, sy: 0.92, sz: 0.72 });
    for (const [x, w] of [[-17, 19], [9, 21]]) b.ext([[-w / 2, 0], [w / 2, 0], [x > 0 ? w / 2 - 7 : w / 2, 14], [x > 0 ? -w / 2 : -w / 2 + 7, 14]], 3, '#bdf0ff', { x, y: 33, z: 19 });
    for (const x of [-30, 30]) for (const z of [-20, 21]) { b.cyl(12, 12, 9, '#2b2b4d', { x, y: 12, z, rx: PI / 2 }); b.cyl(6, 6, 10, '#e6ecfa', { x, y: 12, z: z * 1.03, rx: PI / 2 }); }
    b.sph(5, '#fff', { x: 48, y: 22, z: 14 }); b.block(8, 5, 48, '#c8d0e4', { x: 50, y: 9 }); b.block(8, 5, 48, '#c8d0e4', { x: -50, y: 9 }); b.sph(2, RED, { x: -50, y: 22, z: 17 });
  }],
  banc: [18, (b) => { for (const y of [30, 41]) b.box(82, 7, 4, '#6fc04a', { y, z: -9 }); for (const z of [-4, 5, 14]) b.box(86, 4, 8, '#8ada60', { y: 21, z }); for (const x of [-34, 34]) { b.block(6, 46, 5, WOOD2, { x, z: -11 }); b.block(6, 20, 5, WOOD2, { x, z: 13 }); } }],
  frigo: [19, (b) => { b.block(46, 34, 34, '#fff', { y: 62, r: 6 }); b.block(46, 60, 34, '#fff', { y: 3, r: 6 }); b.block(40, 4, 28, '#5a6584', {}); b.cap(1.8, 12, '#8a9bc4', { x: -16, y: 76, z: 18.6 }); b.cap(1.8, 22, '#8a9bc4', { x: -16, y: 44, z: 18.6 }); b.box(13, 14, 1, '#ffe27a', { x: 7, y: 80, z: 17.4, rz: 0.1, r: 0.3 }); b.sph(2, RED, { x: 7, y: 86, z: 18 }); b.box(11, 11, 1, '#9fe0ff', { x: 8, y: 48, z: 17.4, rz: -0.12, r: 0.3 }); }],
  cuisiniere: [21, (b) => {
    b.at({ x: -20 }, () => { b.block(46, 50, 36, '#fff', { r: 3 }); b.box(36, 26, 3, '#4a4f6b', { y: 21, z: 18, r: 3 }); b.box(28, 13, 3, '#ffb04a', { y: 21, z: 19, plat: true }); b.cap(1.5, 28, '#8a9bc4', { y: 37, z: 20.6, rz: PI / 2 }); for (const x of [-15, -5, 5, 15]) b.cyl(2.7, 2.7, 3, RED, { x, y: 44, z: 19, rx: PI / 2, seg: 10 }); b.at({ y: 52, x: -8 }, () => { b.post(12, 12, 15, BLUE); b.cyl(12.8, 12.8, 2.4, '#5f86ff', { y: 16 }); b.sph(2.4, GOLD, { y: 19 }); b.cap(1.6, 9, INK, { x: 18, y: 11, rz: PI / 2 }); }); });
    b.at({ x: 26 }, () => { b.block(44, 47, 36, '#ee6a33'); b.box(34, 32, 2, '#ff8b52', { y: 22, z: 18 }); b.sph(2.4, GOLD, { x: -12, y: 26, z: 20 }); b.lathe([[0, 52], [6, 52], [12, 58], [11, 58], [0, 54]], '#fff'); for (const [x, c] of [[-4, RED], [4, '#7fc241'], [0, '#ffb92b']]) b.sph(5, c, { x, y: 59, z: x }); });
    b.block(94, 5, 40, '#c8d4ee', { x: 2, y: 47 });
  }],
  evier: [21, (b) => { b.block(56, 46, 36, '#6fc7b0', { r: 2 }); for (const x of [-13, 13]) { b.box(23, 34, 2, '#93e0cb', { x, y: 22, z: 18 }); b.sph(2.2, GOLD, { x: x * 0.3, y: 25, z: 20 }); } b.block(60, 5, 40, '#e6edf9', { y: 46 }); b.box(30, 2, 22, '#8a9bc4', { y: 51 }); b.tube([[8, 50, -12], [8, 68, -12], [4, 74, -8], [0, 70, -2]], 2.2, STEEL); b.sph(6, '#fff', { x: -20, y: 53, z: 4, sy: 0.4 }); b.sph(6, '#ffd0e2', { x: -20, y: 56, z: 4, sy: 0.4 }); }],
  horloge: [13, (b) => { b.block(34, 14, 22, WOOD, {}); b.block(26, 60, 18, WOOD2, { y: 14 }); b.box(16, 46, 2, '#3a1c10', { y: 44, z: 9 }); b.rod([0, 66, 10.6], [3, 38, 10.6], 0.9, GOLD); b.cyl(5.6, 5.6, 2.4, GOLD, { x: 3.4, y: 34, z: 11, rx: PI / 2 }); b.block(34, 36, 22, WOOD, { y: 74 }); b.cyl(13, 13, 3, '#fff8dc', { y: 92, z: 11, rx: PI / 2, seg: 22 }); b.box(1.8, 9, 1, INK, { y: 96, z: 13, r: 0.4 }); b.box(1.8, 7, 1, INK, { x: 2.6, y: 90.4, z: 13, rz: 1.1, r: 0.4 }); b.ext([[-20, 0], [20, 0], [0, 15]], 22, PALE, { y: 110 }); b.sph(3.6, GOLD, { y: 126 }); }],
  table: [26, (b) => {
    b.post(4, 4, 40, WOOD); b.post(15, 18, 5, WOOD2); b.cyl(44, 44, 4, '#fff', { y: 43, sz: 0.62, seg: 28 }); b.cyl(44, 48, 15, '#fff', { y: 34, sz: 0.62, seg: 28 });
    for (let i = 0; i < 12; i++) b.sph(3, RED, { x: Math.cos(i * PI / 6) * 46.4, y: 34, z: Math.sin(i * PI / 6) * 29, seg: 8, seg2: 6 });
    for (const x of [-22, 22]) { b.cyl(10, 7, 2, '#cfe0ff', { x, y: 46, z: 6 }); b.cyl(6, 6, 2.4, '#fff', { x, y: 46.6, z: 6 }); } b.lathe([[0, 45], [4, 45], [6, 51], [3.4, 58], [4.6, 61], [0, 61]], '#38c6f4'); for (const [x, y, c] of [[-5, 68, '#ff5f98'], [5, 67, GOLD], [0, 73, '#fff']]) { b.rod([0, 58, 0], [x, y, 0], 0.7, '#1f7a45', { seg: 5 }); b.sph(4.4, c, { x, y }); }
    for (const s of [-1, 1]) b.at({ x: s * 56 }, () => { for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) b.rod([x, 0, z], [x, 25, z], 1.7, WOOD2, { seg: 7 }); b.block(20, 4, 20, RED, { y: 24 }); b.block(4, 34, 19, WOOD, { x: s * 9, y: 26, r: 1.8 }); });
  }],
  canape: [22, (b) => { b.block(92, 50, 14, '#d92a6a', { y: 6, z: -13, r: 6.6 }); b.block(90, 17, 38, '#d92a6a', { y: 6, r: 5 }); for (const x of [-19, 19]) { b.block(37, 11, 28, '#ff6fa4', { x, y: 22, z: 4, r: 5 }); b.block(36, 24, 8, '#ff5f98', { x, y: 30, z: -5, r: 4, rx: -0.15 }); } for (const x of [-46, 46]) b.block(13, 32, 38, '#e83e7c', { x, y: 6, r: 6 }); for (const x of [-42, 42]) b.post(3, 2.4, 7, WOOD2, { x, z: 12 }); b.block(18, 16, 7, GOLD, { x: -26, y: 33, z: 5, rz: 0.3, rx: -0.2, r: 3.4 }); }],
  sapin: [30, (b) => {
    b.post(5, 6, 18, WOOD2); b.lathe([[0, 0], [11, 0], [14, 11], [0, 11]], RED);
    for (const [y, r, h] of [[15, 38, 40], [42, 30, 36], [68, 22, 34]]) { b.cyl(1, r, h, '#1f9a55', { y: y + h / 2, seg: 11, ry: y }); b.cyl(r * 0.98, r * 0.8, 5, '#17803f', { y: y - 1, seg: 11, ry: y }); }
    const c = [RED, GOLD, '#38c6f4', '#ff7ab0', '#fff'];
    for (let i = 0; i < 22; i++) { const q = (i + 0.5) / 22, y = 18 + q * 76, seg = y < 45 ? (y - 15) / 40 : y < 70 ? (y - 42) / 36 : (y - 68) / 34, r = (y < 45 ? 38 : y < 70 ? 30 : 22) * (1 - seg) + 1.5; b.sph(3.7, c[i % 5], { x: Math.cos(i * 2.4) * r, y, z: Math.sin(i * 2.4) * r, seg: 9, seg2: 7 }); }
    b.ext(starShape(11), 4, GOLD, { y: 107, plat: true });
    for (const [x, z, s, h, c1, c2] of [[-28, 24, 20, 16, BLUE, GOLD], [26, 26, 17, 20, '#ff5f98', '#fff'], [4, 32, 15, 11, '#ffb92b', RED]]) b.at({ x, z, ry: x * 0.01 }, () => { b.block(s, h, s, c1, { r: 1 }); b.block(4, h + 0.8, s + 0.8, c2, { r: 0.5, seg: 1 }); b.block(s + 0.8, h + 0.8, 4, c2, { r: 0.5, seg: 1 }); for (const k of [-1, 1]) b.sph(3.8, c2, { x: k * 3.6, y: h + 3, sy: 0.7 }); });
  }],
  grandlit: [22, (b) => bed(b, 100, '#ff5f98', '#ffd0e0')],
  petitlit: [22, (b) => { bed(b, 86, '#2a9df4', '#ffe04a'); b.sph(7, WOOD2, { x: -22, y: 38, z: 12 }); b.sph(5.6, WOOD2, { x: -22, y: 48, z: 12 }); for (const k of [-1, 1]) b.sph(2.4, WOOD2, { x: -22 + k * 4.6, y: 53, z: 12 }); b.sph(1, INK, { x: -20, y: 49, z: 17 }); b.sph(1, INK, { x: -24, y: 49, z: 17 }); }],
  lampe: [16, (b) => { b.post(11, 12.6, 4, GOLD); b.rod([0, 3, 0], [0, 74, 0], 1.8, GOLD); b.lathe([[17, 66], [18, 66], [11, 95], [10, 95]], '#ff8a3d'); b.cyl(10, 16.8, 27, '#ffb469', { y: 80.4, open: true }); b.sph(6, '#fff7c0', { y: 76, plat: true }); }],
  lavabo: [15, (b) => { b.lathe([[0, 0], [9, 0], [5, 10], [5, 32], [0, 32]], '#e6edf9'); b.lathe([[0, 32], [8, 33], [22, 47], [23, 51], [19, 51], [8, 40], [0, 39]], '#fff', { sz: 0.75 }); b.cyl(17, 17, 1, '#7fe0ff', { y: 47, sz: 0.72, plat: true }); b.tube([[0, 48, -13], [0, 62, -13], [0, 63, -6], [0, 58, -4]], 2, STEEL); for (const x of [-9, 9]) b.sph(2.8, x < 0 ? RED : BLUE, { x, y: 53, z: -12 }); }],
  baignoire: [25, (b) => {
    b.lathe([[0, 7], [26, 7], [36, 16], [40, 40], [43, 41], [43, 45], [37, 45], [34, 38]], '#ff9dc4', { sx: 1.25, sz: 0.58, seg: 28 });
    b.cyl(37, 37, 2, '#bff0ff', { y: 40, sx: 1.25, sz: 0.56 });
    for (const [x, y, z, r] of [[-30, 45, 0, 10], [-17, 48, 6, 11], [-16, 47, -8, 9], [-2, 46, 4, 11], [13, 47, -4, 10], [26, 45, 3, 9], [6, 53, 0, 7], [-24, 53, 2, 7]]) b.sph(r, '#fff', { x, y, z, sy: 0.85, seg: 11, seg2: 8 });
    for (const x of [-30, 30]) for (const z of [-10, 11]) b.sph(5, GOLD, { x, y: 5, z }); b.sph(7, '#ffd91f', { x: 34, y: 52, z: 6, sx: 1.2 }); b.sph(5, '#ffd91f', { x: 39, y: 60, z: 6 }); b.cyl(0.4, 2, 5, '#ff7a1f', { x: 45, y: 60, z: 6, rz: -PI / 2, seg: 8 }); b.tube([[-50, 40, -14], [-50, 62, -14], [-44, 66, -10], [-40, 60, -8]], 2.2, STEEL);
  }],
  coffre: [18, (b) => { b.block(48, 26, 30, RED, { r: 2 }); b.cyl(15, 15, 48, '#ff5a44', { y: 27, rz: PI / 2, sz: 1, seg: 20 }); for (const x of [-21, 21]) { b.block(5, 28, 32, GOLD, { x, r: 1 }); b.tor(15.4, 1.6, GOLD, { x, y: 27, ry: PI / 2, arc: PI, seg: 6 }); } b.block(9, 11, 3, GOLD, { y: 21, z: 16 }); for (const x of [-11, 11]) b.ext(starShape(6), 2, GOLD, { x, y: 12, z: 15.6 }); }],
  malle: [18, (b) => { b.block(48, 26, 32, '#7a4a8c', { r: 2.4 }); b.block(50, 13, 34, '#a068b6', { y: 25, r: 5 }); for (const x of [-15, 15]) { b.block(5, 39, 35, PALE, { x, r: 1 }); } b.block(10, 11, 3, GOLD, { y: 20, z: 17 }); for (const x of [-24, 24]) for (const y of [2, 24]) b.sph(2.4, GOLD, { x, y: y + 2, z: 15.6 }); b.box(12, 8, 0.8, '#fff', { x: -4, y: 13, z: 16.4, rz: 0.2, r: 0.3 }); }],
  bureau: [23, (b) => { b.block(92, 7, 40, WOOD, { y: 43 }); for (const x of [-32, 32]) { b.block(26, 43, 36, WOOD2, { x }); for (const y of [8, 21, 34]) { b.box(21, 10, 2, PALE, { x, y, z: 18 }); b.sph(1.9, GOLD, { x, y, z: 20 }); } } b.block(26, 3, 18, '#fff', { x: -14, y: 50, ry: 0.15, r: 0.6 }); b.block(22, 5, 15, RED, { x: -34, y: 50, ry: -0.2 }); b.at({ x: 26, y: 50 }, () => { b.post(8, 9, 3, '#28b06a'); b.rod([0, 2, 0], [8, 16, 0], 1.4, GOLD); b.rod([8, 16, 0], [-4, 27, 0], 1.4, GOLD); b.cyl(3, 9, 10, '#28b06a', { x: -8, y: 25, rz: -0.6 }); }); b.post(4, 3.4, 9, BLUE, { x: 8, y: 50 }); }],
  miroirpied: [16, (b) => { for (const x of [-22, 22]) { b.rod([x, 0, 11], [x, 14, 0], 2, WOOD2); b.rod([x, 0, -11], [x, 14, 0], 2, WOOD2); b.rod([x, 10, 0], [x, 74, 0], 2, WOOD2); } b.cyl(24, 24, 4, GOLD, { y: 62, rx: PI / 2 - 0.08, sz: 1.85, seg: 26 }); b.cyl(19.6, 19.6, 4.4, '#c9f2ff', { y: 62, z: 0.6, rx: PI / 2 - 0.08, sz: 1.95, seg: 26, plat: true }); b.box(4, 34, 0.8, '#fff', { x: -4, y: 68, z: 3, rz: -0.6 }); b.box(2, 22, 0.8, '#fff', { x: 5, y: 60, z: 3, rz: -0.6 }); }],
  piano: [21, (b) => { b.block(92, 78, 24, '#33256a', { z: -6, r: 2.4 }); b.block(96, 5, 28, '#4a3890', { y: 78, z: -6 }); b.block(92, 8, 24, '#4a3890', { y: 34, z: 10 }); b.block(86, 3, 13, '#fff', { y: 41, z: 13, r: 0.6 }); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) b.block(3, 3, 8, INK, { x: -38 + i * 6.1, y: 43.4, z: 10, r: 0.4, seg: 1 }); for (const x of [-42, 42]) b.block(6, 34, 6, '#4a3890', { x, z: 18 }); b.block(34, 22, 2, '#fff', { y: 49, z: 8, rx: -0.2, r: 0.5 }); for (const x of [-9, 0, 9]) { b.sph(2.2, INK, { x, y: 57, z: 8.6 }); b.box(0.9, 8, 0.6, INK, { x: x + 1.8, y: 61, z: 8, r: 0.2, seg: 1 }); } b.post(5, 6, 12, GOLD, { x: 34, y: 83, z: -6 }); }],
  billard: [27, (b) => { b.block(104, 14, 48, WOOD, { y: 32, r: 3 }); b.block(94, 3, 38, '#28b06a', { y: 45, r: 0.6 }); for (const z of [-22, 22]) b.block(104, 6, 5, WOOD2, { y: 44, z }); for (const x of [-50, 50]) b.block(5, 6, 48, WOOD2, { x, y: 44 }); for (const x of [-42, 42]) for (const z of [-16, 16]) b.post(5, 3.6, 32, WOOD2, { x, z }); [[-24, -4, '#fff'], [10, 4, RED], [18, -2, GOLD], [18, 9, BLUE], [26, 3, '#28c76f']].forEach(([x, z, c]) => b.sph(4, c, { x, y: 52, z })); b.rod([-60, 54, 16], [-4, 50, 6], 1, PALE); }],
  statue: [18, (b) => { b.block(38, 6, 30, '#fff8ea', {}); b.block(30, 24, 24, '#d8cfbc', { y: 6 }); b.block(38, 5, 30, '#fff8ea', { y: 30 }); b.sph(17, '#f7f2e6', { y: 46, sy: 0.75, sz: 0.62 }); b.cyl(5, 6, 10, '#f7f2e6', { y: 60 }); b.sph(12, '#f7f2e6', { y: 74, sy: 1.2 }); b.cyl(0.8, 3, 7, '#f7f2e6', { y: 73, z: 12, rx: 1.2, seg: 8 }); for (let i = 0; i < 9; i++) b.sph(4.4, '#e3dac6', { x: Math.cos(i * 0.7) * 10, z: Math.sin(i * 0.7) * 9 - 2, y: 84 }); b.tor(12, 1.5, '#7fc241', { y: 80, rx: PI / 2 - 0.2 }); }],
  nichoirs: [16, (b) => { for (const [x, y, c, r] of [[-28, 56, '#ff8145', BLUE], [20, 82, '#38c6f4', RED], [26, 32, GOLD, '#28b06a']]) { b.block(29, 28, 22, c, { x, y }); b.ext([[-20, 0], [20, 0], [0, 17]], 28, r, { x, y: y + 27 }); b.cyl(6.6, 6.6, 2, INK, { x, y: y + 16, z: 11, rx: PI / 2 }); b.rod([x, y + 6, 10], [x, y + 6, 18], 1.3, WOOD); b.block(4, y, 4, WOOD2, { x, z: -6 }); } for (const [x, c] of [[-24, '#cfd6e8'], [-2, '#fff']]) b.at({ x, z: 14 }, () => { b.sph(9, c, { y: 10, sx: 1.25 }); b.sph(5.6, c, { x: 9, y: 19 }); b.cyl(0.4, 1.8, 5, '#ff9d14', { x: 16, y: 18.6, rz: -PI / 2, seg: 7 }); b.sph(1.1, INK, { x: 11.6, y: 21, z: 4.6 }); for (const z of [-3, 3]) b.rod([0, 0, z], [0, 4, z], 0.8, '#ff9d14', { seg: 5 }); }); }],
  mannequin: [17, (b) => { b.post(3, 3, 46, WOOD); b.cyl(6, 17, 6, WOOD2, { y: 3 }); b.lathe([[0, 42], [16, 43], [17, 50], [11, 63], [14, 77], [15, 84], [6, 90], [0, 90]], '#f2dfc0', { sz: 0.72 }); b.post(4, 5, 8, WOOD, { y: 89 }); b.sph(4.6, GOLD, { y: 99 }); b.tube([[-14, 82, 6], [0, 68, 11], [15, 47, 8]], 2.6, RED); b.sph(12, '#ffd040', { x: -34, y: 7.4, z: 6, sy: 0.65 }); b.sph(11, '#ff5f98', { x: 33, y: 10, z: 4 }); b.tor(11, 1, '#ffb3d0', { x: 33, y: 10, z: 4, rx: 1 }); }],
  telescope: [22, (b) => { for (const a of [0.5, 2.6, 4.7]) b.rod([Math.cos(a) * 24, 0, Math.sin(a) * 18], [0, 58, 0], 2.2, PALE); b.sph(6, GOLD, { y: 60 }); b.at({ y: 66, rz: 0.55, ry: -0.35 }, () => { b.cyl(7, 7, 34, '#6a5ae0', { x: -10, rz: PI / 2 }); b.cyl(10, 10, 36, '#8576ff', { x: 22, rz: PI / 2 }); b.cyl(12, 12, 6, GOLD, { x: 41, rz: PI / 2 }); b.cyl(4, 5, 9, GOLD, { x: -31, rz: PI / 2 }); b.cyl(9.4, 9.4, 1, '#c9f2ff', { x: 44.2, rz: PI / 2 }); }); }],
  velo: [13, (b) => { for (const x of [-27, 27]) { b.tor(17, 2.4, '#2b2b4d', { x, y: 19.4, seg2: 24 }); b.tor(14.4, 0.8, STEEL, { x, y: 19.4, seg2: 20 }); for (let i = 0; i < 4; i++) b.rod([x + Math.cos(i * 0.785) * 15, 19.4 + Math.sin(i * 0.785) * 15, 0], [x - Math.cos(i * 0.785) * 15, 19.4 - Math.sin(i * 0.785) * 15, 0], 0.4, STEEL, { seg: 4 }); b.sph(3, STEEL, { x, y: 19.4 }); } const F = [[-27, 19.4], [-9, 48], [18, 48], [-3, 19.4]]; for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 1]]) b.rod([...F[p], 0], [...F[q], 0], 2, RED); b.rod([27, 19.4, 0], [16, 58, 0], 2, RED); b.rod([16, 58, -11], [16, 58, 11], 1.6, STEEL); for (const z of [-11, 11]) b.cap(2.2, 4, INK, { x: 16, y: 58, z, rx: PI / 2 }); b.sph(7, INK, { x: -11, y: 54, sx: 1.5, sy: 0.5 }); b.cyl(5, 5, 2, GOLD, { x: -3, y: 19.4, z: 3, rx: PI / 2 }); }],
  chevalet: [20, (b) => { b.rod([-26, 0, 8], [-5, 104, -4], 2.2, PALE); b.rod([26, 0, 8], [5, 104, -4], 2.2, PALE); b.rod([0, 0, -18], [0, 96, -5], 2.2, PALE); b.block(68, 5, 9, WOOD, { y: 38, z: 8 }); b.at({ y: 68, z: 5, rx: -0.12 }, () => { b.box(62, 50, 3, '#fff', { r: 0.6 }); b.sph(14, '#f0101c', { z: 1.6, sz: 0.12, plat: true }); b.box(9, 2.6, 1, INK, { x: -6, y: 6, z: 3.4, rz: -0.4 }); b.box(9, 2.6, 1, INK, { x: 6, y: 6, z: 3.4, rz: 0.4 }); b.box(14, 3.4, 1, INK, { y: -4, z: 3.4 }); }); b.cyl(9, 9, 2, PALE, { x: 36, y: 2, z: 12 }); for (const [x, c] of [[32, RED], [36, GOLD], [40, BLUE]]) b.sph(2.4, c, { x, y: 3.6, z: 12 + (x % 5) }); }],
  tente: [28, (b) => { b.cyl(1, 46, 86, '#ff8145', { y: 43, seg: 6, ry: PI / 6, sz: 0.72 }); b.cyl(1, 20, 34, GOLD, { y: 70, seg: 6, ry: PI / 6, sz: 0.74 }); b.ext([[-16, 0], [16, 0], [0, 48]], 2, '#3a2050', { z: 25.5, rx: -0.36, b: 0.4 }); b.rod([0, 82, 0], [0, 102, 0], 1.2, INK); b.ext([[0, 0], [17, -6], [0, -12]], 1.6, BLUE, { y: 101 }); for (const s of [-1, 1]) b.box(14, 34, 2, '#ffb469', { x: s * 14, y: 17, z: 27, rz: s * 0.42, rx: -0.2 }); }],
  tableau: [3, (b) => MURAL.tableau(b)],
};

/** Décor accroché au mur, coordonnées depuis le sol. */
const MURAL = {
  tableau(b) { b.box(56, 42, 5, GOLD, { y: 118 }); b.box(46, 32, 2, '#8fe0ff', { y: 118, z: 2.6, plat: true }); b.ext([[-22, 0], [-8, 17], [4, 5], [11, 11], [22, 0]], 1.4, '#28b06a', { y: 103, z: 4, b: 0 }); b.sph(4, '#fff3a0', { x: 12, y: 126, z: 3.4, sz: 0.3 }); },
  portrait(b) { b.box(40, 50, 5, GOLD, { y: 120, r: 2.4 }); b.box(30, 40, 2, '#c0506a', { y: 120, z: 2.6, plat: true }); b.sph(8.4, '#ffd0a8', { y: 124, z: 4, sy: 1.15, sz: 0.4 }); b.cap(1.6, 8, '#2b2140', { y: 120.6, z: 8, rz: PI / 2 }); b.sph(12, '#251a45', { y: 107, z: 3.4, sy: 0.6, sz: 0.3 }); },
  miroir(b) { b.cyl(21, 21, 4, GOLD, { y: 112, rx: PI / 2, sz: 1.3, seg: 26 }); b.cyl(16.6, 16.6, 4.6, '#d8f6ff', { y: 112, z: 0.6, rx: PI / 2, sz: 1.34, seg: 26, plat: true }); b.box(4, 24, 0.8, '#fff', { x: -3, y: 116, z: 3.2, rz: -0.6 }); },
  fenetre(b) { b.box(76, 62, 5, '#fff', { y: 116 }); b.box(66, 52, 2, '#6fd3ff', { y: 116, z: 2.6, plat: true }); for (const [x, y, r] of [[-15, 106, 7], [-6, 108, 9], [3, 106, 6], [14, 126, 6]]) b.sph(r, '#fff', { x, y, z: 3, sz: 0.2 }); b.box(4, 54, 3, '#fff', { y: 116, z: 4 }); b.box(68, 4, 3, '#fff', { y: 116, z: 4 }); b.block(84, 5, 12, '#fff', { y: 81, z: 5 }); b.rod([-52, 153, 9], [52, 153, 9], 1.7, GOLD); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.cap(3.6, 56 - i * 3, RED, { x: s * (46 - i * 5.4), y: 122 + i * 1.5, z: 9, sz: 0.7, seg: 7 }); },
  lucarne(b) { b.tor(20, 4.4, WOOD, { y: 122, seg: 8, seg2: 26 }); b.cyl(18, 18, 2, '#7fdcff', { y: 122, rx: PI / 2, seg: 22, plat: true }); b.box(3, 38, 3, WOOD, { y: 122, z: 2 }); b.box(38, 3, 3, WOOD, { y: 122, z: 2 }); },
  lustre(b) { b.at({ z: 40 }, () => { b.rod([0, 166, 0], [0, 138, 0], 1.2, GOLD); b.sph(5.4, GOLD, { y: 135 }); for (let i = 0; i < 6; i++) b.at({ ry: i * PI / 3 }, () => { b.tube([[2, 135, 0], [14, 129, 0], [25, 137, 0]], 1.5, GOLD, { n: 8, seg: 6 }); b.post(2.6, 2.6, 10, '#fff', { x: 25, y: 138, seg: 8 }); b.sph(2.7, '#ff9d14', { x: 25, y: 151, sy: 1.6, plat: true }); }); }); },
  appliques(b) { for (const x of [-40, 40]) b.at({ x }, () => { b.sph(4.4, GOLD, { y: 100, z: 2 }); b.tube([[0, 100, 2], [0, 98, 9], [0, 106, 11]], 1.4, GOLD, { n: 7, seg: 6 }); b.cyl(6, 9.6, 14, '#ffe36b', { y: 114, z: 11, plat: true }); }); },
  casseroles(b) { b.rod([-42, 136, 8], [42, 136, 8], 1.7, STEEL); for (const [x, r, c] of [[-27, 11, '#ee6a33'], [0, 9, '#8a94ab'], [26, 10, BLUE]]) { b.rod([x, 137, 8], [x, 118, 6], 1.4, INK); b.cyl(r, r * 0.86, 7, c, { x, y: 109, z: 6, rx: PI / 2 }); b.cyl(r * 0.78, r * 0.78, 1, '#dfe6f5', { x, y: 109, z: 10, rx: PI / 2 }); } },
  outils(b) { b.box(84, 48, 3, '#efcf98', { y: 118 }); b.rod([-26, 102, 4], [-26, 130, 4], 1.8, WOOD); b.box(17, 8, 6, '#8a94ab', { x: -26, y: 131, z: 5 }); b.rod([0, 102, 4], [0, 128, 4], 1.8, STEEL); b.tor(5, 2, STEEL, { y: 133, z: 4, arc: 4.8, rz: 2.2 }); b.ext([[-6, 0], [6, 0], [2, -30], [-2, -30]], 2, '#dfe6f5', { x: 26, y: 134, z: 4 }); b.box(10, 9, 4, RED, { x: 26, y: 136, z: 4 }); },
  fusee(b) { b.at({ y: 112, z: 14, rz: -0.5 }, () => { b.lathe([[0, -16], [8, -16], [11, -2], [8, 14], [0, 28]], '#fff'); b.lathe([[7.8, 14], [8.4, 14], [0, 29]], RED); b.cyl(5, 5, 3, '#38c6f4', { y: 4, z: 10, rx: PI / 2 }); for (let i = 0; i < 3; i++) b.at({ ry: i * 2.1 + 0.5 }, () => b.ext([[7, -4], [18, -20], [7, -15]], 3, RED)); b.cyl(6, 0.6, 15, '#ff9d14', { y: -24, plat: true }); }); },
  lampions(b) { const y = (x) => 146 + (x * x) / 900; b.tube([-110, -70, -35, 0, 35, 70, 110].map((x) => [x, y(x) + 6, 20]), 0.7, INK, { n: 24, seg: 5 }); [[-84, RED], [-50, GOLD], [-17, '#38c6f4'], [17, '#ff7ab0'], [50, '#7fe05a'], [84, GOLD]].forEach(([x, c]) => { b.sph(8, c, { x, y: y(x) - 4, z: 20, sy: 1.15, plat: true }); b.cyl(3, 3, 2, INK, { x, y: y(x) + 5, z: 20 }); }); },
};
const GLOW = { lustre: [[0, 142, 40, 150]], appliques: [[-40, 116, 14, 70], [40, 116, 14, 70]], lampions: [[-50, 142, 20, 60], [17, 142, 20, 60], [84, 146, 20, 60]] };
const GLOW_F = { lampe: [78, 95], chaudiere: [28, 80], bureau: [70, 60], sapin: [60, 110] };

const ombreMat = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, 'rgba(20,10,50,.62)'); g.addColorStop(1, 'rgba(20,10,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
})();
const plan = new T.PlaneGeometry(1, 1);
/** Tache d'ombre au sol. */
export function tache(w, d) { const m = new T.Mesh(plan, ombreMat); m.rotation.x = -PI / 2; m.scale.set(w, d, 1); m.position.y = 0.4; m.renderOrder = 1; return m; }

const porteGeo = {};
const vantail = () => (porteGeo.v ??= make((b) => { b.block(42, 110, 4, '#b8341f', { x: 21, r: 1 }); b.box(30, 40, 2, '#dd4c2d', { x: 21, y: 84, z: 2 }); b.box(30, 42, 2, '#dd4c2d', { x: 21, y: 32, z: 2 }); b.sph(3, GOLD, { x: 37, y: 58, z: 4.4 }); })).clone();
const battant = (s) => (porteGeo[s] ??= make((b) => { b.block(21.4, 80, 3, '#d1833f', { x: s * 10.7, y: 10, r: 1 }); b.box(13, 28, 2, '#f0ac68', { x: s * 10.7, y: 70, z: 1.6 }); b.box(13, 28, 2, '#f0ac68', { x: s * 10.7, y: 32, z: 1.6 }); b.sph(2.2, GOLD, { x: s * 18.4, y: 50, z: 3 }); })).clone();

/** Une pièce complète. Origine : coin gauche, au sol, sur la ligne de marche. */
export function piece(r, links, { noel, premier, dernier }) {
  const g = new T.Group(), th = r.theme;
  g.userData = { doors: [], hides: [] };
  // seul le sol reçoit les ombres portées : elles ne traversent pas les planchers
  const plane = (tex, w, h, fn, ombre = false) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), toon({ map: tex, rim: 0 })); m.receiveShadow = ombre; m.userData.tex = tex; fn(m); g.add(m); return m; };
  plane(mur(th), W, HI, (m) => m.position.set(W / 2, HI / 2, Z0));
  plane(sol(th, DEPTH), W, DEPTH, (m) => { m.rotation.x = -PI / 2; m.position.set(W / 2, 0, (Z0 + Z1) / 2); }, true);

  const b = new Builder(), trim = '#fff1d0', cote = th.b === '#ffd93b' || th.b === '#ffe98a' || th.b === '#ffe04a' ? th.a : th.b;
  // plinthe, corniche, chant du plancher
  b.block(W, 9, 3, trim, { x: W / 2, z: Z0 + 1.6, r: 0.8, seg: 1 }); b.box(W, 7, 6, trim, { x: W / 2, y: HI - 3, z: Z0 + 3, r: 2, seg: 1 });
  b.box(W, 3, DEPTH, '#fff6e4', { x: W / 2, y: HI + 1.6, z: (Z0 + Z1) / 2, r: 0.4, seg: 1, plat: true });
  b.box(W, SLAB, 8, th.s, { x: W / 2, y: -SLAB / 2 - 0.1, z: Z1 - 2, r: 1.4, seg: 1 });
  // cloison de gauche : pleine au fond, linteau et montant devant ; murs extérieurs aux extrémités
  const wall = (x, ext) => {
    if (ext) { b.block(12, H, DEPTH, '#ffb92b', { x, y: -SLAB, z: (Z0 + Z1) / 2, r: 1.2, seg: 1, plat: true }); return; }
    b.block(8, HI, 34, cote, { x, z: Z0 + 17, r: 1, seg: 1 }); b.box(8, HI - 130, DEPTH - 34, cote, { x, y: 130 + (HI - 130) / 2, z: Z0 + 34 + (DEPTH - 34) / 2, r: 1, seg: 1 });
    b.block(12, 130, 6, trim, { x, z: Z0 + 36, r: 1.6 }); b.box(12, 7, DEPTH - 32, trim, { x, y: 130, z: Z0 + 32 + (DEPTH - 32) / 2, r: 1.6 });
  };
  if (premier) wall(-2, true); else wall(0, false);
  if (dernier) wall(W + 2, true);
  if (th.mur) b.at({ x: 163, z: Z0 + 3 }, () => MURAL[th.mur](b));

  const lit = (x, y, z, s, k = 0.6) => { const h = halo('#ffd98a', s, k); h.position.set(x, y, z); g.add(h); };
  for (const [x, y, z, s] of GLOW[th.mur] || []) lit(163 + x, y, Z0 + z, s);
  for (const m of r.items) {
    const k = m.k === 'sapin' && !noel ? 'canape' : m.k, x = m.x - r.c * W, [d, fn] = ART[k];
    b.at({ x, z: Z0 + d + 2 }, () => fn(b));
    if (k !== 'tableau') { const s = tache(74, d * 3.4); s.position.x = x; s.position.z = Z0 + d + 4; g.add(s); }
    if (GLOW_F[k]) lit(x, GLOW_F[k][0], Z0 + d + 10, GLOW_F[k][1], 0.45);
    if (m.hide) {
      const pair = [-1, 1].map((s) => { const q = battant(s === -1 ? 1 : -1); q.position.set(x + s * 21.6, 0, Z0 + d + 19); g.add(q); return q; });
      g.userData.hides.push({ id: m.id, pair });
    }
  }
  for (const l of links) {
    const x = l.x - r.c * W, up = l.f === r.f;
    b.at({ x, z: Z0 }, () => {
      for (const s of [-1, 1]) b.block(7, 116, 9, WOOD2, { x: s * 25, z: 3, r: 1.6 });
      b.block(60, 8, 11, WOOD2, { y: 113, z: 3, r: 2 }); b.block(44, 113, 1, '#170d33', { z: 0.4, r: 0.2, seg: 1 });
      for (let i = 0; i < 6; i++) b.block(43, 5, 1.6, up ? '#6a4fa8' : '#4a3a80', { y: up ? 3 + i * 14 : 38 - i * 7, z: 1 + (6 - i) * 0.3, r: 0.2, seg: 1 });
      b.cyl(13, 13, 4, up ? '#ffd91f' : '#38c6f4', { y: 136, z: 4, rx: PI / 2, seg: 22 });
      b.ext(up ? [[-7, -4], [7, -4], [0, 6]] : [[-7, 4], [0, -6], [7, 4]], 2, INK, { y: 136, z: 7, b: 0.2 });
    });
    const v = vantail(); v.position.set(x - 21, 0, Z0 + 6); g.add(v);
    g.userData.doors.push({ x: Math.round(l.x), f: r.f, v });
  }
  g.add(b.build({ ombre: false, recoit: false }));
  return g;
}

/** Toit, cheminée et jardin. */
export function dehors(house, noel, nuit) {
  const g = new T.Group(), w = house.width, top = house.nf * H - SLAB, zc = (Z0 + Z1) / 2;
  const slope = 92, tex = tuiles(); tex.repeat.set((w + 70) / 48, 3);
  const roof = new T.Mesh(new T.PlaneGeometry(w + 70, slope), toon({ map: tex, rim: 0 }));
  roof.position.set(w / 2, top + 39, Z1 - 16); roof.rotation.x = -0.5; roof.userData.tex = tex; roof.receiveShadow = true; g.add(roof);
  g.add(make((b) => {
    b.box(w + 78, 9, 12, '#fff1d0', { x: w / 2, y: top + 1, z: Z1 + 8, r: 3 });
    for (const x of [-37, w + 37]) b.at({ x, z: Z1 - 16, y: top + 39, rx: -0.5 }, () => b.box(7, slope + 6, 8, '#fff1d0', { r: 2 }));
    b.box(w + 78, 10, 12, '#c23a2a', { x: w / 2, y: top + 80, z: Z1 - 40, r: 4.6 });
    b.box(w + 20, 6, DEPTH, '#ffb92b', { x: w / 2, y: top + 1, z: zc, r: 1 });
    const cx = Math.max(w * 0.74, w - 260);
    b.block(36, 70, 32, '#c9553a', { x: cx, y: top + 48, z: Z1 - 40 }); b.block(44, 10, 40, '#e8714f', { x: cx, y: top + 116, z: Z1 - 40, r: 2.4 }); b.post(8, 9, 12, '#8a3d22', { x: cx, y: top + 126, z: Z1 - 40 });
    g.userData.cheminee = [cx, top + 140, Z1 - 40];
    if (noel) {
      for (let x = -30, i = 0; x < w + 40; x += 26, i++) b.sph(15 + (i % 3) * 3, '#ffffff', { x, y: top + 8, z: Z1 + 9, sy: 0.5, sx: 1.25 });
      for (let x = -30, i = 0; x < w + 40; x += 30, i++) b.sph(17, '#ffffff', { x, y: top + 84, z: Z1 - 40, sy: 0.42, sx: 1.4 });
      b.sph(24, '#fff', { x: cx, y: top + 127, z: Z1 - 40, sy: 0.35 });
      const c = [RED, GOLD, '#38c6f4', '#7fe05a']; for (let x = -20, i = 0; x < w + 30; x += 22, i++) b.sph(3.8, c[i % 4], { x, y: top - 8 - Math.abs(Math.sin(i * 0.8)) * 5, z: Z1 + 13, plat: true, seg: 9, seg2: 7 });
    }
    // soubassement
    b.box(w + 30, 14, DEPTH + 10, '#8a94ab', { x: w / 2, y: -SLAB - 6, z: zc, r: 2 });
  }, { ombre: false }));
  // jardin
  const herbe = noel ? '#eef8ff' : '#5fcf5a', loin = noel ? '#cfe6fb' : '#45b552';
  const sol3 = new T.Mesh(new T.CircleGeometry(3000, 48), toon({ color: herbe, rim: 0 })); sol3.rotation.x = -PI / 2; sol3.position.set(w / 2, -SLAB - 12, 0); sol3.receiveShadow = true; g.add(sol3);
  g.add(make((b) => {
    for (const [x, r] of [[-420, 260], [-120, 200], [w * 0.5, 320], [w + 180, 220], [w + 470, 280]]) b.sph(r, loin, { x, y: -SLAB - 60, z: -900, sy: 0.75, seg: 24, seg2: 14 });
    const arbre = (x, z, s) => b.at({ x, y: -SLAB - 12, z, s }, () => { b.post(7, 9, 34, WOOD2); for (const [y, r] of [[26, 44], [60, 34], [90, 24]]) { b.cyl(1, r, 46, noel ? '#2f9a68' : '#2fa04e', { y: y + 23, seg: 10 }); if (noel) b.cyl(0.5, r * 0.66, 27, '#fff', { y: y + 36, seg: 10 }); } });
    arbre(-95, -40, 1.3); arbre(-190, -170, 1.7); arbre(w + 100, -50, 1.4); arbre(w + 200, -190, 1.8); arbre(-60, -300, 1.3); arbre(w + 60, -330, 1.5);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const x = s < 0 ? -48 - i * 26 : w + 48 + i * 26; b.block(15, 36, 5, '#fff', { x, y: -SLAB - 12, z: 62, r: 2 }); }
    for (const s of [-1, 1]) b.box(330, 6, 4, '#fff', { x: s < 0 ? -195 : w + 195, y: -SLAB + 6, z: 60 });
    if (noel) b.at({ x: w + 74, y: -SLAB - 12, z: 90 }, () => { b.sph(26, '#fff', { y: 20 }); b.sph(19, '#fff', { y: 54 }); b.sph(14, '#fff', { y: 80 }); b.cyl(1, 3, 15, '#ff8a1f', { x: -14, y: 80, z: 6, rz: PI / 2 + 0.2 }); for (const z of [2, 11]) b.sph(1.9, INK, { x: -11, y: 85, z }); b.tor(14, 3.4, RED, { y: 68, rx: PI / 2 }); b.post(14, 14, 3, INK, { y: 91 }); b.post(9, 9, 14, INK, { y: 93 }); b.rod([14, 58, 0], [38, 74, 6], 1.7, WOOD2); b.rod([-14, 58, 0], [-34, 70, 8], 1.7, WOOD2); });
  }, { ombre: false }));
  if (nuit) { const l = make((b) => b.sph(60, '#fff6c8', { plat: true, seg: 26, seg2: 18 }), { mat: new T.MeshBasicMaterial({ vertexColors: true }), ombre: false }); l.position.set(w * 0.2 - 60, top + 330, -820); g.add(l); const h = halo('#fff2b0', 420, 0.5); h.position.copy(l.position); g.add(h); }
  return g;
}

