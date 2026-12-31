// Statistiques d'équilibrage : node tools/equilibre.js [vitesse de réaction, 1 = très vif, 0.2 = lent]
import { Game } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { play } from '../tests/robot.js';

for (const l of LEVELS) {
  const gs = Array.from({ length: 60 }, (_, i) => play(new Game(l, i + 1), { skill: Number(process.argv[2] || 1) }));
  const scores = gs.map((g) => g.score).sort((a, b) => a - b);
  const mean = (f) => (gs.reduce((s, g) => s + f(g), 0) / gs.length).toFixed(2);
  console.log(l.id.padEnd(6), 'objectif', l.target, '| score q25/méd/q75', scores[15], scores[30], scores[45],
    '| gagné', mean((g) => +(g.over === 'win')), 'défi', mean((g) => +l.test(g)), 'pris', mean((g) => g.caught), 'durée', mean((g) => g.t),
    'bêtises', mean((g) => Object.values(g.stats).reduce((a, b) => a + b, 0)));
}
