// Les objets. `old` : présents dans le jeu de 1986 d'après les tests d'Amtix et d'Amstrad Action.
// kind : sol (à poser), porte (à percher), siege (sur un fauteuil), lancer.
export const ITEMS = {
  banane: { n: 'Peau de banane', kind: 'sol', pts: 150, old: true, how: 'Pose-la par terre. Alfred glisse, et peut glisser jusqu’au piège suivant.' },
  rateau: { n: 'Râteau', kind: 'sol', pts: 200, old: true, how: 'Pose-le par terre. Le manche fait le reste.' },
  tabouret: { n: 'Tabouret', kind: 'sol', pts: 120, old: true, how: 'Pose-le sur son passage : il trébuche vers l’avant.' },
  seau: { n: 'Seau d’eau', kind: 'porte', pts: 300, old: true, how: 'Perche-le sur une porte ou un passage. La flaque reste glissante.' },
  tarte: { n: 'Tarte à la crème', kind: 'lancer', pts: 200, old: true, how: 'Lance-la en pleine figure : Alfred n’y voit plus rien.' },
  ballon: { n: 'Ballon', kind: 'lancer', pts: 150, old: true, how: 'Il roule loin, même dans la pièce d’à côté.' },
  caillou: { n: 'Caillou', kind: 'lancer', pts: 60, old: true, how: 'Le bruit attire Alfred là où tu veux.' },
  billes: { n: 'Billes', kind: 'sol', pts: 200, how: 'Répands-les par terre et admire la danse.' },
  colle: { n: 'Pot de colle', kind: 'sol', pts: 120, how: 'Alfred reste collé : une cible parfaite.' },
  coussin: { n: 'Coussin péteur', kind: 'siege', pts: 350, how: 'Glisse-le sur un fauteuil et attends qu’il s’assoie.' },
};
export const TRICKS = { ...ITEMS, flaque: { n: 'Flaque d’eau', kind: 'sol', pts: 180 } };
export const POCKETS = 10;
