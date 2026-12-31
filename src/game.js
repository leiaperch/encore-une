// Les règles du jeu, sans aucun affichage : tout se teste avec Node.
import { W, buildHouse, roomAt, route } from './house.js';
import { TRICKS, ITEMS, POCKETS } from './items.js';

export const V_SPEED = 158;
const GRAVITY = 760;
const JUMP = 245;
const EDGE = 16;
const MAX_ANGER = 24;

const SAY = {
  hit: ['VALENTIN !!!', 'Ah, le garnement !', 'Attends un peu !', 'C’est ENCORE toi !', 'Mon gilet tout propre !', 'Cette fois, je t’attrape !'],
  lost: ['Où est-il passé ?', 'Montre-toi !', 'Je sais que tu es là…', 'Hmm…'],
  calm: ['Ouf… du calme.', 'Respire, Alfred, respire.', 'Bon. Où en étais-je ?', 'Quel week-end…'],
  seen: ['Hep ! Je t’ai vu !', 'Pas de ça ici !'],
  noise: ['Tiens, quel est ce bruit ?', 'Il y a quelqu’un ?'],
  catch: ['Je te tiens ! Vide tes poches !', 'Allez, on secoue !'],
};

// Durée de chaque chute et élan qu'elle donne.
const FALL = {
  banane: { t: 2.0, v: 250, slide: 0.75 },
  flaque: { t: 1.9, v: 220, slide: 0.7 },
  billes: { t: 2.3, v: 95, slide: 1.4 },
  tabouret: { t: 1.7, v: 170, slide: 0.5 },
  ballon: { t: 1.5, v: -130, slide: 0.35 },
  rateau: { t: 1.7, v: -70, slide: 0.35 },
  seau: { t: 2.0, v: 0, slide: 0 },
  tarte: { t: 0.9, v: -40, slide: 0.3 },
  caillou: { t: 0.7, v: -20, slide: 0.2 },
  colle: { t: 3.6, v: 0, slide: 0 },
  coussin: { t: 1.8, v: 0, slide: 0 },
};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor(level, seed = 1) {
    this.level = level;
    this.rand = rng(seed);
    this.house = buildHouse(level);
    this.time = level.time;
    this.t = 0;
    this.score = 0;
    this.lives = 3;
    this.stats = {};
    this.bestChain = 0;
    this.caught = 0;
    this.over = null; // 'win' | 'fail'
    this.events = [];
    this.traps = []; // { type, x, f, st: 'loose' | 'set' | 'fly', ... }
    this.respawn = [];
    this.nextId = 1;
    const { nc, nf } = this.house;
    this.v = {
      x: W * 0.55, f: Math.min(1, nf - 1), z: 0, vz: 0, dir: 1, vx: 0, st: 'free', t: 0, safe: 0,
      pockets: Array(POCKETS).fill(null), auto: null, hide: null, phase: 0,
    };
    this.a = {
      x: (nc - 0.45) * W, f: 0, dir: -1, vx: 0, st: 'walk', t: 0, anger: 0, chain: 0, blind: 0, wet: 0,
      goal: null, look: 0, say: null, phase: 0, hit: null, search: 0, guard: 0,
    };
    for (const [type, n] of Object.entries(level.items)) for (let i = 0; i < n; i++) this.drop(type);
    if (level.tuto) {
      const b = this.traps.find((t) => t.type === 'banane');
      Object.assign(b, { x: this.v.x + 70, f: this.v.f });
    }
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  say(key, d = 1.8) { this.a.say = { text: this.pick(SAY[key]), t: d }; }

  /** Pose un objet à ramasser quelque part dans la maison, à l'écart des portes et des autres objets. */
  drop(type) {
    const h = this.house;
    let x = 0, f = 0;
    for (let i = 0; i < 40; i++) {
      f = Math.floor(this.rand() * h.nf);
      x = 26 + this.rand() * (h.width - 52);
      const near = this.traps.some((t) => t.f === f && Math.abs(t.x - x) < 46);
      const door = h.links.some((l) => (l.f === f || l.f === f - 1) && Math.abs(l.x - x) < 34);
      const wall = x % W < 22 || x % W > W - 22;
      if (!near && !door && !wall) break;
    }
    this.traps.push({ id: this.nextId++, type, x, f, z: 0, st: 'loose', born: this.t });
  }

  consume(trap) {
    this.traps.splice(this.traps.indexOf(trap), 1);
    if (ITEMS[trap.type]) this.respawn.push({ type: trap.type, t: 7 });
  }

  doorNear(x, f, d = 26) {
    let best = null;
    for (const l of this.house.links) {
      if (l.f !== f && l.f !== f - 1) continue;
      const k = Math.abs(l.x - x);
      if (k < d && (!best || k < Math.abs(best.x - x))) best = l;
    }
    return best;
  }

  /** Ce que ferait le bouton d'action maintenant. */
  context() {
    const v = this.v;
    if (v.st === 'hidden') return { k: 'sortir' };
    if (v.st !== 'free' || v.z > 0) return null;
    const l = this.doorNear(v.x, v.f);
    if (l) return { k: l.f === v.f ? 'monter' : 'descendre', link: l };
    const m = this.house.furniture.find((q) => q.hide && q.f === v.f && Math.abs(q.x - v.x) < 26);
    if (m) return { k: 'cacher', m };
    const t = this.traps.find((q) => q.st === 'set' && q.type !== 'flaque' && q.f === v.f && Math.abs(q.x - v.x) < 32);
    if (t && v.pockets.includes(null)) return { k: 'reprendre', trap: t };
    return null;
  }

  action() {
    const c = this.context();
    const v = this.v;
    if (!c) return false;
    v.auto = null;
    if (c.link) {
      v.st = 'door';
      v.t = 0;
      v.x = c.link.x;
      v.link = c.link;
      v.to = c.link.f === v.f ? v.f + 1 : c.link.f;
      this.emit('door', { x: v.x, f: v.f });
    } else if (c.k === 'cacher') {
      v.st = 'hidden';
      v.hide = c.m;
      v.x = c.m.x;
      this.a.knows = this.a.anger > 0 && this.sees();
      this.emit('hide', { x: v.x, f: v.f });
    } else if (c.k === 'sortir') {
      v.st = 'free';
      v.hide = null;
      this.a.knows = false;
      this.emit('hide', { x: v.x, f: v.f });
    } else {
      v.pockets[v.pockets.indexOf(null)] = c.trap.type;
      this.traps.splice(this.traps.indexOf(c.trap), 1);
      this.emit('pickup', { x: v.x, f: v.f, item: c.trap.type });
    }
    return true;
  }

  jump() {
    const v = this.v;
    if (v.st !== 'free' || v.z > 0) return;
    v.vz = JUMP;
    v.z = 0.01;
    this.emit('jump', { x: v.x, f: v.f });
  }

  /** Utilise l'objet de la poche i. */
  use(i) {
    const v = this.v;
    const type = v.pockets[i];
    if (!type || v.st !== 'free') return false;
    const no = (msg) => { this.emit('no', { msg }); return false; };
    const kind = ITEMS[type].kind;
    const trap = { id: this.nextId++, type, x: v.x, f: v.f, z: 0, st: 'set', born: this.t };
    if (kind === 'lancer') {
      const ball = type === 'ballon';
      Object.assign(trap, { st: 'fly', z: ball ? 12 : 38, vx: v.dir * (ball ? 270 : 330), vz: ball ? 60 : type === 'caillou' ? 150 : 110, x: v.x + v.dir * 12, left: 1.9 });
      this.emit('throw', { x: v.x, f: v.f });
    } else {
      if (v.z > 0) return false;
      if (kind === 'porte') {
        const l = this.doorNear(v.x, v.f, 44);
        const wall = Math.round(v.x / W) * W;
        if (l) trap.x = l.x;
        else if (wall > 0 && wall < this.house.width && Math.abs(wall - v.x) < 44) trap.x = wall;
        else return no('Il faut une porte ou un passage !');
        trap.high = true;
        trap.door = l ? l.id : null;
        if (this.traps.some((q) => q.high && q.f === trap.f && q.x === trap.x)) return no('Il y a déjà un seau ici !');
      } else if (kind === 'siege') {
        const m = this.house.furniture.find((q) => q.k === 'fauteuil' && q.f === v.f && Math.abs(q.x - v.x) < 44);
        if (!m) return no('Il faut un fauteuil !');
        if (this.traps.some((q) => q.seat === m.id)) return no('Il y a déjà un coussin ici !');
        trap.x = m.x;
        trap.seat = m.id;
      } else {
        const free = (x) => x > EDGE + 4 && x < this.house.width - EDGE - 4 && !this.traps.some((q) => q.st === 'set' && !q.high && q.seat == null && q.f === v.f && Math.abs(q.x - x) < 16);
        const x = [v.x + v.dir * 26, v.x - v.dir * 26].find(free);
        if (x === undefined) return no('Pas la place ici !');
        trap.x = x;
      }
      this.emit('place', { x: trap.x, f: trap.f, item: type });
      // Pris sur le fait : Alfred vient confisquer le piège.
      if (this.a.st !== 'hit' && this.a.anger <= 0 && this.sees()) {
        this.a.goal = { x: trap.x, f: trap.f, k: 'seize', trap: trap.id };
        this.a.st = 'walk';
        this.say('seen');
        this.emit('seen');
      }
    }
    v.pockets[i] = null;
    this.traps.push(trap);
    return true;
  }

  /** Alfred voit-il Valentin ? */
  sees() {
    const { a, v } = this;
    if (a.blind > 0 || a.f !== v.f || v.st === 'hidden' || v.st === 'door' || a.st === 'door') return false;
    const d = v.x - a.x;
    const far = (this.level.night ? 0.7 : 1.05) * W;
    if (a.anger > 0) return Math.abs(d) < far;
    return Math.abs(d) < far * 0.8 && Math.sign(d) === a.dir;
  }

  step(dt, input = {}) {
    if (this.over) return;
    this.t += dt;
    if (this.level.time) {
      this.time = Math.max(0, this.time - dt);
      if (this.time === 0 && this.a.st !== 'hit' && this.a.st !== 'catch') return this.finish();
    }
    this.stepValentin(dt, input);
    this.stepTraps(dt);
    this.stepAlfred(dt);
    for (const r of this.respawn) r.t -= dt;
    this.respawn = this.respawn.filter((r) => r.t > 0 || (this.drop(r.type), false));
  }

  finish() {
    const g = this;
    const ok = g.score >= g.level.target; // même envoyé au lit, un objectif atteint reste atteint
    g.stars = g.level.time ? [ok, ok && g.level.test(g), ok && g.caught === 0] : [];
    g.over = g.level.time ? (ok ? 'win' : 'fail') : 'fin';
    g.emit('over', { how: g.over });
  }

  stepValentin(dt, input) {
    const v = this.v;
    v.vx = 0;
    v.safe = Math.max(0, v.safe - dt);
    if (v.st === 'stun' || v.st === 'caught') {
      v.auto = null;
      v.z = Math.max(0, v.z - 200 * dt);
      if (v.st === 'stun' && (v.t -= dt) <= 0) v.st = 'free';
      return;
    }
    if (v.st === 'door') {
      const before = v.t;
      v.t += dt;
      if (before < 0.22 && v.t >= 0.22) {
        this.bucket(v.link, v.f, 'v');
        v.f = v.to;
        this.bucket(v.link, v.f, 'v');
        if (v.st === 'stun') return;
      }
      if (v.t >= 0.44) v.st = 'free';
      return;
    }
    if (input.jump) this.jump();
    let dir = input.dir || 0;
    if (dir) v.auto = null;
    if (v.st === 'hidden') {
      if (dir) this.action();
      return;
    }
    if (!dir && v.auto) {
      const r = route(this.house, v.x, v.f, v.auto.x, v.auto.f);
      const tx = r.link ? r.link.x : v.auto.x;
      if (Math.abs(tx - v.x) < 4) {
        const act = r.link || v.auto.act;
        const keep = r.link ? v.auto : null;
        v.auto = null;
        if (act && v.z === 0) { this.action(); v.auto = keep; } else if (act) v.auto = keep || { x: tx, f: v.f, act };
      } else {
        dir = Math.sign(tx - v.x);
        // En trajet automatique, Valentin saute par-dessus ses propres pièges.
        if (this.traps.some((t) => t.st === 'set' && !t.high && t.seat == null && t.f === v.f && (t.x - v.x) * dir > 0 && Math.abs(t.x - v.x) < 32)) this.jump();
      }
    }
    if (v.z > 0) {
      v.vz -= GRAVITY * dt;
      v.z += v.vz * dt;
      if (v.z <= 0) { v.z = 0; v.vz = 0; }
    }
    if (dir) {
      v.dir = dir;
      v.vx = dir * V_SPEED;
      v.x = Math.max(EDGE, Math.min(this.house.width - EDGE, v.x + v.vx * dt));
      v.phase += dt * 15;
    }
    for (const t of this.traps) {
      if (t.f !== v.f || t.seat != null) continue;
      const d = Math.abs(t.x - v.x);
      if (t.st === 'loose' && d < 17 && v.z < 34) {
        const i = v.pockets.indexOf(null);
        if (i < 0) continue;
        v.pockets[i] = t.type;
        this.traps.splice(this.traps.indexOf(t), 1);
        this.emit('pickup', { x: t.x, f: t.f, item: t.type, pocket: i });
        break;
      }
      if (t.st === 'set' && dir && d < 7 && v.safe <= 0 && (t.high ? t.door == null : v.z < 12)) {
        this.selfHit(t);
        break;
      }
    }
  }

  selfHit(t) {
    const v = this.v;
    v.st = 'stun';
    v.t = 1.25;
    v.safe = 2.2;
    v.by = t.type;
    this.emit('self', { x: t.x, f: t.f, item: t.type });
    if (t.type !== 'flaque') this.consume(t);
    if (t.type === 'seau') this.puddle(t.x, t.f);
  }

  puddle(x, f) {
    if (!this.traps.some((t) => t.type === 'flaque' && t.f === f && Math.abs(t.x - x) < 20)) {
      this.traps.push({ id: this.nextId++, type: 'flaque', x, f, z: 0, st: 'set', born: this.t, left: 14, fresh: 2.2 });
    }
  }

  /** Quelqu'un franchit une porte : un seau l'attend-il ? */
  bucket(link, f, who) {
    const t = this.traps.find((q) => q.high && q.door === link.id && q.f === f);
    if (!t) return false;
    if (who === 'v') this.selfHit(t);
    else this.hit(t);
    return true;
  }

  stepTraps(dt) {
    const a = this.a;
    for (const t of [...this.traps]) {
      if (t.type === 'flaque') {
        t.fresh = Math.max(0, t.fresh - dt);
        if ((t.left -= dt) <= 0) this.traps.splice(this.traps.indexOf(t), 1);
        continue;
      }
      if (t.st !== 'fly') continue;
      t.x += t.vx * dt;
      t.vz -= 420 * dt;
      t.z += t.vz * dt;
      t.left -= dt;
      const ball = t.type === 'ballon';
      const open = a.st === 'walk' || a.st === 'task' || a.st === 'look' || (a.st === 'hit' && a.hit.type === 'colle');
      if (open && a.f === t.f && Math.abs(a.x - t.x) < 15 && t.z < 104) {
        a.from = Math.sign(t.vx);
        this.hit(t);
        continue;
      }
      if (t.x < EDGE || t.x > this.house.width - EDGE) {
        t.x = Math.max(EDGE, Math.min(this.house.width - EDGE, t.x));
        t.vx *= -0.6;
      }
      if (t.z <= 0) {
        t.z = 0;
        if (ball && t.left > 0) {
          t.vz = Math.abs(t.vz) * 0.55;
          t.vx *= 0.93;
          this.emit('bounce', { x: t.x, f: t.f });
        } else if (t.type === 'tarte') {
          this.emit('splat', { x: t.x, f: t.f });
          this.consume(t);
        } else {
          Object.assign(t, { st: 'loose', z: 0, born: this.t });
          this.emit('noise', { x: t.x, f: t.f });
          this.lure(t.x, t.f);
        }
      }
    }
  }

  lure(x, f) {
    const a = this.a;
    if (a.anger > 0 || (a.st !== 'walk' && a.st !== 'task' && a.st !== 'look')) return;
    if (Math.abs(f - a.f) > 1 || Math.abs(x - a.x) > W * 2.5) return;
    a.st = 'walk';
    a.goal = { x, f, k: 'noise' };
    this.say('noise');
  }

  /** Alfred se fait avoir. */
  hit(t) {
    const { a, v } = this;
    const def = TRICKS[t.type];
    const fall = FALL[t.type];
    a.chain++;
    this.bestChain = Math.max(this.bestChain, a.chain);
    const mult = Math.min(a.chain, 5);
    const pts = def.pts * mult;
    this.score += pts;
    this.stats[t.type] = (this.stats[t.type] || 0) + 1;
    a.anger = Math.min(MAX_ANGER, Math.max(a.anger, 0) + 6 + def.pts / 50);
    a.maxAnger = a.anger;
    const away = def.kind === 'lancer' && a.from ? -a.from : a.dir;
    if (def.kind === 'lancer' && a.from) a.dir = -a.from; // il se tourne vers le lanceur
    a.from = 0;
    a.hit = { type: t.type, t: 0, d: fall.t, v: away * fall.v, slide: fall.slide };
    a.st = 'hit';
    a.t = 0;
    a.goal = null;
    a.knows = false;
    if (t.type === 'tarte') a.blind = 4.2;
    if (t.type === 'seau') { a.wet = 5; this.puddle(t.x, t.f); }
    a.last = { x: v.x, f: v.f };
    this.emit('hit', { x: a.x, f: a.f, item: t.type, pts, mult, room: roomAt(this.house, a.x, a.f).theme.n });
    if (t.type !== 'flaque') this.consume(t);
    else this.traps.splice(this.traps.indexOf(t), 1);
  }

  /** Alfred marche-t-il dans un piège ? */
  floorTrap(sliding) {
    const a = this.a;
    const t = this.traps.find((q) => q.st === 'set' && q.f === a.f && q.seat == null && q.door == null && !(q.fresh > 0) && Math.abs(q.x - a.x) < (sliding ? 12 : 9));
    if (t) this.hit(t);
    return !!t;
  }

  stepAlfred(dt) {
    const { a, v } = this;
    a.vx = 0;
    if (a.say && (a.say.t -= dt) <= 0) a.say = null;
    a.wet = Math.max(0, a.wet - dt);
    if (a.st === 'catch') return this.stepCatch(dt);

    if (a.st === 'hit') {
      const h = a.hit;
      h.t += dt;
      if (h.t < h.slide) {
        a.vx = h.v * (1 - (h.t / h.slide) * 0.6);
        a.x = Math.max(EDGE, Math.min(this.house.width - EDGE, a.x + a.vx * dt));
        if (h.t > 0.12 && this.floorTrap(true)) return;
      }
      if (h.t >= h.d) {
        a.st = 'walk';
        a.hit = null;
        a.guard = 0.35;
        this.say('hit');
        this.emit('rage', { x: a.x, f: a.f });
      }
      return;
    }

    a.blind = Math.max(0, a.blind - dt);
    a.guard = Math.max(0, a.guard - dt);
    const seen = this.sees();
    if (a.anger > 0) {
      a.anger -= dt * (seen ? 0.8 : v.st === 'hidden' ? 2.2 : 1.35);
      if (a.anger <= 0) {
        Object.assign(a, { anger: 0, chain: 0, goal: null, last: null, knows: false, st: a.st === 'door' ? 'door' : 'walk' });
        this.say('calm');
        this.emit('calm', { x: a.x, f: a.f });
      }
    }
    const angry = a.anger > 0;

    if (a.st === 'door') {
      const before = a.t;
      const d = angry ? 0.34 : 0.6;
      a.t += dt;
      if (before < d / 2 && a.t >= d / 2) {
        if (this.bucket(a.link, a.f, 'a')) return;
        a.f = a.to;
        this.emit('door', { x: a.x, f: a.f });
        if (this.bucket(a.link, a.f, 'a')) return;
      }
      if (a.t >= d) a.st = 'walk';
      return;
    }

    // Attrapé ?
    const reach = Math.abs(v.x - a.x) < 19 && a.f === v.f && v.safe <= 0;
    if (angry && a.blind <= 0 && reach && ((v.st === 'free' || v.st === 'stun') || (v.st === 'hidden' && a.knows))) return this.grab();

    if (a.st === 'task') {
      a.t -= dt;
      if (angry || a.t <= 0) { a.st = 'walk'; a.goal = null; }
      return;
    }
    if (a.st === 'look') {
      a.t -= dt;
      if (seen && angry) a.st = 'walk';
      else {
        if (Math.floor(a.t * 2) !== Math.floor((a.t + dt) * 2)) a.dir *= -1;
        if (a.t <= 0) { a.st = 'walk'; a.goal = null; }
        return;
      }
    }

    if (angry) {
      if (seen || a.knows) { a.last = { x: v.x, f: v.f }; a.search = 0; }
      if (a.blind > 0) a.goal = { x: a.dir > 0 ? this.house.width - EDGE : EDGE, f: a.f, k: 'blind' };
      else if (a.last) a.goal = { ...a.last, k: 'hunt' };
      else if (!a.goal || a.goal.k !== 'hunt') a.goal = this.searchGoal();
    } else if (!a.goal || a.goal.k === 'hunt' || a.goal.k === 'blind') a.goal = this.routine();

    const r = route(this.house, a.x, a.f, a.goal.x, a.goal.f);
    const tx = r.link ? r.link.x : a.goal.x;
    const lvl = this.level;
    const extra = lvl.time ? 0 : Math.min(24, this.t / 15);
    const speed = angry ? (a.blind > 0 ? 80 : lvl.run + extra + Math.min(a.anger, 20) * 0.7) : lvl.walk + extra;
    const d = tx - a.x;
    if (Math.abs(d) <= speed * dt + 1) {
      if (!r.link) return this.arrive();
      a.x = tx;
      Object.assign(a, { st: 'door', t: 0, link: r.link, to: r.link.f === a.f ? a.f + 1 : r.link.f });
      this.emit('door', { x: a.x, f: a.f });
      return;
    }
    a.dir = Math.sign(d);
    a.vx = a.dir * speed;
    a.x += a.vx * dt;
    a.phase += dt * (angry ? 14 : 6.5);
    if (a.guard <= 0) this.floorTrap(false);
  }

  arrive() {
    const { a } = this;
    const g = a.goal;
    a.goal = null;
    if (g.k === 'blind') { a.dir *= -1; return; }
    if (g.k === 'hunt') {
      if (this.sees()) return;
      a.last = null;
      a.st = 'look';
      a.t = 0.9;
      if (this.rand() < 0.6) this.say('lost');
      return;
    }
    if (g.k === 'noise') { a.st = 'look'; a.t = 1.6; return; }
    if (g.k === 'seize') {
      const t = this.traps.find((q) => q.id === g.trap);
      if (t) { this.consume(t); this.emit('seize', { x: a.x, f: a.f }); }
      a.st = 'look';
      a.t = 0.8;
      return;
    }
    a.st = 'task';
    a.task = g.task;
    a.dir = g.task === 'sit' ? -1 : 1;
    a.t = g.task === 'sit' ? 5 : g.task === 'phone' ? 4 : 3;
    if (g.task === 'sit') {
      const c = this.traps.find((q) => q.seat === g.m);
      if (c) this.hit(c);
    }
  }

  /** Colère sans piste : il fouille autour de lui, plutôt du côté de Valentin. */
  searchGoal() {
    const { a, v, house } = this;
    a.search++;
    const f0 = this.rand() < 0.6 ? v.f : a.f + Math.floor(this.rand() * 3) - 1;
    const base = this.rand() < 0.55 ? v.x : a.x;
    const x = base + (this.rand() - 0.5) * W * 2;
    return { x: Math.max(EDGE, Math.min(house.width - EDGE, x)), f: Math.max(0, Math.min(house.nf - 1, f0)), k: 'hunt' };
  }

  /** Occupation suivante d'Alfred, dans les parages de Valentin pour que la maison reste vivante. */
  routine() {
    const { a, v, house } = this;
    const seats = new Set(this.traps.filter((t) => t.seat != null).map((t) => t.seat));
    let best = null;
    for (const m of house.furniture) {
      if (!m.task || (m.f === a.f && Math.abs(m.x - a.x) < 30)) continue;
      const near = (Math.abs(m.f - v.f) + Math.abs(m.x - v.x) / W) * 0.35 + (Math.abs(m.f - a.f) + Math.abs(m.x - a.x) / W) * 0.2;
      const w = this.rand() * 1.6 - near + (m.task === 'sit' ? 0.25 : 0) + (seats.has(m.id) ? 0.35 : 0);
      if (!best || w > best.w) best = { w, m };
    }
    const m = best.m;
    return { x: m.x, f: m.f, k: 'task', task: m.task, m: m.id };
  }

  grab() {
    const { a, v } = this;
    Object.assign(a, { st: 'catch', t: 0, goal: null, knows: false });
    a.dir = Math.sign(v.x - a.x) || a.dir;
    Object.assign(v, { st: 'caught', hide: null, auto: null });
    this.caught++;
    this.lives--;
    this.say('catch', 2);
    this.emit('caught', { x: a.x, f: a.f });
  }

  /** Comme en 1986, se faire prendre disperse le contenu des poches dans la maison. */
  stepCatch(dt) {
    const { a, v } = this;
    const before = a.t;
    a.t += dt;
    if (Math.floor(before / 0.2) !== Math.floor(a.t / 0.2) && a.t > 0.5) {
      const i = v.pockets.findIndex(Boolean);
      if (i >= 0) {
        const type = v.pockets[i];
        v.pockets[i] = null;
        this.drop(type);
        this.emit('spill', { x: a.x + a.dir * 24, f: a.f, item: type });
      }
    }
    if (a.t < 2.4) return;
    for (let i = 0; i < POCKETS; i++) if (v.pockets[i]) { this.drop(v.pockets[i]); v.pockets[i] = null; }
    Object.assign(a, { st: 'walk', anger: 0, chain: 0, last: null, goal: null });
    Object.assign(v, { st: 'stun', t: 0.9, by: 'caught', safe: 3.2, x: Math.max(EDGE, Math.min(this.house.width - EDGE, a.x + a.dir * 24)) });
    if (this.lives <= 0) this.finish();
    else this.say('calm');
  }

  /** Toucher un point de la maison : Valentin s'y rend. */
  goTo(x, f) {
    const v = this.v;
    if (v.st === 'hidden') this.action();
    if (v.st !== 'free' && v.st !== 'door') return;
    f = Math.max(0, Math.min(this.house.nf - 1, f));
    x = Math.max(EDGE, Math.min(this.house.width - EDGE, x));
    // Un objet visé passe avant la porte ou l'armoire qui se trouve derrière lui.
    const item = this.traps.find((t) => t.st === 'loose' && t.f === f && Math.abs(t.x - x) < 20);
    if (item) { v.auto = { x: item.x, f, act: false }; return; }
    const l = this.doorNear(x, f, 25);
    const m = this.house.furniture.find((q) => q.hide && q.f === f && Math.abs(q.x - x) < 24);
    v.auto = l ? { x: l.x, f, act: f === v.f } : m ? { x: m.x, f, act: true } : { x, f, act: false };
  }
}
