// La maison : 5 étages x 6 pièces = 30 pièces, comme dans le jeu de 1986.
// Unités « monde » : une pièce fait W x H, l'étage 0 est le plus bas.

export const W = 320;
export const H = 180;
export const SLAB = 14; // épaisseur du plancher
export const DOOR_X = [90, 237]; // place des portes dans une pièce (étage pair / impair)
export const SLOT_X = { L: 36, A: 90, C: 163, B: 237, R: 288 };

// Ce qu'on peut faire avec les meubles. `task` : occupation d'Alfred. `hide` : cachette.
export const FURNITURE = {
  armoire: { hide: true },
  fauteuil: { task: 'sit' },
  telephone: { task: 'phone' },
  biblio: { task: 'dust' },
  plante: { task: 'dust' },
  cuisiniere: { task: 'dust' },
  tonneaux: { task: 'dust' },
  piano: { task: 'dust' },
  machine: { task: 'dust' },
  horloge: { task: 'dust' },
};

// p : motif du mur, a/b : couleurs, s : sol. L A C B R : meubles (A et B seulement s'il n'y a pas de porte).
const r = (n, p, a, b, s, L, C, R, mur, A = 'plante', B = 'tableau') => ({ n, p, a, b, s, L, C, R, mur, A, B });

export const ROOMS = [
  [ // Sous-sol
    r('Cave à vin', 'brique', '#a5573f', '#8a4433', '#6d5a55', 'tonneaux', 'casier', 'caisses', '', 'armoire', 'tonneaux'),
    r('Buanderie', 'carreau', '#8fd8e8', '#6cc3d8', '#5b7f8c', 'machine', 'etendoir', 'armoire', '', 'machine', 'caisses'),
    r('Chaufferie', 'brique', '#7d6a8a', '#685674', '#51465c', 'armoire', 'chaudiere', 'caisses', '', 'caisses', 'tonneaux'),
    r('Atelier', 'planche', '#d9a05b', '#c68a45', '#7a5230', 'caisses', 'etabli', 'armoire', 'outils', 'caisses', 'tonneaux'),
    r('Cellier', 'brique', '#c98b5a', '#b17547', '#7b5a43', 'tonneaux', 'etagere', 'caisses', '', 'armoire', 'caisses'),
    r('Garage', 'brique', '#8c97a8', '#77839a', '#555d6b', 'caisses', 'voiture', 'armoire', '', 'caisses', 'caisses'),
  ],
  [ // Rez-de-chaussée
    r('Véranda', 'treillis', '#c6f0a8', '#8fce6b', '#d58b4e', 'plante', 'banc', 'plante', 'fenetre', 'plante', 'plante'),
    r('Cuisine', 'carreau', '#ffe27a', '#ffd042', '#d1583b', 'frigo', 'cuisiniere', 'armoire', 'casseroles', 'evier', 'plante'),
    r('Salle à manger', 'losange', '#ff9d5c', '#ff8538', '#8a3d22', 'horloge', 'table', 'plante', 'lustre', 'armoire', 'biblio'),
    r('Grand salon', 'raye', '#fff6ee', '#e2202c', '#1d8a83', 'telephone', 'sapin', 'fauteuil', 'appliques', 'armoire', 'biblio'),
    r('Entrée', 'vague', '#2fe0ee', '#1497c9', '#12807a', 'horloge', 'telephone', 'armoire', 'miroir', 'plante', 'fauteuil'),
    r('Bibliothèque', 'raye', '#2f7f5a', '#256b4b', '#6b3b1e', 'biblio', 'biblio', 'fauteuil', '', 'biblio', 'armoire'),
  ],
  [ // Premier étage
    r('Chambre des parents', 'fleur', '#ffc2d6', '#f27aa5', '#a0572f', 'armoire', 'grandlit', 'lampe', 'tableau', 'plante', 'fauteuil'),
    r('Salle de bain', 'carreau', '#b7f3ff', '#86e2f7', '#4a93c4', 'lavabo', 'baignoire', 'armoire', 'miroir', 'machine', 'plante'),
    r('Chambre de Valentin', 'etoile', '#4b5be8', '#ffd93b', '#e8763a', 'coffre', 'petitlit', 'armoire', 'fusee', 'coffre', 'armoire'),
    r('Bureau', 'losange', '#8fd1a5', '#74bd8d', '#74401f', 'biblio', 'bureau', 'fauteuil', 'tableau', 'horloge', 'armoire'),
    r('Couloir', 'raye', '#ffe9b0', '#f0a93a', '#a3273a', 'armoire', 'telephone', 'plante', 'appliques', 'horloge', 'fauteuil'),
    r('Dressing', 'fleur', '#d9b8ff', '#a876ea', '#6d4a9a', 'armoire', 'miroirpied', 'armoire', 'lustre', 'armoire', 'fauteuil'),
  ],
  [ // Deuxième étage
    r('Salle de musique', 'raye', '#7a2a66', '#93357b', '#c9823f', 'plante', 'piano', 'fauteuil', 'tableau', 'horloge', 'armoire'),
    r('Lingerie', 'vague', '#ffd5c2', '#ff9f87', '#b96a4a', 'machine', 'etendoir', 'armoire', '', 'armoire', 'caisses'),
    r("Chambre d'amis", 'fleur', '#bfe6ff', '#6aaef0', '#96603a', 'lampe', 'grandlit', 'armoire', 'fenetre', 'plante', 'fauteuil'),
    r("Chambre d'Alfred", 'losange', '#7f8bb0', '#6b77a0', '#4a3a4a', 'horloge', 'petitlit', 'fauteuil', 'portrait', 'armoire', 'biblio'),
    r('Salle de jeux', 'etoile', '#ff7b54', '#ffe04a', '#2c9f8f', 'coffre', 'billard', 'fauteuil', 'lustre', 'coffre', 'armoire'),
    r('Galerie', 'raye', '#f4efe2', '#d8cdb4', '#8b1f2f', 'plante', 'statue', 'armoire', 'tableau', 'statue', 'fauteuil'),
  ],
  [ // Grenier
    r('Pigeonnier', 'planche', '#c9a27a', '#b38c64', '#7d5a3c', 'caisses', 'nichoirs', 'caisses', '', 'armoire', 'caisses'),
    r('Grenier', 'planche', '#a8794f', '#936640', '#5f4128', 'malle', 'mannequin', 'armoire', 'lucarne', 'caisses', 'malle'),
    r('Observatoire', 'etoile', '#23235f', '#ffe98a', '#4b3a78', 'biblio', 'telescope', 'fauteuil', '', 'armoire', 'malle'),
    r('Débarras', 'planche', '#b58d6f', '#9f775a', '#64483a', 'armoire', 'velo', 'caisses', 'lucarne', 'malle', 'caisses'),
    r('Atelier de peinture', 'uni', '#f7ead0', '#f7ead0', '#a96f43', 'plante', 'chevalet', 'fauteuil', 'lucarne', 'armoire', 'malle'),
    r('Cabane secrète', 'planche', '#d6873f', '#bd7130', '#6b3f1e', 'coffre', 'tente', 'malle', 'lampions', 'armoire', 'coffre'),
  ],
];

// Colonnes où un escalier relie l'étage f à l'étage f+1 : toujours au moins deux, pour ne jamais être coincé.
function linkColumns(f, cols) {
  if (cols <= 3) return [0, cols - 1];
  const list = f % 2 ? [1, cols - 2] : [0, cols - 1];
  if (cols >= 6) list.push(f % 2 ? 3 : 2);
  return [...new Set(list)];
}

/** Construit la partie de la maison ouverte pour un niveau. floors/cols : [début, fin] inclus. */
export function buildHouse({ floors: [f0, f1], cols: [c0, c1] }) {
  const nf = f1 - f0 + 1;
  const nc = c1 - c0 + 1;
  const links = [];
  for (let f = 0; f < nf - 1; f++) {
    for (const c of linkColumns(f, nc)) links.push({ id: links.length, f, c, x: c * W + DOOR_X[f % 2] });
  }
  const rooms = [];
  const furniture = [];
  for (let f = 0; f < nf; f++) {
    rooms.push([]);
    for (let c = 0; c < nc; c++) {
      const theme = ROOMS[f0 + f][c0 + c];
      const busy = links.filter((l) => l.c === c && (l.f === f || l.f === f - 1)).map((l) => l.x - c * W);
      const items = [];
      for (const slot of ['L', 'A', 'C', 'B', 'R']) {
        if (slot === 'A' && busy.includes(DOOR_X[0])) continue;
        if (slot === 'B' && busy.includes(DOOR_X[1])) continue;
        const k = theme[slot];
        if (!k) continue;
        const m = { id: furniture.length, k, f, c, x: c * W + SLOT_X[slot], ...FURNITURE[k] };
        items.push(m);
        furniture.push(m);
      }
      rooms[f].push({ f, c, theme, items, real: [f0 + f, c0 + c] });
    }
  }
  return { nf, nc, width: nc * W, rooms, links, furniture, base: f0 };
}

export const roomAt = (house, x, f) => house.rooms[f][Math.max(0, Math.min(house.nc - 1, Math.floor(x / W)))];

const STAIR_COST = 60;

/** Prochaine étape pour aller de (x,f) à (tx,tf) : { dist, link } ; link = porte à prendre, ou null si même étage. */
export function route(house, x, f, tx, tf) {
  if (f === tf) return { dist: Math.abs(tx - x), link: null };
  const up = tf > f ? 1 : -1;
  let best = { dist: Infinity, link: null };
  for (const l of house.links) {
    if (l.f !== (up > 0 ? f : f - 1)) continue;
    const d = Math.abs(l.x - x) + STAIR_COST + route(house, l.x, f + up, tx, tf).dist;
    if (d < best.dist) best = { dist: d, link: l };
  }
  return best;
}
