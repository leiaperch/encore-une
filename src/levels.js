// Le week-end de Valentin. floors/cols : portion de la maison ouverte. test(g) : défi de la 2e étoile.
export const LEVELS = [
  {
    id: 'ven', day: 'Vendredi, 18 h', name: 'Les parents sont partis', floors: [1, 2], cols: [2, 4], time: 120, target: 1500,
    items: { banane: 4, tabouret: 2, tarte: 2, caillou: 1 }, walk: 62, run: 102, tuto: true,
    dare: 'Fais glisser Alfred 3 fois sur une peau de banane', test: (g) => (g.stats.banane || 0) >= 3,
  },
  {
    id: 'sam', day: 'Samedi, 10 h', name: 'Grande toilette', floors: [0, 2], cols: [1, 3], time: 140, target: 2500,
    items: { banane: 3, tabouret: 2, tarte: 2, seau: 3, rateau: 2, caillou: 1 }, walk: 66, run: 112,
    dare: 'Renverse 2 seaux d’eau sur Alfred', test: (g) => (g.stats.seau || 0) >= 2,
  },
  {
    id: 'nuit', day: 'Samedi, 23 h', name: 'Chasse nocturne', floors: [1, 3], cols: [2, 5], time: 150, target: 3000, night: true,
    items: { banane: 3, rateau: 3, tarte: 2, seau: 2, ballon: 2, coussin: 2, caillou: 2 }, walk: 68, run: 119,
    dare: 'Piège Alfred avec le coussin péteur', test: (g) => (g.stats.coussin || 0) >= 1,
  },
  {
    id: 'dim', day: 'Dimanche, midi', name: 'Le grand jeu', floors: [1, 4], cols: [1, 4], time: 170, target: 4000,
    items: { banane: 3, rateau: 2, tabouret: 2, tarte: 3, seau: 2, ballon: 2, coussin: 2, billes: 2, colle: 2, caillou: 1 }, walk: 72, run: 125,
    dare: 'Enchaîne 4 bêtises sans qu’il se calme', test: (g) => g.bestChain >= 4,
  },
  {
    id: 'soir', day: 'Dimanche, 17 h', name: 'Ils rentrent à 20 h !', floors: [0, 4], cols: [0, 4], time: 190, target: 5000,
    items: { banane: 4, rateau: 3, tabouret: 2, tarte: 3, seau: 3, ballon: 2, coussin: 3, billes: 3, colle: 2, caillou: 2 }, walk: 76, run: 131,
    dare: 'Réussis 6 bêtises différentes', test: (g) => Object.keys(g.stats).length >= 6,
  },
  {
    id: 'libre', day: 'Sans fin', name: 'Les 30 pièces', floors: [0, 4], cols: [0, 5], time: 0, target: 0,
    items: { banane: 5, rateau: 4, tabouret: 3, tarte: 4, seau: 4, ballon: 3, coussin: 3, billes: 3, colle: 3, caillou: 3 }, walk: 74, run: 124,
    dare: '', test: () => false,
  },
];
