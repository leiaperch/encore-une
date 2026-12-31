// Un petit joueur automatique : il ramasse, piège, lance et s'enfuit. Sert aux tests et à l'équilibrage.
import { ITEMS } from '../src/items.js';
import { W } from '../src/house.js';

export function play(g, { skill = 1, limit = 400 } = {}) {
  const dt = 1 / 60;
  let think = 0;
  const { v, a } = g;
  while (!g.over && g.t < limit) {
    g.events.length = 0;
    think -= dt;
    if (think <= 0) {
      think = 0.25 / skill;
      const d = a.x - v.x;
      const near = a.f === v.f && Math.abs(d) < W * 0.9;
      const slot = (k) => v.pockets.findIndex((p) => p && ITEMS[p].kind === k);
      if (v.st === 'hidden' && a.anger <= 0) g.action();
      if (v.st === 'free') {
        if (near && a.st !== 'hit' && Math.abs(d) > 60) {
          const i = slot('lancer');
          if (i >= 0 && a.blind <= 0) { v.dir = Math.sign(d); g.use(i); }
          else if (slot('sol') >= 0 && (a.anger > 0 || a.dir === Math.sign(d))) { v.dir = Math.sign(d); g.use(slot('sol')); }
        }
        if (g.context()?.link && slot('porte') >= 0) g.use(slot('porte'));
        if (slot('siege') >= 0) g.use(slot('siege'));
        if (a.anger > 0 && near && a.st !== 'hit') {
          const away = d > 0 ? -1 : 1;
          const links = g.house.links.filter((l) => (l.f === v.f || l.f === v.f - 1) && (l.x - v.x) * away > -20);
          const l = links.sort((p, q) => Math.abs(p.x - v.x) - Math.abs(q.x - v.x))[0];
          if (l) g.goTo(l.x, v.f); else g.goTo(v.x + away * 200, v.f);
        } else if (!v.auto) {
          const loose = g.traps.filter((t) => t.st === 'loose').sort((p, q) => cost(p) - cost(q))[0];
          if (loose && v.pockets.filter(Boolean).length < 5) g.goTo(loose.x, loose.f);
          else if (a.anger <= 0) g.goTo(a.x + a.dir * 130, a.f);
        }
      }
    }
    g.step(dt, {});
  }
  function cost(t) { return Math.abs(t.x - v.x) + Math.abs(t.f - v.f) * 300; }
  return g;
}
