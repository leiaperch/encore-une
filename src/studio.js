// Le moteur 3D partagé (un seul contexte WebGL), l'éclairage et le « photomaton » qui fabrique les icônes.
import { T } from './kit.js';
import { objet } from './objets.js';
import { Valentin, Alfred } from './perso.js';
import { piece } from './maison.js';
import { W, H, buildHouse } from './house.js';

let R = null;
/** Crée le moteur. Lève une erreur si le téléphone n'a pas WebGL. */
export function moteur() {
  if (R) return R;
  const canvas = document.createElement('canvas');
  canvas.id = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.setClearColor(0, 0); R.setPixelRatio(1);
  R.debug.checkShaderErrors = false;
  return R;
}
export function taille(w, h) { if (R.domElement.width !== w || R.domElement.height !== h) R.setSize(w, h, false); }

/** Éclairage de base : ciel doux et soleil de devant, en haut à gauche. */
export function lumieres(scene, { ombre = 0 } = {}) {
  const ciel = new T.HemisphereLight('#ffffff', '#c9b6ff', 1.5), soleil = new T.DirectionalLight('#fff1d8', 2.1);
  soleil.position.set(-190, 330, 420);
  if (ombre) {
    soleil.castShadow = true; soleil.shadow.mapSize.set(ombre, ombre); soleil.shadow.bias = -0.0015; soleil.shadow.normalBias = 1.2; soleil.shadow.radius = 3;
    Object.assign(soleil.shadow.camera, { left: -230, right: 230, top: 260, bottom: -260, near: 60, far: 1200 });
  }
  scene.add(ciel, soleil, soleil.target);
  return { ciel, soleil };
}

let plateau = null;
/** Photographie un modèle sur fond transparent. cx, cy : centre ; dy : hauteur cadrée. */
function photo(o, w, h, cx, cy, dy, avant) {
  moteur();
  if (!plateau) { plateau = new T.Scene(); lumieres(plateau); }
  const dx = (dy * w) / h, cam = new T.OrthographicCamera(-dx / 2, dx / 2, dy / 2, -dy / 2, 1, 3000);
  cam.position.set(cx, cy + 120, 900); cam.lookAt(cx, cy, 0);
  plateau.add(o); taille(w, h); R.setRenderTarget(null); R.setViewport(0, 0, w, h); R.setScissorTest(false);
  R.render(plateau, cam); plateau.remove(o);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); avant?.(c); c.drawImage(R.domElement, 0, 0);
  return cv;
}

const CADRE = { banane: [0, 11, 40], rateau: [-4, 6, 48], tabouret: [0, 12, 40], seau: [0, 18, 44], tarte: [0, 14, 42], ballon: [0, 11, 30], caillou: [0, 7, 30], billes: [0, 7, 36], colle: [0, 13, 42], coussin: [2, 6, 38], flaque: [5, 0, 60] };
/** Icône d'un objet, en image. */
export function icone(type) {
  const o = new T.Group().add(objet(type)); o.rotation.set(0.28, type === 'rateau' ? -0.7 : -0.5, type === 'rateau' ? 0.5 : 0);
  const [cx, cy, dy] = CADRE[type];
  return photo(o, 168, 168, cx, cy, dy).toDataURL();
}

const visages = new Map();
let modele = null;
/** Visage d'Alfred, gardé en mémoire par humeur et par degré de rouge. */
export function visage(mood, red, cream = false) {
  const q = Math.round(red * 6), key = `${mood}${q}${cream}`;
  if (!visages.has(key)) {
    modele ??= new Alfred(); modele.k = {};
    modele.update({ pose: 'idle', mood, red: q / 6, t: 1, cream: cream ? 1 : 0 });
    const h = modele.head, p = h.parent, pos = h.position.clone(); const g = new T.Group().add(h); h.position.set(0, 0, 0); g.rotation.y = -1.05;
    visages.set(key, photo(g, 144, 160, 1, 17, 44)); p.add(h); h.position.copy(pos);
  }
  return visages.get(key);
}
export function frimousse(w, h) {
  const v = new Valentin(); v.update({ t: 1 }); v.root.rotation.y = -0.95;
  return photo(v.root, w, h, 0, 50, 53);
}
/** Vignette d'un niveau : une de ses pièces. */
const vignettes = new Map();
export function vignette(level, noel) {
  if (!vignettes.has(level.id)) {
    const m = buildHouse(level), r = m.rooms[Math.min(1, m.nf - 1)][Math.floor(m.nc / 2)];
    const g = piece(r, m.links.filter((l) => l.c === r.c && (l.f === r.f || l.f === r.f - 1)), { noel });
    const cv = photo(g, 312, 198, W / 2, H / 2 - 10, 172);
    if (level.night) { const c = cv.getContext('2d'); c.fillStyle = 'rgba(16,10,80,.5)'; c.fillRect(0, 0, 312, 198); }
    g.traverse((q) => { if (q.userData.tex) q.userData.tex.dispose(); });
    vignettes.set(level.id, cv);
  }
  return vignettes.get(level.id);
}
