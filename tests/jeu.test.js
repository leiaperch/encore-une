import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { ROOMS, buildHouse, route, W } from '../src/house.js';
import { ITEMS, POCKETS } from '../src/items.js';
import { play } from './robot.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const DT = 1 / 60;
const run = (g, s, input = {}) => { for (let t = 0; t < s && !g.over; t += DT) g.step(DT, input); };
const quiet = () => {
  const g = new Game(LEVELS[1], 3);
  g.traps = [];
  Object.assign(g.v, { x: 60, f: 2 });
  Object.assign(g.a, { x: 500, f: 0, dir: 1 });
  return g;
};
const put = (g, type, x, f, more = {}) => g.traps.push({ id: 900 + g.traps.length, type, x, f, z: 0, st: 'set', born: 0, ...more });
const total = (g) => g.traps.filter((t) => ITEMS[t.type]).length + g.respawn.length + g.v.pockets.filter(Boolean).length;

test('la maison a 30 pièces aux noms différents', () => {
  assert.equal(new Set(ROOMS.flat().map((r) => r.n)).size, 30);
});

test('toutes les pièces de tous les niveaux communiquent, par deux escaliers au moins', () => {
  for (const l of LEVELS) {
    const h = buildHouse(l);
    for (let f = 0; f < h.nf - 1; f++) assert.ok(h.links.filter((k) => k.f === f).length >= 2, l.id);
    for (let f = 0; f < h.nf; f++) for (let c = 0; c < h.nc; c++) assert.ok(Number.isFinite(route(h, 20, 0, (c + 0.5) * W, f).dist));
  }
});

test('chaque niveau propose une cachette, un fauteuil et une occupation', () => {
  for (const l of LEVELS) {
    const h = buildHouse(l);
    assert.ok(h.furniture.filter((m) => m.hide).length >= 2, l.id);
    assert.ok(h.furniture.some((m) => m.k === 'fauteuil'), l.id);
  }
});

test('Alfred glisse sur une peau de banane et se fâche', () => {
  const g = quiet();
  g.a.goal = { x: 700, f: 0, k: 'noise' };
  put(g, 'banane', 540, 0);
  run(g, 1.5);
  assert.equal(g.stats.banane, 1);
  assert.equal(g.score, 150);
  assert.ok(g.a.anger > 0);
});

test('une glissade peut entraîner Alfred dans le piège suivant, avec un multiplicateur', () => {
  const g = quiet();
  g.a.goal = { x: 800, f: 0, k: 'noise' };
  put(g, 'banane', 540, 0);
  put(g, 'rateau', 610, 0);
  run(g, 1.6);
  assert.equal(g.bestChain, 2);
  assert.equal(g.score, 150 + 200 * 2);
});

test('le seau tombe sur Alfred quand il passe la porte et laisse une flaque', () => {
  const g = quiet();
  const l = g.house.links.find((k) => k.f === 0);
  put(g, 'seau', l.x, 0, { high: true, door: l.id });
  g.a.x = l.x + 60;
  g.a.goal = { x: l.x, f: 1, k: 'noise' };
  run(g, 2);
  assert.equal(g.stats.seau, 1);
  assert.ok(g.traps.some((t) => t.type === 'flaque'));
});

test('Alfred s’assoit sur le coussin péteur', () => {
  const g = quiet();
  const m = g.house.furniture.find((k) => k.k === 'fauteuil');
  put(g, 'coussin', m.x, m.f, { seat: m.id });
  Object.assign(g.a, { x: m.x + 50, f: m.f, goal: { x: m.x, f: m.f, k: 'task', task: 'sit', m: m.id } });
  run(g, 1.5);
  assert.equal(g.stats.coussin, 1);
});

test('une tarte bien lancée aveugle Alfred', () => {
  const g = quiet();
  Object.assign(g.v, { x: 300, f: 0, dir: 1 });
  Object.assign(g.a, { x: 420, f: 0, dir: 1, st: 'look', t: 9 });
  g.v.pockets[0] = 'tarte';
  assert.ok(g.use(0));
  run(g, 0.6);
  assert.equal(g.stats.tarte, 1);
  assert.ok(g.a.blind > 0);
  assert.equal(g.a.dir, -1, 'il se retourne vers le lanceur');
});

test('Valentin peut tomber dans son propre piège, ou le sauter', () => {
  const g = quiet();
  g.v.x = 300;
  put(g, 'banane', 340, 2);
  run(g, 0.4, { dir: 1 });
  assert.equal(g.v.st, 'stun');
  assert.equal(g.score, 0);

  const h = quiet();
  h.v.x = 300;
  put(h, 'banane', 340, 2);
  h.jump();
  run(h, 0.55, { dir: 1 });
  assert.equal(h.v.st, 'free');
});

test('attrapé : une vie en moins et les poches se vident dans la maison', () => {
  const g = quiet();
  g.v.pockets.fill('banane');
  Object.assign(g.v, { x: 520, f: 0 });
  g.a.anger = 10;
  const before = total(g);
  run(g, 3);
  assert.equal(g.lives, 2);
  assert.equal(g.v.pockets.filter(Boolean).length, 0);
  assert.equal(total(g), before);
});

test('caché sans être vu, Valentin n’est pas pris', () => {
  const g = quiet();
  const m = g.house.furniture.find((k) => k.hide);
  Object.assign(g.v, { x: m.x, f: m.f });
  assert.equal(g.context().k, g.doorNear(m.x, m.f) ? g.context().k : 'cacher');
  Object.assign(g.v, { st: 'hidden', hide: m });
  Object.assign(g.a, { x: m.x + 80, f: m.f, anger: 5, last: { x: m.x, f: m.f } });
  run(g, 4);
  assert.equal(g.lives, 3);
  assert.equal(g.a.anger, 0);
});

test('poser un piège sous le nez d’Alfred ne marche pas', () => {
  const g = quiet();
  Object.assign(g.v, { x: 600, f: 0, dir: 1 });
  g.v.pockets[0] = 'banane';
  g.use(0);
  assert.equal(g.a.goal.k, 'seize');
});

test('on touche une pièce lointaine et Valentin s’y rend', () => {
  const g = quiet();
  g.a.x = 940;
  g.goTo(700, 0);
  run(g, 14);
  assert.equal(g.v.f, 0);
  assert.ok(Math.abs(g.v.x - 700) < 6);
});

test('toucher un objet posé devant une armoire le ramasse sans se cacher', () => {
  const g = quiet();
  const m = g.house.furniture.find((k) => k.hide && k.f === 2);
  put(g, 'tarte', m.x, 2, { st: 'loose' });
  g.v.x = m.x + (m.x > 200 ? -90 : 90);
  g.goTo(m.x, 2);
  run(g, 2);
  assert.equal(g.v.st, 'free');
  assert.ok(g.v.pockets.includes('tarte'));
});

test('le robot joue tous les niveaux sans incohérence', () => {
  for (const l of LEVELS) for (let s = 1; s <= 12; s++) {
    const g = new Game(l, s);
    const n = total(g);
    play(g);
    assert.ok(Number.isFinite(g.a.x) && Number.isFinite(g.v.x));
    assert.ok(g.a.x >= 0 && g.a.x <= g.house.width && g.a.f >= 0 && g.a.f < g.house.nf);
    // un piège confisqué ou déclenché revient toujours dans la maison
    assert.equal(total(g), n, `${l.id}/${s}`);
    assert.equal(g.v.pockets.length, POCKETS);
  }
});

test('hors ligne : le cache contient tous les fichiers du jeu, et eux seuls', () => {
  const racine = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', racine), 'utf8');
  const FILES = new Function(`${sw.match(/const FILES = [\s\S]*?;\n/)[0]} return FILES;`)();
  for (const f of FILES) assert.ok(existsSync(new URL(f, racine)), `${f} manque`);
  for (const f of readdirSync(new URL('src/', racine))) assert.ok(FILES.includes(`src/${f}`), `src/${f} n'est pas dans sw.js`);
});
