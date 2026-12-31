// Papiers peints et sols, peints sur de petites toiles puis collés sur les murs.
import { T, starShape } from './kit.js';
import { W } from './house.js';

const TAU = Math.PI * 2;
export const HI = 166; // hauteur intérieure
const toile = (w, h, k, fn) => {
  const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
  const c = cv.getContext('2d'); c.scale(k, k); fn(c, w, h);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
};

function motif(c, { p, a, b }, w, h) {
  c.fillStyle = a; c.fillRect(0, 0, w, h);
  c.fillStyle = b; c.strokeStyle = b; c.lineCap = 'round';
  if (p === 'raye') for (let x = 6; x < w; x += 20) c.fillRect(x, 0, 8, h);
  if (p === 'planche') for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 3, h); c.fillRect(x + 14, (x * 7) % 120, 8, 3); c.fillRect(x + 9, 30 + ((x * 5) % 100), 5, 3); }
  if (p === 'carreau') for (let y = 0; y < 9; y++) for (let x = y % 2; x < 17; x += 2) c.fillRect(x * 20, y * 20, 20, 20);
  if (p === 'brique') for (let y = 0; y < 12; y++) for (let x = -1; x < 9; x++) { c.beginPath(); c.roundRect(x * 40 + (y % 2) * 20 + 2, y * 14 + 2, 36, 10, 2); c.fill(); }
  if (p === 'losange') for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const X = x * 40 + (y % 2) * 20, Y = y * 40 + 14; c.beginPath(); c.moveTo(X, Y - 18); c.lineTo(X + 18, Y); c.lineTo(X, Y + 18); c.lineTo(X - 18, Y); c.fill(); }
  if (p === 'vague') { c.lineWidth = 3; for (let y = 12; y < h; y += 20) for (let x = y % 40 === 12 ? 0 : 16; x < w; x += 32) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - 6, x + 10, y); c.quadraticCurveTo(x + 15, y + 6, x + 20, y); c.stroke(); } }
  if (p === 'treillis') { c.lineWidth = 4; for (let x = -w; x < w * 2; x += 34) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.moveTo(x + h, h); c.lineTo(x, 0); c.stroke(); } }
  if (p === 'fleur') for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const X = x * 40 + (y % 2) * 20 + 4, Y = y * 36 + 16; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(X + Math.cos((i * TAU) / 5) * 5, Y + Math.sin((i * TAU) / 5) * 5, 3.8, 0, TAU); c.fill(); } c.fillStyle = a; c.beginPath(); c.arc(X, Y, 2.6, 0, TAU); c.fill(); c.fillStyle = b; }
  if (p === 'etoile') for (let i = 0; i < 34; i++) {
    const X = (i * 97) % w, Y = 8 + ((i * 53) % (h - 20)), r = 3 + (i % 3) * 1.6;
    c.beginPath(); for (const q of starShape(r).getPoints(1)) c.lineTo(X + q.x, Y - q.y); c.fill();
  }
}
const ombre = (c, x0, y0, x1, y1, a) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(27,17,64,${a})`); g.addColorStop(1, 'rgba(27,17,64,0)'); c.fillStyle = g; c.fillRect(0, 0, 9999, 9999); };

/** Mur du fond : papier peint, soubassement et ombres peintes dans les angles. */
export const mur = (th) => toile(W, HI, 2, (c, w, h) => {
  motif(c, th, w, h);
  ombre(c, 0, 0, 0, 46, 0.42); ombre(c, 0, 0, 34, 0, 0.32); ombre(c, w, 0, w - 34, 0, 0.32); ombre(c, 0, h, 0, h - 26, 0.3);
});
/** Sol : carrelage dans les pièces d'eau, parquet ailleurs, tapis au milieu. */
export const sol = (th, d) => toile(W, d, 1.6, (c, w, h) => {
  const col = new T.Color(th.s), k = (m) => '#' + col.clone().multiplyScalar(m).getHexString();
  c.fillStyle = th.s; c.fillRect(0, 0, w, h);
  if (th.p === 'carreau') { for (let y = 0; y < h / 22; y++) for (let x = 0; x < w / 22; x++) { c.fillStyle = (x + y) % 2 ? k(1.5) : th.s; c.fillRect(x * 22, y * 22, 22, 22); } }
  else for (let y = 0, i = 0; y < h; y += 15, i++) { c.fillStyle = k([1, 1.18, 0.9, 1.1][i % 4]); c.fillRect(0, y, w, 15); c.fillStyle = k(0.55); c.fillRect(0, y, w, 1.6); for (let x = (i * 71) % 90; x < w; x += 90) c.fillRect(x, y, 1.8, 15); }
  ombre(c, 0, 0, 0, 40, 0.5); ombre(c, 0, 0, 20, 0, 0.25); ombre(c, w, 0, w - 20, 0, 0.25);
});
export const tuiles = () => {
  const t = toile(48, 32, 3, (c) => {
    c.fillStyle = '#8f2318'; c.fillRect(0, 0, 48, 32);
    for (const [y, o] of [[-16, 0], [0, 12], [16, 0]]) for (let x = -24 + o; x < 72; x += 24) {
      const g = c.createLinearGradient(0, y, 0, y + 24); g.addColorStop(0, '#c23a2a'); g.addColorStop(1, '#e2543c');
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.arc(x + 12, y + 11, 12, Math.PI, 0, true); c.lineTo(x + 24, y); c.fillStyle = g; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#6d160e'; c.stroke();
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
export const ciel = (haut, bas, nuit) => toile(256, 512, 1, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, haut); g.addColorStop(0.85, bas); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (nuit) for (let i = 0; i < 90; i++) { c.fillStyle = i % 5 ? '#fff' : '#ffe98a'; c.globalAlpha = 0.4 + (i % 4) * 0.2; c.beginPath(); c.arc((i * 97.3) % w, (i * 53.7) % (h * 0.8), 0.5 + (i % 3) * 0.35, 0, TAU); c.fill(); }
  else for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; const x = (i * 83) % w, y = 40 + ((i * 137) % 300); for (const [dx, dy, r] of [[-14, 3, 9], [0, 0, 13], [15, 3, 10]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); } }
});
